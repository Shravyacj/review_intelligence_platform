import re

class AspectSentimentAnalyzer:
    def __init__(self):
        # Positive and negative word lists (Combined English + Hinglish mapping)
        self.pos_words = {"good", "great", "excellent", "amazing", "love", "perfect", "nice", "happy", "impressed", "solid", "smooth", "fast", "best", "awesome", "beautiful", "secure", "delicious", "healthy", "incredible", "super", 
                          "mast", "zabardast", "badhiya", "achha", "shandaar", "badiya", "superb"}
        self.neg_words = {"bad", "poor", "terrible", "awful", "hate", "worst", "disappointing", "damaged", "broken", "useless", "waste", "slow", "drains", "cheap", "tear", "stale", "expired", "faded", "missing", "crushe", "open", 
                          "kharab", "bekaar", "bakwas", "wahiyaat", "g घटिया", "ghatiya", "tootta", "tuta"}

        self.aspect_keywords = {
            "battery": ["battery", "charge", "power", "juice", "drain", "lasts", "battery life"],
            "sound": ["sound", "audio", "speaker", "bass", "volume", "awaaz"],
            "packaging": ["packaging", "box", "package", "wrapper", "came in", "damaged", "crushed", "open", "dabba", "packing"],
            "delivery": ["delivery", "shipping", "arrived", "delivered", "took", "poch", "delay", "late"],
            "comfort": ["comfort", "fit", "wear", "cushion", "soft", "aaram", "aram"],
            "camera": ["camera", "photo", "picture", "low light", "photo quality"],
            "performance": ["performance", "smooth", "fast", "lag", "speed", "hang"],
            "durability": ["durable", "sturdy", "built", "quality", "solid", "mazboot", "tikau"],
            "fabric": ["fabric", "cloth", "material", "texture", "kapda", "kapda quality"],
            "fit": ["fit", "size", "true to size", "fitting"],
            "taste": ["taste", "flavor", "yummy", "delicious", "swad", "tasty"],
            "value": ["value", "price", "cost", "worth", "expensive", "sasta", "mehenga", "paisa vasool"],
            "customer support": ["customer service", "support", "response", "help", "customer care"]
        }

    def analyze_sentiment(self, text):
        text_lower = text.lower()
        pos_count = sum(1 for w in self.pos_words if w in text_lower)
        neg_count = sum(1 for w in self.neg_words if w in text_lower)
        if pos_count > neg_count:
            sentiment = "positive"
            confidence = min(0.6 + 0.05 * (pos_count - neg_count), 0.95)
        elif neg_count > pos_count:
            sentiment = "negative"
            confidence = min(0.6 + 0.05 * (neg_count - pos_count), 0.95)
        else:
            sentiment = "neutral"
            confidence = 0.5
        return sentiment, round(confidence, 2)

    def extract_aspects(self, text):
        text_lower = text.lower()
        aspects = []
        for aspect, keywords in self.aspect_keywords.items():
            for kw in keywords:
                if kw in text_lower:
                    aspects.append(aspect)
                    break
        return list(set(aspects))

    def analyze_review(self, text, language="english"):
        aspects = self.extract_aspects(text)
        aspect_results = []
        for aspect in aspects:
            sent, conf = self.analyze_sentiment(text)
            aspect_results.append({
                "aspect": aspect,
                "sentiment": sent,
                "confidence": conf
            })
        overall, overall_conf = self.analyze_sentiment(text)
        return {
            "overall_sentiment": overall,
            "overall_confidence": overall_conf,
            "aspects": aspect_results,
            "language": language
        }