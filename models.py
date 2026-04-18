from sqlalchemy import Column, Integer, String
from database import Base

class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String, index=True)
    review_text = Column(String)
    rating = Column(Integer)
    date = Column(String)
    
    # NLP Extractions
    sentiment = Column(String) # Overall
    extracted_features = Column(String) # Serialized JSON string of {"quality": "Positive", ...}
