import random
from flask import Blueprint, request, jsonify, session
from db import get_connection
from auth_utils import hash_password, verify_password, login_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _fetch_user_profile(cur, user_id):
    cur.execute(
        """
        SELECT u.id, u.public_id, u.role, u.name, u.email, u.phone, u.city, u.address,
               u.is_verified, u.created_at,
               dp.organization_name AS donor_org, dp.donor_type,
               np.organization_name AS ngo_org, np.registration_no
        FROM users u
        LEFT JOIN donor_profiles dp ON dp.user_id = u.id
        LEFT JOIN ngo_profiles np ON np.user_id = u.id
        WHERE u.id = %s
        """,
        (user_id,),
    )
    row = cur.fetchone()
    if not row:
        return None
    org = row["donor_org"] or row["ngo_org"] or "FoodBridge Operations"
    return {
        "id": row["public_id"],
        "dbId": row["id"],
        "role": row["role"],
        "name": row["name"],
        "email": row["email"],
        "phone": row["phone"],
        "city": row["city"],
        "address": row["address"],
        "organization": org,
        "donorType": row["donor_type"],
        "registrationNo": row["registration_no"],
        "verified": bool(row["is_verified"]),
        "joinedAt": row["created_at"].strftime("%Y-%m-%d") if row["created_at"] else "",
    }


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    role = (data.get("role") or "").strip().lower()
    if role not in ("donor", "ngo"):
        return jsonify({"error": "Only donor or ngo registration is allowed."}), 400

    required = ["name", "email", "password", "phone", "address", "organization"]
    for field in required:
        if not str(data.get(field) or "").strip():
            return jsonify({"error": f"Missing required field: {field}"}), 400

    if len(data["password"]) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    if role == "ngo" and not str(data.get("registrationNo") or "").strip():
        return jsonify({"error": "NGO registration number is required."}), 400

    email = data["email"].strip().lower()
    pw_hash = hash_password(data["password"])
    prefix = "USR-NGO-" if role == "ngo" else "USR-DON-"
    public_id = f"{prefix}{random.randint(1000, 9999)}"

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM users WHERE email = %s", (email,))
            if cur.fetchone():
                return jsonify({"error": "An account with this email already exists."}), 409

            cur.execute(
                """
                INSERT INTO users (public_id, role, name, email, password_hash, phone, city, address)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    public_id,
                    role,
                    data["name"].strip(),
                    email,
                    pw_hash,
                    data["phone"].strip(),
                    (data.get("city") or "Bengaluru").strip(),
                    data["address"].strip(),
                ),
            )
            user_id = cur.lastrowid

            if role == "donor":
                cur.execute(
                    "INSERT INTO donor_profiles (user_id, organization_name, donor_type) VALUES (%s, %s, %s)",
                    (user_id, data["organization"].strip(), (data.get("donorType") or "Restaurant").strip()),
                )
            else:
                cur.execute(
                    "INSERT INTO ngo_profiles (user_id, organization_name, registration_no) VALUES (%s, %s, %s)",
                    (user_id, data["organization"].strip(), data["registrationNo"].strip()),
                )

            conn.commit()
            profile = _fetch_user_profile(cur, user_id)

        session.clear()
        session["user_id"] = profile["dbId"]
        session["public_id"] = profile["id"]
        session["role"] = profile["role"]
        return jsonify({"user": profile}), 201
    finally:
        conn.close()


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    expected_role = (data.get("role") or "").strip().lower()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, role, password_hash FROM users WHERE email = %s", (email,))
            row = cur.fetchone()
            if not row or not verify_password(password, row["password_hash"]):
                return jsonify({"error": "Invalid email or password."}), 401
            if expected_role and row["role"] != expected_role:
                return jsonify({"error": f"This account is registered as '{row['role']}', not '{expected_role}'."}), 403

            profile = _fetch_user_profile(cur, row["id"])

        session.clear()
        session["user_id"] = profile["dbId"]
        session["public_id"] = profile["id"]
        session["role"] = profile["role"]
        return jsonify({"user": profile})
    finally:
        conn.close()


@auth_bp.post("/logout")
def logout():
    session.clear()
    return jsonify({"message": "Signed out successfully."})


@auth_bp.get("/me")
@login_required
def me():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            profile = _fetch_user_profile(cur, session["user_id"])
            if not profile:
                session.clear()
                return jsonify({"error": "Session expired."}), 401
            return jsonify({"user": profile})
    finally:
        conn.close()


@auth_bp.put("/profile")
@login_required
def update_profile():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    address = (data.get("address") or "").strip()
    org = (data.get("organization") or "").strip()

    if not name or not phone or not address:
        return jsonify({"error": "Name, phone, and address are required."}), 400

    user_id = session["user_id"]
    role = session["role"]

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE users SET name = %s, phone = %s, address = %s WHERE id = %s",
                (name, phone, address, user_id),
            )
            if org:
                if role == "donor":
                    cur.execute("UPDATE donor_profiles SET organization_name = %s WHERE user_id = %s", (org, user_id))
                elif role == "ngo":
                    cur.execute("UPDATE ngo_profiles SET organization_name = %s WHERE user_id = %s", (org, user_id))
            conn.commit()
            profile = _fetch_user_profile(cur, user_id)
        return jsonify({"user": profile})
    finally:
        conn.close()
