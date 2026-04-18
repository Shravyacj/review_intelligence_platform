from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import pandas as pd
import io
import re
from collections import Counter

from database import SessionLocal, engine, get_db
import models

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Beginner Review Intelligence")

# Mount static files folder to serve frontend natively
app.mount("/static", StaticFiles(directory="static"), name="static")

analyzer = SentimentIntensityAnalyzer()

@app.get("/", response_class=HTMLResponse)
def read_root():
    # Helper to load the index.html on root
    with open("static/index.html", "r") as f:
        return f.read()

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed.")
    
    content = await file.read()
    try:
        # Read CSV using pandas
        df = pd.read_csv(io.StringIO(content.decode('utf-8')))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading CSV: {e}")
    
    # Verify expected columns
    expected_cols = ["product_name", "review_text", "rating", "date"]
    for col in expected_cols:
        if col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Missing expected column: '{col}'")
            
    reviews_added = 0
    for _, row in df.iterrows():
        text = str(row['review_text'])
        
        # Sentiment Analysis using VADER
        scores = analyzer.polarity_scores(text)
        compound = scores['compound']
        
        if compound >= 0.05:
            sentiment = "Positive"
        elif compound <= -0.05:
            sentiment = "Negative"
        else:
            sentiment = "Neutral"
            
        # Store in database
        db_review = models.Review(
            product_name=str(row['product_name']),
            review_text=text,
            rating=int(row['rating']),
            date=str(row['date']),
            sentiment=sentiment
        )
        db.add(db_review)
        reviews_added += 1
        
    db.commit()
    return {"message": f"Successfully uploaded and analyzed {reviews_added} reviews."}

@app.get("/analysis")
def get_analysis(db: Session = Depends(get_db)):
    reviews = db.query(models.Review).all()
    
    total = len(reviews)
    if total == 0:
        return {"total_reviews": 0, "distribution": {}, "top_complaints": []}
        
    sentiments = [r.sentiment for r in reviews]
    pos_count = sentiments.count("Positive")
    neg_count = sentiments.count("Negative")
    neu_count = sentiments.count("Neutral")
    
    # 4. Trend Detection: Top complaint keywords
    negative_reviews = [r.review_text.lower() for r in reviews if r.sentiment == "Negative"]
    
    # Basic word tokenization and stop word filtering
    stopwords = {"the", "and", "is", "it", "to", "a", "of", "for", "in", "with", "on", "was", "this", "that", "i", "my", "but", "not"}
    all_words = []
    
    for text in negative_reviews:
        # Keep only alphabetic characters
        words = re.findall(r'[a-z]+', text)
        filtered = [w for w in words if w not in stopwords and len(w) > 2]
        all_words.extend(filtered)
        
    # Get 5 most common complaint words
    word_counts = Counter(all_words)
    top_complaints = [{"word": word, "count": count} for word, count in word_counts.most_common(5)]
    
    return {
        "total_reviews": total,
        "distribution": {
            "positive_pct": round((pos_count / total) * 100, 1),
            "negative_pct": round((neg_count / total) * 100, 1),
            "neutral_pct": round((neu_count / total) * 100, 1)
        },
        "top_complaints": top_complaints
    }
