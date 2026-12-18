# FoodBridge — Connecting Surplus Food with People in Need

**5th Semester B.Tech DevOps Mini-Project**

FoodBridge is a full-stack web platform that connects restaurants, hotels, caterers, and individual donors with verified NGOs to rescue surplus food and track every batch from listing to community distribution.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (role-separated Donor, NGO, Admin, and Tracking portals)
- **Backend:** Python 3, Flask, Gunicorn, PyMySQL, Werkzeug (`pbkdf2:sha256` password hashing)
- **Database:** MySQL 8.0 (relational schema with 6 normalized tables)
- **DevOps:** Git & GitHub, Docker & Docker Compose, GitHub Actions CI/CD, Render deployment config

---

## Project Structure
```text
Food bridge/
├── .github/workflows/ci.yml   # GitHub Actions CI pipeline (MySQL + pytest)
├── .gitignore                 # Excludes .env, .venv, __pycache__, secrets
├── .dockerignore
├── Dockerfile                 # Production Flask + Gunicorn image
├── docker-compose.yml         # Multi-container Flask + MySQL 8.0 stack
├── render.yaml                # Cloud deployment blueprint (Render)
├── backend/
│   ├── app.py                 # Flask application factory
│   ├── wsgi.py                # Gunicorn WSGI entrypoint
│   ├── config.py              # Environment-driven configuration
│   ├── db.py                  # PyMySQL connection & schema initializer
│   ├── auth_utils.py          # Password hashing & RBAC decorators
│   ├── schema.sql             # MySQL relational database schema
│   ├── seed_demo.py           # Optional demo data seeder
│   ├── requirements.txt
│   ├── .env.example           # Environment variable template
│   ├── routes/                # REST API blueprints (auth, donations, requests, admin)
│   └── tests/                 # Automated backend test suite
└── frontend/                  # Responsive HTML/CSS/JS portals
```

---

## 1. Local Setup (Without Docker)

### Prerequisites
- Python 3.11+
- MySQL Server 8.0+

### Steps
1. **Configure environment variables:**
   ```powershell
   copy backend\.env.example backend\.env
   ```
   Edit `backend\.env` with your local `MYSQL_PASSWORD` and a strong `SECRET_KEY`.

2. **Install dependencies:**
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\pip.exe install -r requirements.txt
   ```

3. **Initialize MySQL database (and optional demo accounts):**
   ```powershell
   .\.venv\Scripts\python.exe seed_demo.py
   ```

4. **Run the Flask server:**
   ```powershell
   .\.venv\Scripts\python.exe app.py
   ```
   Open `http://127.0.0.1:5000` in your browser.

---

## 2. Running with Docker Compose

1. Create a `.env` file in the project root (or export env vars):
   ```env
   SECRET_KEY=your-strong-secret-key
   MYSQL_ROOT_PASSWORD=your-root-password
   MYSQL_PASSWORD=your-app-password
   ```
2. Build and start both Flask (`web`) and MySQL (`db`):
   ```bash
   docker compose up --build -d
   ```
3. Access the application at `http://localhost:5000`.
4. (Optional) Seed demo data inside the running container:
   ```bash
   docker compose exec web python backend/seed_demo.py
   ```

---

## 3. Running Automated Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -v
```

GitHub Actions (`.github/workflows/ci.yml`) automatically installs dependencies, spins up a MySQL 8.0 service container, loads `backend/schema.sql`, and runs the test suite on every push or pull request.

---

## 4. Production Deployment (Render / Railway / Cloud VM)

- Configure environment variables on your hosting platform:
  - `SECRET_KEY`
  - `FLASK_ENV=production`
  - `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB`
- Start command: `gunicorn --chdir backend wsgi:app --bind 0.0.0.0:$PORT`
- Health check endpoint: `GET /api/health` (and `GET /api/health/db` for database connectivity).
