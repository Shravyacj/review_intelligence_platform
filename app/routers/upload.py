from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
import pandas as pd
import io
import json
import os
from datetime import datetime

router = APIRouter(prefix="/ingest", tags=["ingestion"])

os.makedirs("data/uploads", exist_ok=True)

class ManualReview(BaseModel):
    review_text: str
    rating: int = 3

@router.post("/csv")
async def upload_csv(file: UploadFile = File(...)):
    if not file.filename.endswith(('.csv', '.json')):
        raise HTTPException(400, "Only CSV/JSON files supported")
    content = await file.read()
    if file.filename.endswith('.csv'):
        df = pd.read_csv(io.StringIO(content.decode('utf-8')))
    else:
        data = json.loads(content.decode('utf-8'))
        df = pd.DataFrame(data)
    
    if 'text' in df.columns and 'review_text' not in df.columns:
        df = df.rename(columns={'text': 'review_text'})
    if 'id' in df.columns and 'review_id' not in df.columns:
        df = df.rename(columns={'id': 'review_id'})
        
    if 'review_text' not in df.columns:
        raise HTTPException(400, "CSV/JSON must contain 'review_text' or 'text' column")
    session_id = datetime.now().strftime("%Y%m%d_%H%M%S")
    df.to_csv(f"data/uploads/{session_id}.csv", index=False)
    return {"session_id": session_id, "message": "Upload successful"}

@router.post("/paste")
async def paste_reviews(reviews: list[ManualReview]):
    df = pd.DataFrame([r.dict() for r in reviews])
    session_id = datetime.now().strftime("%Y%m%d_%H%M%S")
    df.to_csv(f"data/uploads/{session_id}.csv", index=False)
    return {"session_id": session_id, "count": len(reviews)}