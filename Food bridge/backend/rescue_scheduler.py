"""
FoodBridge Food Rescue Halfway Scheduler & Safety Enforcer
- Computes each donation's individual halfway point between submission and earliest safe deadline.
- Marks expired donations as 'Expired' and deactivates expired marketplace listings.
- Sends deduplicated Food Rescue Alerts to Donor & NGOs when halfway point passes with no NGO claim.
"""
import threading
import time
from datetime import datetime
from db import get_connection
from routes.notification_routes import create_notification, notify_role


def compute_halfway(created_at: datetime, safe_deadline: datetime) -> datetime:
    delta = safe_deadline - created_at
    return created_at + (delta / 2)


def ensure_rescue_record(cur, donation_id: int, created_at: datetime, expiry_time: datetime, safe_pickup_deadline):
    earliest_deadline = expiry_time
    if safe_pickup_deadline and safe_pickup_deadline < expiry_time:
        earliest_deadline = safe_pickup_deadline
    halfway_at = compute_halfway(created_at, earliest_deadline)
    cur.execute(
        """
        INSERT IGNORE INTO food_rescue_alerts (donation_id, halfway_at, alert_sent, rescue_action)
        VALUES (%s, %s, FALSE, 'None')
        """,
        (donation_id, halfway_at),
    )
    return halfway_at


def run_rescue_cycle():
    """Evaluate expirations and halfway rescue alerts in a single DB transaction."""
    conn = get_connection()
    triggered = 0
    expired_count = 0
    try:
        with conn.cursor() as cur:
            # 1. Mark expired donations (earliest deadline passed)
            cur.execute(
                """
                SELECT id, tracking_code, donor_id, food_name
                FROM food_donations
                WHERE status IN ('Pending', 'Accepted')
                  AND (expiry_time <= NOW() OR (safe_pickup_deadline IS NOT NULL AND safe_pickup_deadline <= NOW()))
                """
            )
            for d in cur.fetchall():
                cur.execute("UPDATE food_donations SET status = 'Expired' WHERE id = %s", (d["id"],))
                cur.execute(
                    "UPDATE food_rescue_alerts SET rescue_action = 'Expired' WHERE donation_id = %s",
                    (d["id"],),
                )
                cur.execute(
                    "INSERT INTO donation_status_history (donation_id, status, note) VALUES (%s, 'Expired', %s)",
                    (d["id"], "Marked Expired automatically after safe pickup/expiry deadline."),
                )
                create_notification(
                    cur,
                    d["donor_id"],
                    "Donation Expired",
                    f"{d['food_name']} ({d['tracking_code']}) passed its safe deadline and was marked Expired.",
                    category="expiry",
                    related_code=d["tracking_code"],
                )
                expired_count += 1

            # 2. Deactivate expired marketplace listings
            cur.execute(
                "UPDATE marketplace_listings SET is_active = FALSE WHERE is_active = TRUE AND safe_pickup_deadline <= NOW()"
            )

            # 3. Ensure rescue alert records exist for all Pending donations
            cur.execute(
                """
                SELECT id, created_at, expiry_time, safe_pickup_deadline
                FROM food_donations
                WHERE status = 'Pending'
                """
            )
            for row in cur.fetchall():
                ensure_rescue_record(
                    cur, row["id"], row["created_at"], row["expiry_time"], row["safe_pickup_deadline"]
                )

            # 4. Trigger halfway alerts where halfway_at <= NOW() and alert_sent = FALSE
            cur.execute(
                """
                SELECT a.id AS alert_id, a.donation_id, d.tracking_code, d.donor_id, d.food_name, d.pickup_location
                FROM food_rescue_alerts a
                JOIN food_donations d ON d.id = a.donation_id
                WHERE d.status = 'Pending'
                  AND a.alert_sent = FALSE
                  AND a.halfway_at <= NOW()
                """
            )
            for alert in cur.fetchall():
                cur.execute(
                    """
                    UPDATE food_rescue_alerts
                    SET alert_sent = TRUE, rescue_action = 'Notified_NGOs', triggered_at = NOW()
                    WHERE id = %s
                    """,
                    (alert["alert_id"],),
                )
                create_notification(
                    cur,
                    alert["donor_id"],
                    "Food Rescue Alert",
                    f"No NGO has accepted {alert['food_name']} ({alert['tracking_code']}) yet. Halfway point reached — explore rescue options or list on Discounted Marketplace.",
                    category="rescue",
                    related_code=alert["tracking_code"],
                )
                notify_role(
                    cur,
                    "ngo",
                    "Urgent Food Rescue Alert",
                    f"{alert['food_name']} ({alert['tracking_code']}) at {alert['pickup_location']} needs urgent pickup before deadline.",
                    category="rescue",
                    related_code=alert["tracking_code"],
                )
                triggered += 1

            conn.commit()
        return {"triggered": triggered, "expired": expired_count}
    finally:
        conn.close()


_scheduler_started = False


def start_background_scheduler(interval_seconds=60):
    global _scheduler_started
    if _scheduler_started:
        return
    _scheduler_started = True

    def _loop():
        while True:
            try:
                run_rescue_cycle()
            except Exception:
                pass
            time.sleep(interval_seconds)

    t = threading.Thread(target=_loop, daemon=True, name="foodbridge-rescue-scheduler")
    t.start()
