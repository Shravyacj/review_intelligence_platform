from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from app.sarcasm import SarcasmDetector
from app.bot_detection import BotActivityDetector
from app.sentiment import AspectSentimentAnalyzer
import json

class HybridNLPAnalyzer:
    def __init__(self):
        self.analyzer = SentimentIntensityAnalyzer()
        self.sarcasm_detector = SarcasmDetector()
        self.bot_detector = BotActivityDetector()
        self.hinglish_analyzer = AspectSentimentAnalyzer()
        self.target_features = ["quality", "price", "packaging", "delivery"]

    def analyze_review(self, text, custom_features=None):
        text_lower = text.lower()
        features_to_check = custom_features if custom_features else self.target_features
        
        # 0. Bot Identification
        bot_res = self.bot_detector.score_review(text)
        
        # 1. Hardware Sarcasm Pattern Matcher
        sarcasm_res = self.sarcasm_detector.detect(text)
        is_sarcastic = sarcasm_res["is_sarcastic"]
        
        # 2. Overall Sentiment (Hybrid: Vader + Domain specific Hinglish)
        compound = self.analyzer.polarity_scores(text)['compound']
        hinglish_sent, hinglish_conf = self.hinglish_analyzer.analyze_sentiment(text)
        
        if hinglish_sent != "neutral":
            overall = hinglish_sent
        elif compound >= 0.05:
            overall = "positive"
        elif compound <= -0.05:
            overall = "negative"
        else:
            overall = "neutral"
            
        if is_sarcastic:
            overall = "sarcastic"

        # 3. Extract EXACT target features by Substring Match
        aspects = []
        for feature in features_to_check:
            if feature in text_lower:
                aspects.append({
                    "aspect": feature,
                    "sentiment": "negative" if overall == "sarcastic" else overall,
                    "confidence": 0.9 if is_sarcastic else round(abs(compound) if abs(compound) > 0.5 else 0.8, 2)
                })
        if not aspects:
            aspects.append({
                "aspect": "general",
                "sentiment": "negative" if overall == "sarcastic" else overall,
                "confidence": 0.9 if is_sarcastic else round(abs(compound) if abs(compound) > 0.5 else 0.8, 2)
            })

        return {
            "overall_sentiment": overall,
            "overall_confidence": 0.9 if is_sarcastic else round(abs(compound) if abs(compound) > 0.5 else 0.8, 2),
            "aspects": aspects,
            "bot_analysis": bot_res,
            "sarcasm_analysis": sarcasm_res,
            "model_used": "vader_with_sarcasm_and_botnet"
        }
