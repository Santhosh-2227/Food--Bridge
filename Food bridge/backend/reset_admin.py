from getpass import getpass
from db import get_connection
from auth_utils import hash_password

email = "admin@foodbridge.demo"
password = getpass("Enter your new admin password: ")

if len(password) < 6:
    print("Password must be at least 6 characters.")
    raise SystemExit

conn = get_connection()

try:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, role FROM users WHERE email = %s",
            (email,)
        )
        user = cur.fetchone()

        if not user:
            print("Admin account not found.")
        elif user["role"] != "admin":
            print("This account is not an admin.")
        else:
            cur.execute(
                "UPDATE users SET password_hash = %s WHERE id = %s",
                (hash_password(password), user["id"])
            )
            conn.commit()
            print("Admin password reset successfully!")
finally:
    conn.close() 