import hashlib
from models import create_user, get_user
from otp import generate_otp

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def register(email, phone, password):
    hashed = hash_password(password)
    success = create_user(email, phone, hashed)
    if success:
        return {"message": "Registered successfully!"}
    return {"message": "Email already exists."}

def login(email, password):
    user = get_user(email)
    if user and user["password"] == hash_password(password):
        otp = generate_otp(email)
        return {"message": "Login successful", "otp": otp}
    return {"message": "Invalid credentials", "otp": None}
