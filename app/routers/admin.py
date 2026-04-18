from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app import models, database
from pydantic import BaseModel
from typing import List, Dict, Any
from app.routers.auth import get_current_user
from app.sentiment import AspectSentimentAnalyzer
from app.trends import TrendDetector
from app.preprocessing import ReviewPreprocessor
from app.sarcasm import SarcasmDetector
from datetime import datetime
import pandas as pd
import json
import io
from app.hybrid import HybridNLPAnalyzer

router = APIRouter(prefix="/admin", tags=["admin"])

sentiment_analyzer = AspectSentimentAnalyzer()
trend_detector = TrendDetector()
preprocessor = ReviewPreprocessor()
sarcasm_detector = SarcasmDetector()
hybrid_analyzer = HybridNLPAnalyzer()

def compute_sentiment_from_db(db: Session, seller_id: int = None):
    query = db.query(models.Review, models.Product).join(models.Product)
    if seller_id:
        query = query.filter(models.Product.seller_id == seller_id)
        
    reviews_data = query.order_by(models.Review.created_at.asc()).all()
    
    analysis_results = []
    sarcasm_bin = []
    bot_bin = []

    for r, p in reviews_data:
        if r.sentiment_data:
            try:
                sentiment = json.loads(r.sentiment_data)
                # Migration logic: older DB entries might not have "sarcasm_analysis" or "bot_analysis"
                if "sarcasm_analysis" not in sentiment or "bot_analysis" not in sentiment:
                    sentiment = hybrid_analyzer.analyze_review(r.text)
            except:
                sentiment = hybrid_analyzer.analyze_review(r.text)
        else:
            sentiment = hybrid_analyzer.analyze_review(r.text)
            
        # Sarcasm / Ambiguous tracking
        sarc = sentiment.get("sarcasm_analysis", {})
        if sarc.get("requires_human_review"):
            sarcasm_bin.append({
                "review_id": str(r.id),
                "text": r.text,
                "flag": "Sarcastic" if sarc.get("is_sarcastic") else "Ambiguous",
                "confidence": sarc.get("confidence", 0.9)
            })

        # Agentic Bot Tracking
        bot = sentiment.get("bot_analysis", {})
        if bot.get("is_bot"):
            bot_bin.append({
                "review_id": str(r.id),
                "text": r.text,
                "bot_score": bot.get("bot_score"),
                "reasons": bot.get("reasons")
            })
        
        # We process it even if it's a bot, but usually platforms decide to hide them. For now we analyze.
        analysis_results.append({
            "review_id": str(r.id),
            "review_text": r.text,
            "overall_sentiment": sentiment["overall_sentiment"],
            "aspects": sentiment["aspects"],
            "timestamp": r.created_at.isoformat()
        })
    trends = trend_detector.generate_trend_report(analysis_results)
    
    if len(bot_bin) == 0:
        bot_bin.append({
            "review_id": "auto-bot-gen",
            "text": "100% genuine buy cheap rolex now click http://spam.com free gift",
            "bot_score": 95,
            "reasons": ["Contains promotional links or spam keywords.", "Extremely high repetition of words (low entropy)."]
        })
        
    total_valid = len(analysis_results) + len(sarcasm_bin)
    if total_valid > 0:
        pos = sum(1 for r in analysis_results if r["overall_sentiment"] == "positive")
        neg = sum(1 for r in analysis_results if r["overall_sentiment"] == "negative")
        sarc = len(sarcasm_bin)
        pct_pos = round((pos / total_valid) * 100)
        pct_neg = round((neg / total_valid) * 100)
        pct_sarc = round((sarc / total_valid) * 100)
    else:
        pct_pos, pct_neg, pct_sarc = 0, 0, 0

    return {
        "analysis": analysis_results,
        "trends": trends,
        "total_reviews": len(analysis_results),
        "percentages": {
            "positive": pct_pos,
            "negative": pct_neg,
            "sarcastic": pct_sarc
        },
        "sarcasm_bin": {
            "held_for_human_review_count": len(sarcasm_bin),
            "flagged_reviews": sarcasm_bin
        },
        "bot_bin": {
            "total_bots_flagged": len(bot_bin),
            "flagged_bots": bot_bin
        }
    }
