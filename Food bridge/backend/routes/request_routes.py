import random
from flask import Blueprint, request, jsonify, session
from db import get_connection
from auth_utils import login_required, role_required

request_bp = Blueprint("requests", __name__, url_prefix="/api/requests")


def _serialize_request(row):
    return {
        "id": row["request_code"],
        "donationId": row["tracking_code"],
        "ngoId": row["ngo_public_id"],
        "ngoName": row["ngo_org"] or row["ngo_name"],
        "foodName": row["food_name"],
        "donorName": row["donor_org"] or row["donor_name"],
        "pickupLocation": row["pickup_location"],
        "requestStatus": row["status"],
        "donationStatus": row["donation_status"],
        "status": row["donation_status"] if row["status"] == "Accepted" else row["status"],
        "requestedAt": row["requested_at"].strftime("%Y-%m-%d %H:%M") if row["requested_at"] else "",
        "notes": row["notes"] or "",
    }


BASE_REQ_SELECT = """
SELECT r.*,
       d.tracking_code, d.food_name, d.pickup_location, d.status AS donation_status,
       nu.public_id AS ngo_public_id, nu.name AS ngo_name, np.organization_name AS ngo_org,
       du.name AS donor_name, dp.organization_name AS donor_org
FROM donation_requests r
JOIN food_donations d ON d.id = r.donation_id
JOIN users du ON du.id = d.donor_id
LEFT JOIN donor_profiles dp ON dp.user_id = du.id
JOIN users nu ON nu.id = r.ngo_id
LEFT JOIN ngo_profiles np ON np.user_id = nu.id
"""


@request_bp.get("")
@login_required
def list_requests():
    role = session["role"]
    user_id = session["user_id"]

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            if role == "ngo":
                cur.execute(f"{BASE_REQ_SELECT} WHERE r.ngo_id = %s ORDER BY r.requested_at DESC", (user_id,))
            elif role == "admin":
                cur.execute(f"{BASE_REQ_SELECT} ORDER BY r.requested_at DESC")
            else:
                return jsonify({"error": "Only NGOs and Admins can view food requests."}), 403
            rows = cur.fetchall()
        return jsonify({"requests": [_serialize_request(r) for r in rows]})
    finally:
        conn.close()


@request_bp.post("")
@role_required("ngo")
def create_request():
    data = request.get_json(silent=True) or {}
    tracking_code = (data.get("donationId") or "").strip().upper()
    notes = (data.get("notes") or "Scheduled for NGO volunteer pickup.").strip()
    ngo_id = session["user_id"]

    if not tracking_code:
        return jsonify({"error": "Donation ID is required."}), 400

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, status FROM food_donations WHERE UPPER(tracking_code) = %s", (tracking_code,))
            donation = cur.fetchone()
            if not donation:
                return jsonify({"error": "Donation not found."}), 404
            if donation["status"] != "Pending":
                return jsonify({"error": "This donation is no longer available for request."}), 400

            cur.execute(
                "SELECT id FROM donation_requests WHERE donation_id = %s AND ngo_id = %s",
                (donation["id"], ngo_id),
            )
            if cur.fetchone():
                return jsonify({"error": "You have already submitted a request for this donation."}), 409

            req_code = f"REQ-{random.randint(1000, 9999)}"
            cur.execute(
                """
                INSERT INTO donation_requests (request_code, donation_id, ngo_id, status, notes)
                VALUES (%s, %s, %s, 'Pending', %s)
                """,
                (req_code, donation["id"], ngo_id, notes),
            )
            req_db_id = cur.lastrowid
            conn.commit()
            cur.execute(f"{BASE_REQ_SELECT} WHERE r.id = %s", (req_db_id,))
            created = cur.fetchone()
        return jsonify({"request": _serialize_request(created)}), 201
    finally:
        conn.close()
