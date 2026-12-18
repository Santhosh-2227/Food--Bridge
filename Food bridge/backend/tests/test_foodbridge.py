"""
FoodBridge Automated Backend Test Suite
Covers:
- Health & static frontend serving
- Password hashing & RBAC security guards (401/403)
- Input validation (400)
- Full MySQL end-to-end workflows (when RUN_DB_TESTS=1, e.g., in CI or configured local MySQL)
"""
import os
import sys
import uuid
from pathlib import Path
import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from auth_utils import hash_password, verify_password
from db import get_connection
from rescue_scheduler import compute_halfway
from datetime import datetime


@pytest.fixture()
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_health_and_frontend_pages(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.get_json()["status"] == "ok"

    for page in ["/", "/marketplace.html", "/donor/login.html", "/ngo/login.html", "/admin/login.html", "/track.html", "/profile.html"]:
        resp = client.get(page)
        assert resp.status_code == 200, f"Failed to serve {page}"


def test_halfway_calculation():
    start = datetime(2026, 12, 2, 10, 0, 0)
    deadline = datetime(2026, 12, 2, 18, 0, 0)
    assert compute_halfway(start, deadline) == datetime(2026, 12, 2, 14, 0, 0)


def test_password_hashing():
    pw = "SecurePass123!"
    hashed = hash_password(pw)
    assert hashed != pw
    assert verify_password(pw, hashed) is True
    assert verify_password("WrongPass", hashed) is False


def test_unauthenticated_rbac_guards(client):
    protected = [
        ("GET", "/api/auth/me"),
        ("GET", "/api/donations"),
        ("POST", "/api/donations"),
        ("GET", "/api/requests"),
        ("POST", "/api/requests"),
        ("GET", "/api/admin/users"),
        ("GET", "/api/admin/stats"),
        ("GET", "/api/notifications"),
        ("GET", "/api/requirements"),
        ("GET", "/api/rescue/alerts"),
        ("GET", "/api/marketplace/admin/all"),
    ]
    for method, path in protected:
        resp = client.open(path, method=method)
        assert resp.status_code == 401, f"Expected 401 for {method} {path}"


def test_input_validation(client):
    r1 = client.post("/api/auth/register", json={"role": "admin", "email": "x@y.com"})
    assert r1.status_code == 400

    r2 = client.post("/api/auth/login", json={"email": "", "password": ""})
    assert r2.status_code == 400


@pytest.mark.skipif(os.getenv("RUN_DB_TESTS") != "1", reason="Set RUN_DB_TESTS=1 with MySQL configured to run live DB tests.")
def test_end_to_end_mysql_workflows():
    app = create_app()
    app.config["TESTING"] = True

    # 1. Verify database connectivity
    with app.test_client() as anon:
        db_res = anon.get("/api/health/db")
        assert db_res.status_code == 200
        assert db_res.get_json()["database"] == "connected"

    suffix = uuid.uuid4().hex[:6]
    donor_email = f"donor_{suffix}@test.org"
    ngo_email = f"ngo_{suffix}@test.org"
    admin_email = f"admin_{suffix}@test.org"
    pw = "TestPass123!"

    # Seed an admin user directly in DB for admin workflow test
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO users (public_id, role, name, email, password_hash, phone, city, address)
                VALUES (%s, 'admin', 'CI Admin', %s, %s, '+91 90000 00000', 'Bengaluru', 'HQ')
                """,
                (f"USR-ADM-{suffix}", admin_email, hash_password(pw)),
            )
            conn.commit()
    finally:
        conn.close()

    # 2. Donor registration, login, and donation submission
    with app.test_client() as donor_client:
        reg = donor_client.post("/api/auth/register", json={
            "role": "donor",
            "name": "Test Donor",
            "organization": "Test Kitchen",
            "donorType": "Restaurant",
            "email": donor_email,
            "password": pw,
            "phone": "+91 98000 11111",
            "address": "100ft Road, Bengaluru"
        })
        assert reg.status_code == 201

        donor_client.post("/api/auth/logout")
        login = donor_client.post("/api/auth/login", json={"email": donor_email, "password": pw, "role": "donor"})
        assert login.status_code == 200

        # Ensure donor cannot access admin stats (403)
        assert donor_client.get("/api/admin/stats").status_code == 403

        don = donor_client.post("/api/donations", json={
            "foodName": "CI Veg Pulao",
            "category": "Cooked Meals",
            "quantity": "30 meals (12 kg)",
            "servings": 30,
            "prepDate": "2026-12-02",
            "expiryTime": "2026-12-02T22:00",
            "pickupLocation": "100ft Road, Bengaluru",
            "description": "Freshly packed vegetarian meals"
        })
        assert don.status_code == 201
        tracking_id = don.get_json()["donation"]["id"]

    # 3. NGO registration, login, browse, and request
    with app.test_client() as ngo_client:
        ngo_reg = ngo_client.post("/api/auth/register", json={
            "role": "ngo",
            "name": "Test NGO Lead",
            "organization": "Test Relief Trust",
            "registrationNo": f"NGO-{suffix}",
            "email": ngo_email,
            "password": pw,
            "phone": "+91 97000 22222",
            "address": "Koramangala, Bengaluru"
        })
        assert ngo_reg.status_code == 201

        avail = ngo_client.get("/api/donations?availableOnly=true")
        assert avail.status_code == 200
        assert any(d["id"] == tracking_id for d in avail.get_json()["donations"])

        req_res = ngo_client.post("/api/requests", json={"donationId": tracking_id, "notes": "Van on the way"})
        assert req_res.status_code == 201
        req_code = req_res.get_json()["request"]["id"]

        # Duplicate request prevented
        dup = ngo_client.post("/api/requests", json={"donationId": tracking_id})
        assert dup.status_code == 409

    # 4. Admin login, review NGO request, update status, and check dynamic stats
    with app.test_client() as admin_client:
        adm_login = admin_client.post("/api/auth/login", json={"email": admin_email, "password": pw, "role": "admin"})
        assert adm_login.status_code == 200

        users_res = admin_client.get("/api/admin/users")
        assert users_res.status_code == 200

        accept_res = admin_client.patch(f"/api/admin/requests/{req_code}", json={"action": "accept"})
        assert accept_res.status_code == 200

        st_res = admin_client.patch(f"/api/donations/{tracking_id}/status", json={"status": "Completed"})
        assert st_res.status_code == 200

        stats_res = admin_client.get("/api/admin/stats")
        assert stats_res.status_code == 200
        assert stats_res.get_json()["summary"]["completed"] >= 1

        # Verify 5-stage tracking endpoint & history
        track_res = admin_client.get(f"/api/donations/{tracking_id}/track")
        assert track_res.status_code == 200
        assert track_res.get_json()["donation"]["status"] == "Completed"
        assert len(track_res.get_json()["history"]) >= 3