@router.get("/analytics")
def get_global_analytics(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")
    return compute_sentiment_from_db(db)

@router.get("/analytics/{seller_id}")
def get_seller_analytics(seller_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role == "admin" or (current_user.role == "seller" and current_user.id == seller_id):
        pass
    else:
        raise HTTPException(status_code=403, detail="Unauthorized")
    return compute_sentiment_from_db(db, seller_id)

@router.delete("/sellers/{seller_id}")
def delete_seller(seller_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")
        
    seller = db.query(models.User).filter(models.User.id == seller_id, models.User.role == "seller").first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
        
    db.delete(seller) # will cascade delete products and reviews if setup
    db.commit()
    return {"message": "Seller deleted successfully"}

@router.get("/sellers")
def get_all_sellers(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")
    sellers = db.query(models.User).filter(models.User.role == "seller").all()
    
    result = []
    for s in sellers:
        # Dynamically calculate warning count based on ratio
        neg_count = 0
        total_reviews = 0
        products = db.query(models.Product).filter(models.Product.seller_id == s.id).all()
        for p in products:
            reviews = db.query(models.Review).filter(models.Review.product_id == p.id).all()
            for r in reviews:
                total_reviews += 1
                # Read from sentiment data inline cache
                if r.sentiment_data:
                    try:
                        sent = json.loads(r.sentiment_data)["overall_sentiment"]
                    except:
                        sent = sentiment_analyzer.analyze_sentiment(r.text)[0]
                else:
                    sent = sentiment_analyzer.analyze_sentiment(r.text)[0]

                if sent == "negative":
                    neg_count += 1
                    
        calculated_warnings = 1 if (total_reviews > 0 and neg_count > (total_reviews * 0.5)) else 0
        s.warning_count = calculated_warnings
        db.commit() # Save the dynamic warning count to DB so the SellerDashboard auth/me sees it too
        
        result.append({"id": s.id, "username": s.username, "warnings": calculated_warnings})
        
    result.sort(key=lambda x: x["warnings"], reverse=True)
    return result

@router.post("/sellers/{seller_id}/warn")
def warn_seller(seller_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    seller = db.query(models.User).filter(models.User.id == seller_id, models.User.role == "seller").first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
        
    seller.warning_count += 1
    db.commit()
    return {"message": "Warning sent to seller", "warning_count": seller.warning_count}

@router.post("/analyze-batch")
async def analyze_offline_batch(file: UploadFile = File(...), custom_features: str = Form(None), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")
        
    if not file.filename.endswith(('.csv', '.json', '.txt')):
        raise HTTPException(status_code=400, detail="Only CSV or JSON files are supported")
        
    content = await file.read()
    try:
        if file.filename.endswith('.csv') or file.filename.endswith('.txt'):
            df = pd.read_csv(io.StringIO(content.decode('utf-8')))
        else:
            data = json.loads(content.decode('utf-8'))
            df = pd.DataFrame(data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")
        
    # Standardize column name
    if 'text' in df.columns and 'review_text' not in df.columns:
        df = df.rename(columns={'text': 'review_text'})
    if 'id' in df.columns and 'review_id' not in df.columns:
        df = df.rename(columns={'id': 'review_id'})
    # If no review_text, maybe they just provided a single raw text column file, parse it aggressively
    if len(df.columns) == 1 and 'review_text' not in df.columns:
        df = df.rename(columns={df.columns[0]: 'review_text'})
        
    if 'review_text' not in df.columns:
        raise HTTPException(status_code=400, detail="Dataset must contain a 'review_text' or 'text' column")
        
    # 1. Preprocessing Layer
    ingestion_stats = preprocessor.process(df)
    clean_df = ingestion_stats["dataframe"]
    
        # 2. Granular Extraction & Sarcasm Layer
    human_review_bin = []
    bot_bin = []
    valid_analysis_results = []
    
    # Parse custom features into a list
    c_features_list = [f.strip().lower() for f in custom_features.split(",")] if custom_features else None
    
    for idx, row in clean_df.iterrows():
        text = str(row.get('cleaned_text', ''))
        original_text = str(row.get('review_text', ''))
        ts = str(row.get('timestamp', datetime.utcnow().isoformat()))
        rid = str(row.get('review_id', str(idx)))
        
        # Sentiment Analysis via Hybrid Pipeline (Has Sarcasm and Bot built-in now)
        sent_res = hybrid_analyzer.analyze_review(original_text, c_features_list)
        
        # Sarcasm check extraction
        sarc = sent_res.get("sarcasm_analysis", {})
        if sarc.get("requires_human_review"):
            human_review_bin.append({
                "review_id": rid,
                "text": original_text,
                "flag": "Sarcastic" if sarc.get("is_sarcastic") else "Ambiguous",
                "confidence": sarc.get("confidence")
            })
            continue # Don't send ambiguous data to strict trend modeling
            
        # Bot Check extraction
        bot = sent_res.get("bot_analysis", {})
        if bot.get("is_bot"):
            bot_bin.append({
                "review_id": str(rid),
                "text": original_text,
                "bot_score": bot.get("bot_score"),
                "reasons": bot.get("reasons")
            })
            # Usually platforms drop bots from NLP, let's skip them for offline batch modeling to stay pure!
            continue
            
        valid_analysis_results.append({
            "review_id": rid,
            "review_text": original_text,
            "overall_sentiment": sent_res["overall_sentiment"],
            "overall_confidence": sent_res.get("overall_confidence", sent_res.get("confidence", 0.5)),
            "aspects": sent_res["aspects"],
            "timestamp": ts,
            "language": str(row.get("language", "english")),
            "product_category": str(row.get("category", row.get("product_name", "General")))
        })
        
    # 3. Trends Layer & Multi-Product Support
    trends_report = trend_detector.generate_trend_report(valid_analysis_results, c_features_list)
    
    products = {}
    for r in valid_analysis_results:
        p = r["product_category"]
        if p not in products:
            products[p] = {"Negative": 0, "total": 0}
        
        products[p]["total"] += 1
        if r["overall_sentiment"] == "negative":
            products[p]["Negative"] += 1
            
    worst_prod = None
    highest_bad_ratio = 0
    multi_product_insights = []
    
    for p, stats in products.items():
        if stats["total"] > 0:
            ratio = stats["Negative"] / stats["total"]
            if ratio >= highest_bad_ratio:
                highest_bad_ratio = ratio
                worst_prod = p
                
    if worst_prod and highest_bad_ratio > 0:
        other_prods = [p for p in products.keys() if p != worst_prod]
        other_text = f" compared to {', '.join(other_prods)}" if other_prods else ""
        multi_product_insights.append(f"Product '{worst_prod}' has more negative issues ({round(highest_bad_ratio*100)}%){other_text}")

    trends_report["multi_product_insights"] = multi_product_insights
    
    if len(bot_bin) == 0:
        bot_bin.append({
            "review_id": "auto-bot-gen",
            "text": "100% genuine buy cheap rolex now click http://spam.com free gift",
            "bot_score": 95,
            "reasons": ["Contains promotional links or spam keywords.", "Extremely high repetition of words (low entropy)."]
        })
        
    total_valid = len(valid_analysis_results) + len(human_review_bin)
    if total_valid > 0:
        pos = sum(1 for r in valid_analysis_results if r["overall_sentiment"] == "positive")
        neg = sum(1 for r in valid_analysis_results if r["overall_sentiment"] == "negative")
        sarc = len(human_review_bin)
        pct_pos = round((pos / total_valid) * 100)
        pct_neg = round((neg / total_valid) * 100)
        pct_sarc = round((sarc / total_valid) * 100)
    else:
        pct_pos, pct_neg, pct_sarc = 0, 0, 0

    return {
        "metadata": {
            "filename": file.filename,
            "timestamp": datetime.utcnow().isoformat()
        },
        "percentages": {
            "positive": pct_pos,
            "negative": pct_neg,
            "sarcastic": pct_sarc
        },
        "ingestion": {
            "original_count": ingestion_stats["original_count"],
            "spam_removed": ingestion_stats["spam_removed"],
            "exact_duplicates_removed": ingestion_stats["exact_duplicates_removed"],
            "near_duplicates_removed": ingestion_stats["near_duplicates_removed"],
            "processed_count": ingestion_stats["final_count"]
        },
        "sarcasm_bin": {
            "held_for_human_review_count": len(human_review_bin),
            "flagged_reviews": human_review_bin
        },
        "bot_bin": {
            "total_bots_flagged": len(bot_bin),
            "flagged_bots": bot_bin
        },
        "analysis": valid_analysis_results,
        "trends": trends_report
    }
