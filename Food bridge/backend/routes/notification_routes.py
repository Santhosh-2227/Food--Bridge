from flask import Blueprint, jsonify, session
from db import get_connection
from auth_utils import login_required

notification_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


def create_notification(cur, user_id, title, message, category="general", related_code=None):
    cur.execute(
        """
        INSERT INTO notifications (user_id, title, message, category, related_code)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (user_id, title, message, category, related_code),
    )


def notify_role(cur, role, title, message, category="general", related_code=None):
    cur.execute("SELECT id FROM users WHERE role = %s", (role,))
    for row in cur.fetchall():
        create_notification(cur, row["id"], title, message, category, related_code)


@notification_bp.get("")
@login_required
def list_notifications():
    user_id = session["user_id"]
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, title, message, category, related_code, is_read, created_at
                FROM notifications
                WHERE user_id = %s
                ORDER BY created_at DESC, id DESC
                LIMIT 50
                """,
                (user_id,),
            )
            rows = cur.fetchall()
            unread = sum(1 for r in rows if not r["is_read"])
        items = [
            {
                "id": r["id"],
                "title": r["title"],
                "message": r["message"],
                "category": r["category"],
                "relatedCode": r["related_code"],
                "isRead": bool(r["is_read"]),
                "createdAt": r["created_at"].strftime("%Y-%m-%d %H:%M") if r["created_at"] else "",
            }
            for r in rows
        ]
        return jsonify({"notifications": items, "unreadCount": unread})
    finally:
        conn.close()


@notification_bp.patch("/<int:notif_id>/read")
@login_required
def mark_read(notif_id):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE notifications SET is_read = TRUE WHERE id = %s AND user_id = %s",
                (notif_id, session["user_id"]),
            )
            conn.commit()
        return jsonify({"message": "Notification marked as read."})
    finally:
        conn.close()


@notification_bp.patch("/read-all")
@login_required
def mark_all_read():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE notifications SET is_read = TRUE WHERE user_id = %s",
                (session["user_id"],),
            )
            conn.commit()
        return jsonify({"message": "All notifications marked as read."})
    finally:
        conn.close()
