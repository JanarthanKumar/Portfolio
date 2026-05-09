from database import get_db

def create_user(email, phone, password):
    conn = get_db()
    try:
        conn.execute("INSERT INTO users (email, phone, password) VALUES (?, ?, ?)", (email, phone, password))
        conn.commit()
        return True
    except Exception:
        return False
    finally:
        conn.close()

def get_user(email):
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    return user
