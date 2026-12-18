import os
from pathlib import Path
from flask import Flask, send_from_directory, jsonify
from config import Config
from db import get_connection
from routes.auth_routes import auth_bp
from routes.donation_routes import donation_bp
from routes.request_routes import request_bp
from routes.admin_routes import admin_bp
from routes.notification_routes import notification_bp
from routes.requirement_routes import requirement_bp
from routes.marketplace_routes import marketplace_bp
from routes.rescue_routes import rescue_bp
from rescue_scheduler import start_background_scheduler

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


def create_app():
    app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
    app.config.from_object(Config)

    # Register API blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(donation_bp)
    app.register_blueprint(request_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(notification_bp)
    app.register_blueprint(requirement_bp)
    app.register_blueprint(marketplace_bp)
    app.register_blueprint(rescue_bp)

    if os.getenv("FLASK_ENV") != "testing":
        start_background_scheduler(60)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "FoodBridge Flask API"})

    @app.get("/api/health/db")
    def health_db():
        try:
            conn = get_connection()
            with conn.cursor() as cur:
                cur.execute("SELECT 1 AS ok")
                cur.fetchone()
            conn.close()
            return jsonify({"status": "ok", "database": "connected"})
        except Exception as exc:
            return jsonify({"status": "error", "database": str(exc)}), 500

    # Serve existing frontend pages
    @app.get("/")
    def index():
        return send_from_directory(FRONTEND_DIR, "index.html")

    @app.get("/<path:filename>")
    def serve_frontend(filename):
        target = FRONTEND_DIR / filename
        if target.is_file():
            return send_from_directory(FRONTEND_DIR, filename)
        return send_from_directory(FRONTEND_DIR, "index.html")

    return app


if __name__ == "__main__":
    application = create_app()
    is_dev = os.getenv("FLASK_ENV", "development") == "development"
    application.run(host="0.0.0.0", port=Config.FLASK_PORT, debug=is_dev)
