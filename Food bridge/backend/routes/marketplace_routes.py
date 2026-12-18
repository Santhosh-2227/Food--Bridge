import random
from flask import Blueprint, request, jsonify, session
from db import get_connection
from auth_utils import login_required, role_required

marketplace_bp = Blueprint("marketplace", __name__, url_prefix="/api/marketplace")


def _serialize_listing(r):
    return {
        "id": r["listing_code"],
        "donationId": r.get("tracking_code"),
        "donorName": r.get("donor_org") or r.get("donor_name") or "FoodBridge Partner",
        "foodName": r["food_name"],
        "category": r["category"],
        "originalPrice": float(r["original_price"]),
        "discountedPrice": float(r["discounted_price"]),
        "quantityAvailable": int(r["quantity_available"]),
        "pickupLocation": r["pickup_location"],
        "safePickupDeadline": r["safe_pickup_deadline"].strftime("%Y-%m-%d %H:%M") if r["safe_pickup_deadline"] else "",
        "description": r["description"] or "",
        "foodImage": r["food_image"] or "",
        "isActive": bool(r["is_active"]),
        "createdAt": r["created_at"].strftime("%Y-%m-%d %H:%M") if r["created_at"] else "",
    }


@marketplace_bp.get("")
def list_safe_marketplace():
    """Return only active, safe, non-expired discounted food listings."""
    category = (request.args.get("category") or "").strip()
    search = (request.args.get("search") or "").strip().lower()

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # Automatically expire stale listings first
            cur.execute(
                "UPDATE marketplace_listings SET is_active = FALSE WHERE is_active = TRUE AND safe_pickup_deadline <= NOW()"
            )
            conn.commit()

            clauses = ["m.is_active = TRUE", "m.safe_pickup_deadline > NOW()", "m.quantity_available > 0"]
            params = []
            if category:
                clauses.append("m.category = %s")
                params.append(category)

            sql = f"""
                SELECT m.*, d.tracking_code, u.name AS donor_name, dp.organization_name AS donor_org
                FROM marketplace_listings m
                LEFT JOIN food_donations d ON d.id = m.donation_id
                JOIN users u ON u.id = m.donor_id
                LEFT JOIN donor_profiles dp ON dp.user_id = u.id
                WHERE {' AND '.join(clauses)}
                ORDER BY m.safe_pickup_deadline ASC
            """
            cur.execute(sql, tuple(params))
            rows = cur.fetchall()

        listings = [_serialize_listing(r) for r in rows]
        if search:
            listings = [
                item for item in listings
                if search in item["foodName"].lower() or search in item["pickupLocation"].lower()
            ]
        return jsonify({"listings": listings})
    finally:
        conn.close()


