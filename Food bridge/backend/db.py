import pymysql
from pymysql.cursors import DictCursor
from config import Config


def get_connection(use_db=True):
    """Return a PyMySQL connection using environment configuration."""
    params = {
        "host": Config.MYSQL_HOST,
        "port": Config.MYSQL_PORT,
        "user": Config.MYSQL_USER,
        "password": Config.MYSQL_PASSWORD,
        "charset": "utf8mb4",
        "cursorclass": DictCursor,
        "autocommit": False,
    }
    if use_db:
        params["database"] = Config.MYSQL_DB
    params["ssl"] = {"ssl": {}}
    return pymysql.connect(**params)
    


def init_database():
    """Create the database and all relational tables from schema.sql if missing."""
    schema_path = __file__.replace("db.py", "schema.sql")
    with open(schema_path, "r", encoding="utf-8") as f:
        raw_sql = f.read()

    conn = get_connection(use_db=False)
    try:
        with conn.cursor() as cur:
            for stmt in raw_sql.split(";"):
                cleaned = stmt.strip()
                if cleaned:
                    cur.execute(cleaned)
        conn.commit()
    finally:
        conn.close()
