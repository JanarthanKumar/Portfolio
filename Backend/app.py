from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import pandas as pd
import numpy as np
import os
from database import init_db
from auth import register, login

app = Flask(__name__, static_folder="../Frontend", static_url_path="")
CORS(app)

init_db()

CSV_PATH = "../Frontend/stock_data.csv"
_df_cache = None

def get_df():
    global _df_cache
    if _df_cache is None:
        _df_cache = pd.read_csv(CSV_PATH)
    return _df_cache

def calc_stats(closes):
    returns = np.diff(closes) / closes[:-1]
    sharpe = np.mean(returns) / np.std(returns) if np.std(returns) != 0 else 0
    return {
        "risk": float(np.std(returns)),
        "return": float(np.mean(returns)),
        "min": float(np.min(closes)),
        "max": float(np.max(closes)),
        "avg": float(np.mean(closes)),
        "sharpe": float(sharpe),
        "prices": closes.tolist()
    }

@app.route("/")
def index():
    return send_from_directory("../Frontend", "index.html")

@app.route("/home")
def home():
    return send_from_directory("../Frontend", "home.html")

@app.route("/dashboard")
def dashboard():
    return send_from_directory("../Frontend", "dashboard.html")

@app.route("/register", methods=["POST"])
def register_route():
    data = request.get_json()
    result = register(data["email"], data["phone"], data["password"])
    return jsonify(result)

@app.route("/login", methods=["POST"])
def login_route():
    data = request.get_json()
    result = login(data["email"], data["password"])
    return jsonify(result)

@app.route("/risk", methods=["GET"])
def risk_route():
    stock = request.args.get("stock")
    df = get_df()
    df = df[df["Stock"] == stock].sort_values("Date")
    stats = calc_stats(df["Close"].values)
    stats["stock"] = stock
    return jsonify(stats)

@app.route("/compare", methods=["GET"])
def compare_route():
    df = get_df()
    result = {}
    for stock in df["Stock"].unique():
        closes = df[df["Stock"] == stock].sort_values("Date")["Close"].values
        result[stock] = calc_stats(closes)
    return jsonify(result)

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
