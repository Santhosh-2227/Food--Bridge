import random
from datetime import datetime
from flask import Blueprint, request, jsonify, session
from db import get_connection
from auth_utils import login_required, role_required
from routes.notification_routes import create_notification, notify_role
from rescue_scheduler import ensure_rescue_record

donation_bp = Blueprint("donations", __name__, url_prefix="/api/donations")

VALID_STATUSES = [
    "Pending",
    "Accepted",
    "Ready for Pickup",
    "Collected",
    "Completed",
    "Expired",
    "Cancelled",
]


def _serialize_donation(row):
    return {
        "id": row["tracking_code"],
        "dbId": row["id"],
        "donorId": row["donor_public_id"],
        "donorName": row["donor_org"] or row["donor_name"],
        "assignedNgoId": row["ngo_public_id"],
        "assignedNgoName": row["ngo_org"] or row["ngo_name"],
        "foodName": row["food_name"],
        "category": row["category"],
        "quantity": row["quantity"],
        "servings": row["servings"],
        "prepDate": row["prep_date"].strftime("%Y-%m-%d") if row["prep_date"] else "",
        "expiryTime": row["expiry_time"].strftime("%Y-%m-%d %H:%M") if row["expiry_time"] else "",
        "safePickupDeadline": row["safe_pickup_deadline"].strftime("%Y-%m-%d %H:%M") if row.get("safe_pickup_deadline") else "",
        "pickupLocation": row["pickup_location"],
        "description": row["description"] or "",
        "instructions": row.get("instructions") or "",
        "foodImage": row.get("food_image") or "",
        "status": row["status"],
        "createdAt": row["created_at"].strftime("%Y-%m-%d %H:%M") if row["created_at"] else "",
    }


BASE_SELECT = """
SELECT d.*,
       du.public_id AS donor_public_id, du.name AS donor_name, dp.organization_name AS donor_org,
       nu.public_id AS ngo_public_id, nu.name AS ngo_name, np.organization_name AS ngo_org
FROM food_donations d
JOIN users du ON du.id = d.donor_id
LEFT JOIN donor_profiles dp ON dp.user_id = du.id
LEFT JOIN users nu ON nu.id = d.assigned_ngo_id
LEFT JOIN ngo_profiles np ON np.user_id = nu.id
"""


@donation_bp.get("")
@login_required
def list_donations():
    role = session["role"]
    user_id = session["user_id"]
    status = (request.args.get("status") or "").strip()
    category = (request.args.get("category") or "").strip()
    available_only = request.args.get("availableOnly") == "true"

    clauses = []
    params = []

    if role == "donor":
        clauses.append("d.donor_id = %s")
        params.append(user_id)
    elif role == "ngo" and available_only:
        clauses.append("d.status = 'Pending'")

    if status:
        clauses.append("d.status = %s")
        params.append(status)
    if category:
        clauses.append("d.category = %s")
        params.append(category)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"{BASE_SELECT} {where_sql} ORDER BY d.created_at DESC"

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, tuple(params))
            rows = cur.fetchall()
        return jsonify({"donations": [_serialize_donation(r) for r in rows]})
    finally:
        conn.close()


@donation_bp.get("/<tracking_code>/track")
def track_donation(tracking_code):
    """Public/shared tracking endpoint returning donation summary and status history."""
    code = tracking_code.strip().upper()
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(f"{BASE_SELECT} WHERE UPPER(d.tracking_code) = %s", (code,))
            row = cur.fetchone()
            if not row:
                return jsonify({"error": "Donation not found."}), 404

            cur.execute(
                """
                SELECT h.status, h.note, h.changed_at, u.name AS actor_name
                FROM donation_status_history h
                LEFT JOIN users u ON u.id = h.changed_by
                WHERE h.donation_id = %s
                ORDER BY h.changed_at ASC, h.id ASC
                """,
                (row["id"],),
            )
            history = [
                {
                    "status": h["status"],
                    "note": h["note"] or "",
                    "actor": h["actor_name"] or "System",
                    "changedAt": h["changed_at"].strftime("%Y-%m-%d %H:%M") if h["changed_at"] else "",
                }
                for h in cur.fetchall()
            ]

        return jsonify({"donation": _serialize_donation(row), "history": history})
    finally:
        conn.close()


@donation_bp.get("/recent-ids")
def recent_tracking_ids():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT tracking_code, status FROM food_donations ORDER BY created_at DESC LIMIT 6")
            rows = cur.fetchall()
        return jsonify({"items": [{"id": r["tracking_code"], "status": r["status"]} for r in rows]})
    finally:
        conn.close()


