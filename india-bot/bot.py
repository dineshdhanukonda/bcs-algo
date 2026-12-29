import os
import time
import random
import requests

BACKEND = os.getenv("BACKEND_URL", "http://backend:5000")
WATCH = ["NIFTY 50", "BANKNIFTY", "RELIANCE", "TCS", "INFY", "HDFCBANK"]
BASE = {"NIFTY 50": 24500, "BANKNIFTY": 52200, "RELIANCE": 2950, "TCS": 4100, "INFY": 1880, "HDFCBANK": 1640}

prices = dict(BASE)
ticks = 0

print("india-bot starting (paper trading mode)", flush=True)

while True:
    try:
        for sym in WATCH:
            drift = random.uniform(-0.4, 0.4) / 100
            prices[sym] = round(prices[sym] * (1 + drift), 2)

        ticks += 1
        requests.post(f"{BACKEND}/api/prices", json=prices, timeout=5)
        requests.post(f"{BACKEND}/api/bot", json={}, timeout=5) if False else None
        requests.post(f"{BACKEND}/api/status", json={}, timeout=5) if False else None

        if ticks % 3 == 0:
            sym = random.choice(WATCH)
            side = "BUY" if prices[sym] < BASE[sym] else "SELL"
            sig = {"symbol": sym, "side": side, "price": prices[sym], "reason": "mean-reversion paper signal"}
            requests.post(f"{BACKEND}/api/signals", json=sig, timeout=5)
            print("signal:", sig, flush=True)

        print(f"tick {ticks} ok", flush=True)
    except Exception as e:
        print("loop error:", e, flush=True)

    time.sleep(15)