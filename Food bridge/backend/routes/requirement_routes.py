import random
from flask import Blueprint, request, jsonify, session
from db import get_connection
from auth_utils import login_required, role_required
from routes.notification_routes import create_notification, notify_role

requirement_bp = Blueprint("requirements", __name__, url_prefix="/api/requirements")


@requirement_bp.get("")
@login_required
def list_requirements():
    role = session["role"]
    user_id = session["user_id"]
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            if role == "ngo":
                cur.execute(
                    """
                    SELECT r.*, np.organization_name AS ngo_name, u.phone AS ngo_phone
                    FROM ngo_food_requirements r
                    JOIN users u ON u.id = r.ngo_id
                    LEFT JOIN ngo_profiles np ON np.user_id = u.id
                    WHERE r.ngo_id = %s
                    ORDER BY r.created_at DESC
                    """,
                    (user_id,),
                )
            else:
                cur.execute(
                    """
                    SELECT r.*, np.organization_name AS ngo_name, u.phone AS ngo_phone
                    FROM ngo_food_requirements r
                    JOIN users u ON u.id = r.ngo_id
                    LEFT JOIN ngo_profiles np ON np.user_id = u.id
                    ORDER BY r.created_at DESC
                    """
                )
            rows = cur.fetchall()

            reqs = []
            for r in rows:
                cur.execute(
                    """
                    SELECT rr.message, rr.created_at, u.name AS donor_name, dp.organization_name AS donor_org
                    FROM requirement_responses rr
                    JOIN users u ON u.id = rr.donor_id
                    LEFT JOIN donor_profiles dp ON dp.user_id = u.id
                    WHERE rr.requirement_id = %s
                    ORDER BY rr.created_at DESC
                    """,
                    (r["id"],),
                )
                responses = [
                    {
                        "donorName": resp["donor_org"] or resp["donor_name"],
                        "message": resp["message"],
                        "createdAt": resp["created_at"].strftime("%Y-%m-%d %H:%M") if resp["created_at"] else "",
                    }
                    for resp in cur.fetchall()
                ]
                reqs.append({
                    "id": r["requirement_code"],
                    "ngoName": r["ngo_name"] or "Verified NGO",
                    "ngoPhone": r["ngo_phone"],
                    "category": r["category"],
                    "foodItem": r["food_item"],
                    "requiredQuantity": r["required_quantity"],
                    "peopleToServe": r["people_to_serve"],
                    "location": r["location"],
                    "requiredDate": r["required_date"].strftime("%Y-%m-%d") if r["required_date"] else "",
                    "description": r["description"] or "",
                    "status": r["status"],
                    "createdAt": r["created_at"].strftime("%Y-%m-%d %H:%M") if r["created_at"] else "",
                    "responses": responses,
                })
        return jsonify({"requirements": reqs})
    finally:
        conn.close()


@requirement_bp.post("")
@role_required("ngo")
def create_requirement():
    data = request.get_json(silent=True) or {}
    required = ["category", "foodItem", "requiredQuantity", "peopleToServe", "location", "requiredDate"]
    for f in required:
        if not str(data.get(f) or "").strip():
            return jsonify({"error": f"Missing required field: {f}"}), 400

    try:
        people = int(data["peopleToServe"])
        if people <= 0:
            raise ValueError()
    except ValueError:
        return jsonify({"error": "People to serve must be a positive number."}), 400

    ngo_id = session["user_id"]
    req_code = f"NREQ-{random.randint(1000, 9999)}"

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO ngo_food_requirements
                  (requirement_code, ngo_id, category, food_item, required_quantity, people_to_serve, location, required_date, description, status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'Open')
                """,
                (
                    req_code,
                    ngo_id,
                    data["category"].strip(),
                    data["foodItem"].strip(),
                    data["requiredQuantity"].strip(),
                    people,
                    data["location"].strip(),
                    data["requiredDate"].strip(),
                    (data.get("description") or "").strip(),
                ),
            )
            cur.execute("SELECT organization_name FROM ngo_profiles WHERE user_id = %s", (ngo_id,))
            ngo_row = cur.fetchone()
            ngo_name = ngo_row["organization_name"] if ngo_row else "An NGO"

            notify_role(
                cur,
                "donor",
                "NGO Food Requirement Posted",
                f"{ngo_name} needs {data['requiredQuantity'].strip()} of {data['foodItem'].strip()} for {people} people at {data['location'].strip()}.",
                category="requirement",
                related_code=req_code,
            )
            conn.commit()
        return jsonify({"requirementCode": req_code, "message": "Food requirement published and donors notified."}), 201
    finally:
        conn.close()


@requirement_bp.post("/<req_code>/respond")
@role_required("donor")
def respond_requirement(req_code):
    data = request.get_json(silent=True) or {}
    msg = (data.get("message") or "").strip()
    if not msg:
        return jsonify({"error": "Response message is required."}), 400

    code = req_code.strip().upper()
    donor_id = session["user_id"]

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, ngo_id, food_item FROM ngo_food_requirements WHERE UPPER(requirement_code) = %s",
                (code,),
            )
            req = cur.fetchone()
            if not req:
                return jsonify({"error": "Requirement not found."}), 404

            cur.execute(
                "INSERT INTO requirement_responses (requirement_id, donor_id, message) VALUES (%s, %s, %s)",
                (req["id"], donor_id, msg),
            )
            cur.execute("SELECT organization_name FROM donor_profiles WHERE user_id = %s", (donor_id,))
            don_row = cur.fetchone()
            don_name = don_row["organization_name"] if don_row else "A Donor"

            create_notification(
                cur,
                req["ngo_id"],
                "Donor Responded to Requirement",
                f"{don_name} responded to your {req['food_item']} request ({code}): {msg}",
                category="requirement",
                related_code=code,
            )
            conn.commit()
        return jsonify({"message": "Response sent to NGO."}), 201
    finally:
        conn.close()
