from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import pandas as pd
import io
import json

from database import SessionLocal, engine, get_db
import models
from nlp_logic import analyze_review_text, compute_trends

# Create DB
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Intelligence Main Project")

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse)
def read_root():
    with open("static/index.html", "r") as f:
        return f.read()

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV allowed")
    
    content = await file.read()
    try:
        df = pd.read_csv(io.StringIO(content.decode('utf-8')))
    except:
        raise HTTPException(status_code=400, detail="Error reading CSV")
        
    for col in ["product_name", "review_text", "rating", "date"]:
        if col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Missing column: {col}")
            
    for _, row in df.iterrows():
        text = str(row['review_text'])
        overall, extracted_json = analyze_review_text(text)
        
        db_rev = models.Review(
            product_name=str(row['product_name']),
            review_text=text,
            rating=int(row['rating']),
            date=str(row['date']),
            sentiment=overall,
            extracted_features=extracted_json
        )
        db.add(db_rev)
    db.commit()
    return {"message": "CSV uploaded and analyzed successfully!"}

@app.get("/analytics")
def get_analytics(db: Session = Depends(get_db)):
    # Sort reviews by date for Trend Detection (Req #5)
    reviews = db.query(models.Review).order_by(models.Review.date.asc()).all()
    
    if not reviews:
        return {"error": "No data found."}
        
    total = len(reviews)
    sentiments = [r.sentiment for r in reviews]
    pos = sentiments.count("Positive")
    neg = sentiments.count("Negative")
    neu = sentiments.count("Neutral")
    
    # Feature Level Extract (Req #4)
    feature_complaints = {}
    for r in reviews:
        if r.sentiment == "Negative":
            try:
                feats = json.loads(r.extracted_features)
                for f in feats:
                    if f not in feature_complaints:
                        feature_complaints[f] = 0
                    feature_complaints[f] += 1
            except: pass
            
    # Multi-Product Compare (Req #7)
    products = {}
    for r in reviews:
        p = r.product_name
        if p not in products:
            products[p] = {"Positive": 0, "Negative": 0, "Neutral": 0, "total": 0}
        products[p][r.sentiment] += 1
        products[p]["total"] += 1
        
    product_insights = []
    # Identify worst product
    worst_prod = None
    highest_bad_ratio = 0
    for p, stats in products.items():
        ratio = stats["Negative"] / stats["total"]
        if ratio > highest_bad_ratio:
            highest_bad_ratio = ratio
            worst_prod = p
    if worst_prod:
         product_insights.append(f"'{worst_prod}' has the highest frequency of issues ({round(highest_bad_ratio*100)}% negative)")

    # Overall Text Summary (Req #10)
    summary_sentences = []
    
    # Synthetic Trend Warning (Req #6 & #9)
    trend_warning = compute_trends(reviews)
    summary_sentences.append(trend_warning)
    
    if feature_complaints:
        top_complaint = max(feature_complaints, key=feature_complaints.get)
        summary_sentences.append(f"{top_complaint.capitalize()} issues are currently the most recurring complaint across the platform.")
        
    if pos > neg:
        summary_sentences.append("Overall, Quality and Sentiment is highly rated across the board.")

    return {
        "summary": " | ".join(summary_sentences) + " | " + " | ".join(product_insights),
        "total_reviews": total,
        "sentiment_dist": [pos, neu, neg],
        "feature_labels": list(feature_complaints.keys()),
        "feature_data": list(feature_complaints.values()),
        "product_data": products
    }