@donation_bp.get("/public/activity")
def public_activity():
    """Return real recent donation activity & impact counters from MySQL for the public homepage."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                f"{BASE_SELECT} ORDER BY d.created_at DESC LIMIT 5"
            )
            recent = [_serialize_donation(r) for r in cur.fetchall()]

            cur.execute(
                """
                SELECT
                  COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN servings ELSE 0 END), 0) AS meals_shared,
                  COUNT(*) AS total_donations
                FROM food_donations
                """
            )
            don_stats = cur.fetchone()
            cur.execute("SELECT COUNT(*) AS cnt FROM users WHERE role = 'ngo'")
            ngo_count = cur.fetchone()["cnt"]
            cur.execute("SELECT COUNT(DISTINCT city) AS cnt FROM users")
            city_count = cur.fetchone()["cnt"]

        return jsonify({
            "recent": recent,
            "stats": {
                "mealsShared": int(don_stats["meals_shared"] or 0),
                "totalDonations": int(don_stats["total_donations"] or 0),
                "ngosRegistered": int(ngo_count or 0),
                "citiesCovered": int(city_count or 0),
            },
        })
    finally:
        conn.close()


@donation_bp.post("")
@role_required("donor")
def create_donation():
    data = request.get_json(silent=True) or {}
    required = ["foodName", "category", "quantity", "servings", "prepDate", "expiryTime", "pickupLocation"]
    for field in required:
        if not str(data.get(field) or "").strip():
            return jsonify({"error": f"Missing required field: {field}"}), 400

    try:
        servings = int(data["servings"])
        if servings <= 0:
            raise ValueError()
    except ValueError:
        return jsonify({"error": "Servings must be a positive number."}), 400

    expiry_clean = str(data["expiryTime"]).replace("T", " ").strip()
    if len(expiry_clean) == 16:
        expiry_clean += ":00"

    deadline_raw = str(data.get("safePickupDeadline") or "").replace("T", " ").strip()
    if deadline_raw and len(deadline_raw) == 16:
        deadline_raw += ":00"
    deadline_val = deadline_raw if deadline_raw else None

    tracking_code = f"FB-{random.randint(10000, 99999)}"
    donor_id = session["user_id"]

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO food_donations
                  (tracking_code, donor_id, food_name, category, quantity, servings, prep_date, expiry_time, safe_pickup_deadline, pickup_location, description, instructions, food_image, status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Pending')
                """,
                (
                    tracking_code,
                    donor_id,
                    data["foodName"].strip(),
                    data["category"].strip(),
                    data["quantity"].strip(),
                    servings,
                    data["prepDate"].strip(),
                    expiry_clean,
                    deadline_val,
                    data["pickupLocation"].strip(),
                    (data.get("description") or "").strip(),
                    (data.get("instructions") or "").strip(),
                    (data.get("foodImage") or "").strip() or None,
                ),
            )
            donation_db_id = cur.lastrowid
            cur.execute(
                "INSERT INTO donation_status_history (donation_id, status, changed_by, note) VALUES (%s, 'Pending', %s, %s)",
                (donation_db_id, donor_id, "Donation submitted and shared with NGOs"),
            )
            # Create Food Rescue halfway record
            cur.execute(
                "SELECT created_at, expiry_time, safe_pickup_deadline FROM food_donations WHERE id = %s",
                (donation_db_id,),
            )
            d_times = cur.fetchone()
            ensure_rescue_record(
                cur, donation_db_id, d_times["created_at"], d_times["expiry_time"], d_times["safe_pickup_deadline"]
            )
            # Notify Donor & NGOs
            create_notification(
                cur,
                donor_id,
                "Donation Submitted",
                f"Your donation {data['foodName'].strip()} ({tracking_code}) was submitted and shared with nearby NGOs.",
                category="donation",
                related_code=tracking_code,
            )
            notify_role(
                cur,
                "ngo",
                "New Food Donation Available",
                f"{data['foodName'].strip()} ({data['quantity'].strip()}) is available for pickup at {data['pickupLocation'].strip()}.",
                category="donation",
                related_code=tracking_code,
            )
            conn.commit()
            cur.execute(f"{BASE_SELECT} WHERE d.id = %s", (donation_db_id,))
            created = cur.fetchone()
        return jsonify({"donation": _serialize_donation(created)}), 201
    finally:
        conn.close()


