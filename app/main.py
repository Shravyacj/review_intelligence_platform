from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, products, reviews, admin
from app import models
from app.database import engine
from app.sentiment import AspectSentimentAnalyzer
from app.trends import TrendDetector

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="TrustMarket E-Commerce API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(products.router)
app.include_router(reviews.router)
app.include_router(admin.router)

@app.get("/")
async def root():
    return {"message": "TrustMarket API running"}