from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from collections import defaultdict
import json

analyzer = SentimentIntensityAnalyzer()

TARGET_FEATURES = ["quality", "price", "packaging", "delivery", "battery"]

def analyze_review_text(text: str):
    text_lower = text.lower()
    
    # Overall Sentiment
    compound = analyzer.polarity_scores(text)['compound']
    if compound >= 0.05:
        overall = "Positive"
    elif compound <= -0.05:
        overall = "Negative"
    else:
        overall = "Neutral"

    # Feature Level Sentiment
    extracted = {}
    for feature in TARGET_FEATURES:
        if feature in text_lower:
            # We assign the overall sentiment of the text to this feature as a simple approximation
            extracted[feature] = overall

    return overall, json.dumps(extracted)

def compute_trends(sorted_reviews):
    if len(sorted_reviews) < 100:
        return "Not enough data for multi-stage trend detection."
        
    # Split into first 50 vs last 50
    first_50 = sorted_reviews[:50]
    last_50 = sorted_reviews[-50:]
    
    def count_complaints(revs, target):
        count = 0
        for r in revs:
            if r.sentiment == "Negative":
                try:
                    features = json.loads(r.extracted_features)
                    if target in features:
                        count += 1
                except:
                    pass
        return count

    insights = []
    
    for feat in TARGET_FEATURES:
        past = count_complaints(first_50, feat)
        recent = count_complaints(last_50, feat)
        
        # Calculate percentages based on 50 denominator
        past_pct = (past / 50) * 100
        recent_pct = (recent / 50) * 100
        
        if recent_pct > past_pct + 15: # Significant anomaly spike
            insights.append(f"{feat.capitalize()} complaints increased from {past_pct}% to {recent_pct}%!")
            
    if not insights:
        return "No severe negative anomalies detected."
    
    return " | ".join(insights)
