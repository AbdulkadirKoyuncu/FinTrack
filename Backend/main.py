from fastapi import FastAPI, Depends, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os, sys, signal, datetime, bcrypt, jwt, yfinance as yf
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship

if getattr(sys, 'frozen', False): BASE_DIR = os.path.dirname(sys.executable)
else: BASE_DIR = os.path.dirname(os.path.abspath(__file__))

db_path, dist_path = os.path.join(BASE_DIR, "portfolio.db"), os.path.join(BASE_DIR, "dist")
SQLALCHEMY_DATABASE_URL = f"sqlite:///{db_path}"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    username = Column(String, unique=True)
    hashed_password = Column(String)
    transactions = relationship("TransactionModel", back_populates="owner")

class TransactionModel(Base):
    __tablename__ = "transactions"
    id = Column(Integer, primary_key=True)
    symbol, quantity, average_cost, cost_currency, sector = Column(String), Column(Float), Column(Float), Column(String), Column(String)
    user_id = Column(Integer, ForeignKey("users.id"))
    owner = relationship("User", back_populates="transactions")

Base.metadata.create_all(bind=engine)
SECRET_KEY = os.getenv("APP_SECRET_KEY", "standalone-secure-key-2026")

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

class UserCreate(BaseModel): username: str; password: str
class TransactionCreate(BaseModel): symbol: str; quantity: float; average_cost: float; cost_currency: str; sector: str

@app.get("/api/portfolio")
def get_portfolio(authorization: str = Header(None), db: Session = Depends(get_db)):
    token = authorization.split(" ")[1]
    payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    user = db.query(User).filter(User.username == payload.get("sub")).first()
    
    try: 
        rate_data = yf.download("TRY=X", period="1d", interval="1m", progress=False)
        rate = float(rate_data['Close'].iloc[-1])
    except: rate = 32.5
    
    txs = db.query(TransactionModel).filter(TransactionModel.user_id == user.id).all()
    res, t_usd, t_try = [], 0, 0
    crypto_bases = ["BTC", "ETH", "BNB", "SOL", "XRP", "ADA", "DOGE", "AVAX", "LINK", "LTC", "DOT", "TRX", "SHIB", "MATIC"]
    
    for i in txs:
        sym = i.symbol.upper()
        lp, cur = i.average_cost, i.cost_currency
        
        if sym == "GOLDGRAM":
            try: 
                gold_data = yf.download("GC=F", period="1d", interval="1m", progress=False)
                lp = (float(gold_data['Close'].iloc[-1]) / 31.1034) * rate
                cur = "TRY"
            except: pass
        else:
            fetch_sym = sym
            # Smart Filter for Crypto and Turkish Investment Funds
            if fetch_sym.endswith("USDT"): fetch_sym = fetch_sym.replace("USDT", "-USD")
            elif fetch_sym in crypto_bases: fetch_sym = f"{fetch_sym}-USD"
            elif len(fetch_sym) == 3 and not fetch_sym.endswith(".IS"): fetch_sym = f"{fetch_sym}.IS" # TI2 -> TI2.IS
            
            try: 
                ticker_data = yf.download(fetch_sym, period="1d", interval="1m", progress=False)
                if not ticker_data.empty:
                    lp = float(ticker_data['Close'].iloc[-1])
                    if ".IS" in fetch_sym: cur = "TRY"
                    elif "-USD" in fetch_sym: cur = "USD"
                    else: cur = "USD"
            except: pass
            
        a_usd = i.average_cost / rate if i.cost_currency == 'TRY' else i.average_cost
        a_try = i.average_cost if i.cost_currency == 'TRY' else i.average_cost * rate
        l_usd = lp / rate if cur == 'TRY' else lp
        l_try = lp if cur == 'TRY' else lp * rate
        
        invested_usd = i.quantity * a_usd
        invested_try = i.quantity * a_try
        v_usd = i.quantity * l_usd
        v_try = i.quantity * l_try
        
        p_l = round(((l_try - a_try) / a_try * 100), 2) if a_try > 0 else 0
        t_usd += v_usd; t_try += v_try
        
        res.append({
            "id": i.id, "name": sym, "quantity": i.quantity, 
            "average_cost": i.average_cost, "cost_currency": i.cost_currency, "sector": i.sector,
            "average_cost_usd": a_usd, "average_cost_try": a_try,
            "current_price_usd": l_usd, "current_price_try": l_try,
            "invested_usd": invested_usd, "invested_try": invested_try,
            "value_usd": v_usd, "value_try": v_try, "p_l": p_l
        })
        
    return {"portfolio": res, "total_usd": t_usd, "total_try": t_try}

@app.post("/api/register")
def register(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == user.username).first(): raise HTTPException(400, "User exists")
    db.add(User(username=user.username, hashed_password=bcrypt.hashpw(user.password.encode(), bcrypt.gensalt()).decode()))
    db.commit(); return {"msg": "Success"}

@app.post("/api/login")
def login(user: UserCreate, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.username == user.username).first()
    if not u or not bcrypt.checkpw(user.password.encode(), u.hashed_password.encode()): raise HTTPException(400, "Failure")
    token = jwt.encode({"sub": u.username, "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=24)}, SECRET_KEY, algorithm="HS256")
    return {"access_token": token, "token_type": "bearer"}

@app.post("/api/portfolio")
def add_tx(tx: TransactionCreate, authorization: str = Header(None), db: Session = Depends(get_db)):
    payload = jwt.decode(authorization.split(" ")[1], SECRET_KEY, algorithms=["HS256"])
    u = db.query(User).filter(User.username == payload.get("sub")).first()
    db.add(TransactionModel(symbol=tx.symbol.upper(), quantity=tx.quantity, average_cost=tx.average_cost, cost_currency=tx.cost_currency, sector=tx.sector, user_id=u.id))
    db.commit(); return {"msg": "Success"}

@app.put("/api/portfolio/{item_id}")
def update_tx(item_id: int, tx: TransactionCreate, authorization: str = Header(None), db: Session = Depends(get_db)):
    payload = jwt.decode(authorization.split(" ")[1], SECRET_KEY, algorithms=["HS256"])
    u = db.query(User).filter(User.username == payload.get("sub")).first()
    item = db.query(TransactionModel).filter(TransactionModel.id == item_id, TransactionModel.user_id == u.id).first()
    if item:
        item.symbol = tx.symbol.upper()
        item.quantity = tx.quantity
        item.average_cost = tx.average_cost
        item.cost_currency = tx.cost_currency
        item.sector = tx.sector
        db.commit()
    return {"msg": "Updated"}

@app.delete("/api/portfolio/{item_id}")
def delete_tx(item_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    payload = jwt.decode(authorization.split(" ")[1], SECRET_KEY, algorithms=["HS256"])
    u = db.query(User).filter(User.username == payload.get("sub")).first()
    item = db.query(TransactionModel).filter(TransactionModel.id == item_id, TransactionModel.user_id == u.id).first()
    if item:
        db.delete(item)
        db.commit()
    return {"msg": "Deleted"}

@app.post("/api/shutdown")
def shutdown(authorization: str = Header(None)):
    os.kill(os.getpid(), signal.SIGINT); return {"msg": "Terminated"}

if os.path.exists(dist_path):
    app.mount("/assets", StaticFiles(directory=os.path.join(dist_path, "assets")), name="assets")
    @app.get("/{path:path}")
    async def serve(path: str): return FileResponse(os.path.join(dist_path, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)