@marketplace_bp.post("/list-from-donation")
@role_required("donor")
def list_from_donation():
    data = request.get_json(silent=True) or {}
    tracking_code = (data.get("donationId") or "").strip().upper()
    try:
        orig_price = float(data.get("originalPrice") or 0)
        disc_price = float(data.get("discountedPrice") or 0)
        qty = int(data.get("quantityAvailable") or 0)
    except (TypeError, ValueError):
        return jsonify({"error": "Valid prices and quantity are required."}), 400

    if orig_price <= 0 or disc_price <= 0 or disc_price >= orig_price or qty <= 0:
        return jsonify({"error": "Discounted price must be positive and lower than original price."}), 400

    donor_id = session["user_id"]
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT * FROM food_donations
                WHERE UPPER(tracking_code) = %s AND donor_id = %s
                """,
                (tracking_code, donor_id),
            )
            don = cur.fetchone()
            if not don:
                return jsonify({"error": "Donation not found."}), 404
            if don["status"] != "Pending":
                return jsonify({"error": "Only unaccepted Pending donations can be listed in the rescue marketplace."}), 400

            # Safety check: must not be expired
            cur.execute(
                """
                SELECT id FROM food_donations
                WHERE id = %s
                  AND expiry_time > NOW()
                  AND (safe_pickup_deadline IS NULL OR safe_pickup_deadline > NOW())
                """,
                (don["id"],),
            )
            if not cur.fetchone():
                return jsonify({"error": "Food has passed its safe pickup or expiry deadline and cannot be listed."}), 400

            deadline = don["safe_pickup_deadline"] or don["expiry_time"]
            listing_code = f"MKT-{random.randint(1000, 9999)}"
            cur.execute(
                """
                INSERT INTO marketplace_listings
                  (listing_code, donation_id, donor_id, food_name, category, original_price, discounted_price, quantity_available, pickup_location, safe_pickup_deadline, description, food_image, is_active)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                """,
                (
                    listing_code,
                    don["id"],
                    donor_id,
                    don["food_name"],
                    don["category"],
                    orig_price,
                    disc_price,
                    qty,
                    don["pickup_location"],
                    deadline,
                    don["description"],
                    don["food_image"],
                ),
            )
            cur.execute(
                "UPDATE food_rescue_alerts SET rescue_action = 'Listed_Marketplace' WHERE donation_id = %s",
                (don["id"],),
            )
            conn.commit()
        return jsonify({"listingCode": listing_code, "message": "Listed in Discounted Food Marketplace."}), 201
    finally:
        conn.close()


@marketplace_bp.post("/<listing_code>/order")
def reserve_order(listing_code):
    """Create a pickup reservation order (Pay at Pickup — no fake online payment)."""
    data = request.get_json(silent=True) or {}
    buyer_name = (data.get("buyerName") or "").strip()
    buyer_contact = (data.get("buyerContact") or "").strip()
    try:
        qty = int(data.get("quantity") or 0)
    except (TypeError, ValueError):
        qty = 0

    if not buyer_name or not buyer_contact or qty <= 0:
        return jsonify({"error": "Name, contact, and valid quantity are required."}), 400

    code = listing_code.strip().upper()
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT * FROM marketplace_listings
                WHERE UPPER(listing_code) = %s
                  AND is_active = TRUE
                  AND safe_pickup_deadline > NOW()
                FOR UPDATE
                """,
                (code,),
            )
            listing = cur.fetchone()
            if not listing:
                return jsonify({"error": "Listing is unavailable or its safe pickup deadline has passed."}), 404
            if qty > listing["quantity_available"]:
                return jsonify({"error": f"Only {listing['quantity_available']} portions remaining."}), 400

            order_code = f"ORD-{random.randint(10000, 99999)}"
            total = float(listing["discounted_price"]) * qty
            new_qty = listing["quantity_available"] - qty

            cur.execute(
                """
                INSERT INTO marketplace_orders
                  (order_code, listing_id, buyer_name, buyer_contact, quantity, total_amount, status)
                VALUES (%s, %s, %s, %s, %s, %s, 'Reserved_Pay_At_Pickup')
                """,
                (order_code, listing["id"], buyer_name, buyer_contact, qty, total),
            )
            cur.execute(
                "UPDATE marketplace_listings SET quantity_available = %s, is_active = %s WHERE id = %s",
                (new_qty, new_qty > 0, listing["id"]),
            )
            conn.commit()
        return jsonify({
            "orderCode": order_code,
            "totalAmount": total,
            "paymentMethod": "Pay at Pickup",
            "message": f"Pickup reservation {order_code} confirmed! Please pay ₹{total:.2f} at pickup.",
        }), 201
    finally:
        conn.close()


@marketplace_bp.get("/admin/all")
@role_required("admin")
def admin_all_marketplace():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT m.*, d.tracking_code, u.name AS donor_name, dp.organization_name AS donor_org
                FROM marketplace_listings m
                LEFT JOIN food_donations d ON d.id = m.donation_id
                JOIN users u ON u.id = m.donor_id
                LEFT JOIN donor_profiles dp ON dp.user_id = u.id
                ORDER BY m.created_at DESC
                """
            )
            listings = [_serialize_listing(r) for r in cur.fetchall()]
            cur.execute(
                """
                SELECT o.*, m.listing_code, m.food_name
                FROM marketplace_orders o
                JOIN marketplace_listings m ON m.id = o.listing_id
                ORDER BY o.created_at DESC
                """
            )
            orders = [
                {
                    "orderCode": o["order_code"],
                    "listingCode": o["listing_code"],
                    "foodName": o["food_name"],
                    "buyerName": o["buyer_name"],
                    "buyerContact": o["buyer_contact"],
                    "quantity": o["quantity"],
                    "totalAmount": float(o["total_amount"]),
                    "status": o["status"],
                    "createdAt": o["created_at"].strftime("%Y-%m-%d %H:%M") if o["created_at"] else "",
                }
                for o in cur.fetchall()
            ]
        return jsonify({"listings": listings, "orders": orders})
    finally:
        conn.close()


@marketplace_bp.patch("/<listing_code>/toggle")
@role_required("admin")
def toggle_listing(listing_code):
    code = listing_code.strip().upper()
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE marketplace_listings SET is_active = NOT is_active WHERE UPPER(listing_code) = %s",
                (code,),
            )
            conn.commit()
        return jsonify({"message": f"Listing {code} status toggled."})
    finally:
        conn.close()
