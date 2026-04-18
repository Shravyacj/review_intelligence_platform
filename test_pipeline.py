import json
import pandas as pd
from app.routers.upload import upload_csv
from app.preprocessing import ReviewPreprocessor
from app.sentiment import AspectSentimentAnalyzer
from app.sarcasm import SarcasmDetector
from app.trends import TrendDetector
from app.main import convert_to_serializable

def test():
    with open(r'c:\Users\Indian\Downloads\review_txt.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    df = pd.DataFrame(data)
    
    if 'text' in df.columns and 'review_text' not in df.columns:
        df = df.rename(columns={'text': 'review_text'})
    if 'id' in df.columns and 'review_id' not in df.columns:
        df = df.rename(columns={'id': 'review_id'})
        
    print("DataFrame columns:", df.columns)
    
    preprocessor = ReviewPreprocessor()
    sentiment_analyzer = AspectSentimentAnalyzer()
    sarcasm_detector = SarcasmDetector()
    trend_detector = TrendDetector()
    
    preprocess_result = preprocessor.process(df)
    df_clean = preprocess_result["dataframe"]
    print("Clean rows:", len(df_clean))
    
    analysis_results = []
    for _, row in df_clean.head(10).iterrows():
        sarcasm = sarcasm_detector.detect(row["review_text"])
        if sarcasm["requires_human_review"]:
            analysis_results.append({
                "review_id": str(row.get("review_id", "")),
                "review_text": row["review_text"],
                "overall_sentiment": "NEEDS_HUMAN_REVIEW",
                "aspects": [],
                "is_sarcastic": bool(sarcasm["is_sarcastic"])
            })
        else:
            sentiment = sentiment_analyzer.analyze_review(row["cleaned_text"], row.get("language", "english"))
            analysis_results.append({
                "review_id": str(row.get("review_id", "")),
                "review_text": row["review_text"],
                "overall_sentiment": sentiment["overall_sentiment"],
                "aspects": sentiment["aspects"]
            })
            
    print("Analysis done on first 10. Sample result:", analysis_results[0])
    print("Pipeline runs successfully!")

if __name__ == "__main__":
    test()
