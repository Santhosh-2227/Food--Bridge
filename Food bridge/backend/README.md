# FoodBridge — Phase 2 Backend Guide (Python Flask + MySQL)

This directory is reserved for the **Python Flask** backend and **MySQL** database integration in Phase 2.

## How the Frontend Connects to Flask
The frontend already separates preview data from API calls:
- `frontend/assets/js/mock-data.js`: Contains sample preview data only.
- `frontend/assets/js/api-client.js`: Contains `USE_MOCK_DATA = true` and `API_BASE_URL = "/api"`.

When Flask is implemented:
1. Expose REST endpoints matching `api-client.js`:
   - `POST /api/auth/login`
   - `POST /api/auth/register`
   - `PUT /api/users/<id>`
   - `GET /api/donations`, `POST /api/donations`, `PATCH /api/donations/<id>/status`
   - `GET /api/requests`, `POST /api/requests`
2. Set `USE_MOCK_DATA = false` in `frontend/assets/js/api-client.js`.
3. Serve `frontend/` as static/template files or via Flask Blueprints.
