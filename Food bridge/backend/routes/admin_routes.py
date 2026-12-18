from flask import Blueprint, request, jsonify, session
from db import get_connection
from auth_utils import role_required
from routes.notification_routes import create_notification

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/users")
@role_required("admin")
def list_users():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT u.public_id, u.role, u.name, u.email, u.phone, u.city, u.address, u.is_verified, u.created_at,
                       dp.organization_name AS donor_org, dp.donor_type,
                       np.organization_name AS ngo_org, np.registration_no
                FROM users u
                LEFT JOIN donor_profiles dp ON dp.user_id = u.id
                LEFT JOIN ngo_profiles np ON np.user_id = u.id
                WHERE u.role IN ('donor', 'ngo')
                ORDER BY u.created_at DESC
                """
            )
            rows = cur.fetchall()
        users = [
            {
                "id": r["public_id"],
                "role": r["role"],
                "name": r["name"],
                "email": r["email"],
                "phone": r["phone"],
                "city": r["city"],
                "address": r["address"],
                "organization": r["donor_org"] or r["ngo_org"] or "",
                "donorType": r["donor_type"],
                "registrationNo": r["registration_no"],
                "verified": bool(r["is_verified"]),
                "joinedAt": r["created_at"].strftime("%Y-%m-%d") if r["created_at"] else "",
            }
            for r in rows
        ]
        return jsonify({"users": users})
    finally:
        conn.close()


@admin_bp.patch("/requests/<request_code>")
@role_required("admin")
def review_request(request_code):
    data = request.get_json(silent=True) or {}
    action = (data.get("action") or "").strip().lower()
    if action not in ("accept", "reject"):
        return jsonify({"error": "Action must be 'accept' or 'reject'."}), 400

    code = request_code.strip().upper()
    admin_id = session["user_id"]

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT r.id, r.donation_id, r.ngo_id, r.status, d.status AS donation_status
                FROM donation_requests r
                JOIN food_donations d ON d.id = r.donation_id
                WHERE UPPER(r.request_code) = %s
                """,
                (code,),
            )
            req = cur.fetchone()
            if not req:
                return jsonify({"error": "Request not found."}), 404
            if req["status"] != "Pending":
                return jsonify({"error": f"Request is already {req['status']}."}), 400

            if action == "accept":
                if req["donation_status"] != "Pending":
                    return jsonify({"error": "Donation has already been assigned."}), 409

                cur.execute(
                    "UPDATE donation_requests SET status = 'Accepted', reviewed_at = NOW() WHERE id = %s",
                    (req["id"],),
                )
                # Reject any other competing pending requests for the same donation
                cur.execute(
                    "UPDATE donation_requests SET status = 'Rejected', reviewed_at = NOW() WHERE donation_id = %s AND id != %s AND status = 'Pending'",
                    (req["donation_id"], req["id"]),
                )
                cur.execute(
                    "UPDATE food_donations SET status = 'Accepted', assigned_ngo_id = %s WHERE id = %s",
                    (req["ngo_id"], req["donation_id"]),
                )
                cur.execute(
                    "INSERT INTO donation_status_history (donation_id, status, changed_by, note) VALUES (%s, 'Accepted', %s, %s)",
                    (req["donation_id"], admin_id, f"NGO request {code} approved by Admin"),
                )
                cur.execute("SELECT donor_id, tracking_code, food_name FROM food_donations WHERE id = %s", (req["donation_id"],))
                don_info = cur.fetchone()
                if don_info:
                    create_notification(
                        cur,
                        don_info["donor_id"],
                        "NGO Accepted Your Donation",
                        f"Great news! Your donation {don_info['food_name']} ({don_info['tracking_code']}) has been accepted by an NGO.",
                        category="accepted",
                        related_code=don_info["tracking_code"],
                    )
                create_notification(
                    cur,
                    req["ngo_id"],
                    "Food Request Accepted",
                    f"Your request {code} has been approved! Please coordinate pickup before the deadline.",
                    category="accepted",
                    related_code=code,
                )
            else:
                cur.execute(
                    "UPDATE donation_requests SET status = 'Rejected', reviewed_at = NOW() WHERE id = %s",
                    (req["id"],),
                )
                create_notification(
                    cur,
                    req["ngo_id"],
                    "Food Request Update",
                    f"Your request {code} was not approved as the donation was assigned or closed.",
                    category="request",
                    related_code=code,
                )

            conn.commit()
        return jsonify({"message": f"Request {code} {action}ed successfully."})
    finally:
        conn.close()


@admin_bp.get("/stats")
@role_required("admin")
def get_stats():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                  COUNT(*) AS total_donations,
                  COALESCE(SUM(servings), 0) AS total_meals,
                  SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_count,
                  SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending_count,
                  SUM(CASE WHEN status = 'Accepted' THEN 1 ELSE 0 END) AS accepted_count,
                  SUM(CASE WHEN status = 'Expired' THEN 1 ELSE 0 END) AS expired_count
                FROM food_donations
                """
            )
            summary = cur.fetchone()

            cur.execute(
                """
                SELECT
                  COUNT(*) AS total_users,
                  SUM(CASE WHEN role = 'donor' THEN 1 ELSE 0 END) AS total_donors,
                  SUM(CASE WHEN role = 'ngo' THEN 1 ELSE 0 END) AS total_ngos
                FROM users
                """
            )
            user_counts = cur.fetchone()

            cur.execute(
                """
                SELECT category, COUNT(*) AS count
                FROM food_donations
                GROUP BY category
                ORDER BY count DESC
                """
            )
            categories = cur.fetchall()

            cur.execute(
                """
                SELECT DATE_FORMAT(created_at, '%%b') AS month,
                       COALESCE(SUM(servings), 0) AS meals
                FROM food_donations
                GROUP BY YEAR(created_at), MONTH(created_at), DATE_FORMAT(created_at, '%%b')
                ORDER BY YEAR(created_at), MONTH(created_at)
                LIMIT 6
                """
            )
            monthly = [{"month": r["month"], "meals": int(r["meals"])} for r in cur.fetchall()]

        return jsonify({
            "summary": {
                "totalDonations": int(summary["total_donations"] or 0),
                "totalMeals": int(summary["total_meals"] or 0),
                "completed": int(summary["completed_count"] or 0),
                "pending": int(summary["pending_count"] or 0),
                "accepted": int(summary["accepted_count"] or 0),
                "expired": int(summary["expired_count"] or 0),
                "totalUsers": int(user_counts["total_users"] or 0),
                "totalDonors": int(user_counts["total_donors"] or 0),
                "totalNgos": int(user_counts["total_ngos"] or 0),
            },
            "categories": [{"category": c["category"], "count": int(c["count"])} for c in categories],
            "monthly": monthly,
        })
    finally:
        conn.close()
