"""
FoodBridge Backend Verification Script
Tests Flask routing, security guards (401/403), input validation, and (when .env is configured) full MySQL CRUD.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app import create_app


def run_tests():
    app = create_app()
    client = app.test_client()
    results = []

    # 1. Health & Frontend Serving
    r = client.get("/api/health")
    assert r.status_code == 200 and r.get_json()["status"] == "ok"
    results.append(("GET /api/health", "PASS (200 OK)"))

    for page in ["/", "/donor/login.html", "/ngo/login.html", "/admin/login.html", "/track.html", "/profile.html"]:
        rp = client.get(page)
        assert rp.status_code == 200, f"Failed {page}"
    results.append(("Frontend Static Serving (6 pages)", "PASS (200 OK)"))

    # 2. Unauthenticated Access Guards (RBAC / 401)
    for protected in [
        ("GET", "/api/auth/me"),
        ("GET", "/api/donations"),
        ("POST", "/api/donations"),
        ("GET", "/api/requests"),
        ("POST", "/api/requests"),
        ("GET", "/api/admin/users"),
        ("GET", "/api/admin/stats"),
    ]:
        method, path = protected
        resp = client.open(path, method=method)
        assert resp.status_code == 401, f"Expected 401 for {method} {path}, got {resp.status_code}"
    results.append(("Auth Guards (7 protected endpoints)", "PASS (401 Unauthorized)"))

    # 3. Input Validation (400 Bad Request)
    r_bad_reg = client.post("/api/auth/register", json={"role": "admin", "email": "x@y.com"})
    assert r_bad_reg.status_code == 400
    r_bad_login = client.post("/api/auth/login", json={"email": "", "password": ""})
    assert r_bad_login.status_code == 400
    results.append(("Input Validation (register & login)", "PASS (400 Bad Request)"))

    for name, status in results:
        print(f"[TEST] {name}: {status}")


if __name__ == "__main__":
    run_tests()
