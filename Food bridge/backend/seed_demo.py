"""
Optional database initializer & demo seeder for FoodBridge.
Run: python seed_demo.py
"""
from db import init_database, get_connection
from auth_utils import hash_password


def seed():
    init_database()
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) AS cnt FROM users")
            if cur.fetchone()["cnt"] > 0:
                print("Database already contains users; skipping seed.")
                return

            pw = hash_password("Password123!")

            # Admin
            cur.execute(
                """
                INSERT INTO users (public_id, role, name, email, password_hash, phone, city, address)
                VALUES ('USR-ADM-001', 'admin', 'Kavya Sharma', 'admin@foodbridge.demo', %s, '+91 98000 00001', 'Bengaluru', 'FoodBridge HQ, HSR Layout, Bengaluru')
                """,
                (pw,),
            )

            # Donor
            cur.execute(
                """
                INSERT INTO users (public_id, role, name, email, password_hash, phone, city, address)
                VALUES ('USR-DON-101', 'donor', 'Aarav Mehta', 'donor@foodbridge.demo', %s, '+91 98765 43210', 'Bengaluru', '42 Indiranagar 100ft Road, Bengaluru')
                """,
                (pw,),
            )
            donor_id = cur.lastrowid
            cur.execute(
                "INSERT INTO donor_profiles (user_id, organization_name, donor_type) VALUES (%s, 'Spice Garden Bistro', 'Restaurant')",
                (donor_id,),
            )

            # NGO
            cur.execute(
                """
                INSERT INTO users (public_id, role, name, email, password_hash, phone, city, address)
                VALUES ('USR-NGO-201', 'ngo', 'Rohan Deshmukh', 'ngo@foodbridge.demo', %s, '+91 97400 11223', 'Bengaluru', '114 Koramangala 4th Block, Bengaluru')
                """,
                (pw,),
            )
            ngo_id = cur.lastrowid
            cur.execute(
                "INSERT INTO ngo_profiles (user_id, organization_name, registration_no) VALUES (%s, 'HopeHands Foundation', 'NGO-KA-2019-4481')",
                (ngo_id,),
            )

            # Sample Donation 1 (Pending)
            cur.execute(
                """
                INSERT INTO food_donations
                  (tracking_code, donor_id, food_name, category, quantity, servings, prep_date, expiry_time, pickup_location, description, status)
                VALUES
                  ('FB-2026-1041', %s, 'Vegetable Pulao & Dal Tadka Meal Boxes', 'Cooked Meals', '45 meals (18 kg)', 45, CURDATE(), DATE_ADD(NOW(), INTERVAL 6 HOUR), '42 Indiranagar 100ft Road, Bengaluru', 'Freshly prepared lunch buffet surplus in sealed containers.', 'Pending')
                """,
                (donor_id,),
            )
            d1_id = cur.lastrowid
            cur.execute(
                "INSERT INTO donation_status_history (donation_id, status, changed_by, note) VALUES (%s, 'Pending', %s, 'Donation listed by donor')",
                (d1_id, donor_id),
            )

            # Sample Donation 2 (Completed)
            cur.execute(
                """
                INSERT INTO food_donations
                  (tracking_code, donor_id, assigned_ngo_id, food_name, category, quantity, servings, prep_date, expiry_time, pickup_location, description, status)
                VALUES
                  ('FB-2026-1040', %s, %s, 'Chapati, Paneer Curry & Rice Trays', 'Cooked Meals', '80 meals (32 kg)', 80, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 2 HOUR), '42 Indiranagar 100ft Road, Bengaluru', 'Evening catering surplus kept in insulated boxes.', 'Completed')
                """,
                (donor_id, ngo_id),
            )
            d2_id = cur.lastrowid
            for st in ["Pending", "Accepted", "Ready for Pickup", "Collected", "Completed"]:
                cur.execute(
                    "INSERT INTO donation_status_history (donation_id, status, changed_by, note) VALUES (%s, %s, %s, %s)",
                    (d2_id, st, donor_id, f"Marked {st}"),
                )

            cur.execute(
                """
                INSERT INTO donation_requests (request_code, donation_id, ngo_id, status, notes, reviewed_at)
                VALUES ('REQ-901', %s, %s, 'Accepted', 'Served at Koramangala night shelter.', NOW())
                """,
                (d2_id, ngo_id),
            )

            conn.commit()
            print("Database initialized and demo data seeded successfully.")
    finally:
        conn.close()


if __name__ == "__main__":
    seed()
