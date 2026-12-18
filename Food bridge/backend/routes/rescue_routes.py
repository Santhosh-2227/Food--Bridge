from flask import Blueprint, jsonify, session
from db import get_connection
from auth_utils import login_required
from rescue_scheduler import run_rescue_cycle

rescue_bp = Blueprint("rescue", __name__, url_prefix="/api/rescue")


@rescue_bp.post("/check")
@login_required
def trigger_rescue_check():
    """Run halfway-point rescue evaluation and expiry enforcement."""
    result = run_rescue_cycle()
    return jsonify(result)


@rescue_bp.get("/alerts")
@login_required
def list_rescue_alerts():
    role = session["role"]
    user_id = session["user_id"]
    # Ensure up-to-date rescue state before returning alerts
    run_rescue_cycle()

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            base = """
                SELECT a.halfway_at, a.alert_sent, a.rescue_action, a.triggered_at,
                       d.tracking_code, d.food_name, d.category, d.quantity, d.expiry_time,
                       d.safe_pickup_deadline, d.status, d.pickup_location,
                       dp.organization_name AS donor_org, u.name AS donor_name
                FROM food_rescue_alerts a
                JOIN food_donations d ON d.id = a.donation_id
                JOIN users u ON u.id = d.donor_id
                LEFT JOIN donor_profiles dp ON dp.user_id = u.id
            """
            if role == "donor":
                cur.execute(f"{base} WHERE d.donor_id = %s ORDER BY a.halfway_at ASC", (user_id,))
            elif role == "admin":
                cur.execute(f"{base} ORDER BY a.created_at DESC")
            else:
                cur.execute(
                    f"{base} WHERE d.status = 'Pending' AND a.alert_sent = TRUE ORDER BY a.halfway_at ASC"
                )
            rows = cur.fetchall()

        alerts = [
            {
                "donationId": r["tracking_code"],
                "foodName": r["food_name"],
                "category": r["category"],
                "quantity": r["quantity"],
                "donorName": r["donor_org"] or r["donor_name"],
                "pickupLocation": r["pickup_location"],
                "status": r["status"],
                "halfwayAt": r["halfway_at"].strftime("%Y-%m-%d %H:%M") if r["halfway_at"] else "",
                "expiryTime": r["expiry_time"].strftime("%Y-%m-%d %H:%M") if r["expiry_time"] else "",
                "safePickupDeadline": r["safe_pickup_deadline"].strftime("%Y-%m-%d %H:%M") if r["safe_pickup_deadline"] else "",
                "alertSent": bool(r["alert_sent"]),
                "rescueAction": r["rescue_action"],
            }
            for r in rows
        ]
        return jsonify({"alerts": alerts})
    finally:
        conn.close()