@donation_bp.put("/<tracking_code>")
@role_required("donor")
def edit_donation(tracking_code):
    data = request.get_json(silent=True) or {}
    code = tracking_code.strip().upper()
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, donor_id, status FROM food_donations WHERE UPPER(tracking_code) = %s", (code,))
            row = cur.fetchone()
            if not row:
                return jsonify({"error": "Donation not found."}), 404
            if row["donor_id"] != session["user_id"]:
                return jsonify({"error": "You can only edit your own donations."}), 403
            if row["status"] != "Pending":
                return jsonify({"error": "Only Pending donations can be edited."}), 400

            expiry_clean = str(data.get("expiryTime") or "").replace("T", " ").strip()
            if len(expiry_clean) == 16:
                expiry_clean += ":00"

            cur.execute(
                """
                UPDATE food_donations
                SET food_name = %s, category = %s, quantity = %s, servings = %s,
                    expiry_time = %s, pickup_location = %s, description = %s
                WHERE id = %s
                """,
                (
                    data["foodName"].strip(),
                    data["category"].strip(),
                    data["quantity"].strip(),
                    int(data["servings"]),
                    expiry_clean,
                    data["pickupLocation"].strip(),
                    (data.get("description") or "").strip(),
                    row["id"],
                ),
            )
            conn.commit()
            cur.execute(f"{BASE_SELECT} WHERE d.id = %s", (row["id"],))
            updated = cur.fetchone()
        return jsonify({"donation": _serialize_donation(updated)})
    finally:
        conn.close()


@donation_bp.patch("/<tracking_code>/cancel")
@role_required("donor")
def cancel_donation(tracking_code):
    code = tracking_code.strip().upper()
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, donor_id, status FROM food_donations WHERE UPPER(tracking_code) = %s", (code,))
            row = cur.fetchone()
            if not row:
                return jsonify({"error": "Donation not found."}), 404
            if row["donor_id"] != session["user_id"]:
                return jsonify({"error": "You can only cancel your own donations."}), 403
            if row["status"] not in ("Pending", "Accepted"):
                return jsonify({"error": "Cannot cancel a donation once pickup is underway."}), 400

            cur.execute("UPDATE food_donations SET status = 'Cancelled' WHERE id = %s", (row["id"],))
            cur.execute("UPDATE donation_requests SET status = 'Rejected' WHERE donation_id = %s AND status = 'Pending'", (row["id"],))
            cur.execute(
                "INSERT INTO donation_status_history (donation_id, status, changed_by, note) VALUES (%s, 'Cancelled', %s, %s)",
                (row["id"], session["user_id"], "Cancelled by donor"),
            )
            conn.commit()
            cur.execute(f"{BASE_SELECT} WHERE d.id = %s", (row["id"],))
            updated = cur.fetchone()
        return jsonify({"donation": _serialize_donation(updated)})
    finally:
        conn.close()


@donation_bp.patch("/<tracking_code>/status")
@login_required
def update_status(tracking_code):
    data = request.get_json(silent=True) or {}
    next_status = (data.get("status") or "").strip()
    if next_status not in VALID_STATUSES:
        return jsonify({"error": "Invalid status value."}), 400

    code = tracking_code.strip().upper()
    role = session["role"]
    user_id = session["user_id"]

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, donor_id, assigned_ngo_id, status FROM food_donations WHERE UPPER(tracking_code) = %s", (code,))
            row = cur.fetchone()
            if not row:
                return jsonify({"error": "Donation not found."}), 404

            # Role-based transition checks
            if role == "donor":
                if row["donor_id"] != user_id or next_status != "Ready for Pickup":
                    return jsonify({"error": "Donors can only mark their accepted donations as Ready for Pickup."}), 403
            elif role == "ngo":
                if row["assigned_ngo_id"] != user_id or next_status not in ("Collected", "Completed"):
                    return jsonify({"error": "NGOs can only mark assigned pickups as Collected or Completed."}), 403
            elif role != "admin":
                return jsonify({"error": "Unauthorized role."}), 403

            cur.execute("UPDATE food_donations SET status = %s WHERE id = %s", (next_status, row["id"]))
            cur.execute(
                "INSERT INTO donation_status_history (donation_id, status, changed_by, note) VALUES (%s, %s, %s, %s)",
                (row["id"], next_status, user_id, f"Status updated to {next_status} by {role}"),
            )
            if next_status == "Completed":
                create_notification(
                    cur,
                    row["donor_id"],
                    "Meal Delivered!",
                    f"Great news! Donation {code} has been delivered to people in need.",
                    category="delivery",
                    related_code=code,
                )
            conn.commit()
            cur.execute(f"{BASE_SELECT} WHERE d.id = %s", (row["id"],))
            updated = cur.fetchone()
        return jsonify({"donation": _serialize_donation(updated)})
    finally:
        conn.close()
