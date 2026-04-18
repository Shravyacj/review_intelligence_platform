from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app import models, database
from pydantic import BaseModel
from typing import List
from app.routers.auth import get_current_user
from datetime import datetime
import json
from app.hybrid import HybridNLPAnalyzer

router = APIRouter(prefix="/reviews", tags=["reviews"])
analyzer = HybridNLPAnalyzer()

class ReviewCreate(BaseModel):
    text: str
    rating: int = 3

class ReviewOut(BaseModel):
    id: int
    text: str
    rating: int
    created_at: datetime
    product_id: int
    customer_id: int
    
    class Config:
        from_attributes = True

@router.get("/{product_id}", response_model=List[ReviewOut])
def get_reviews_for_product(product_id: int, db: Session = Depends(database.get_db)):
    reviews = db.query(models.Review).filter(models.Review.product_id == product_id).order_by(models.Review.created_at.desc()).all()
    return reviews

@router.post("/{product_id}", response_model=ReviewOut)
def create_review(product_id: int, review: ReviewCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "customer":
        raise HTTPException(status_code=403, detail="Only customers can leave reviews")
    
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    db_review = models.Review(**review.dict(), product_id=product_id, customer_id=current_user.id)
    db.add(db_review)
    db.commit()
    db.refresh(db_review)
    
    # Run hybrid analyzer asynchronously or inline and save
    try:
        sentiment_result = analyzer.analyze_review(db_review.text)
        db_review.sentiment_data = json.dumps(sentiment_result)
        db.commit()
    except Exception as e:
        print(f"Failed to process sentiment inline: {e}")
        
    return db_review
