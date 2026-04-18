import re

class BotActivityDetector:
    def __init__(self):
        # Specific heuristic spam patterns typical in review bots
        self.spam_keywords = ["buy cheap", "click here", "subscribe", "http://", "https://", "www.", "earn money", "free gift", "100% genuine"]
        
    def score_review(self, text: str):
        text_lower = text.lower()
        bot_score = 0
        reasons = []

        # 1. Link / Promotions Check
        for kw in self.spam_keywords:
            if kw in text_lower:
                bot_score += 40
                reasons.append("Contains promotional links or spam keywords.")
                break

        # 2. Repetitive N-Grams Check (e.g. "good good good good good good")
        words = text_lower.split()
        if len(words) >= 4:
            if len(set(words)) <= len(words) // 3 + 1:
                bot_score += 35
                reasons.append("Extremely high repetition of words (low entropy).")
                
        # 3. Excessive Special Characters (Bot template corruption)
        special_chars = len(re.findall(r'[^a-zA-Z0-9\s.,!?\'"]', text))
        if len(text) > 0 and (special_chars / len(text)) > 0.2:
            bot_score += 30
            reasons.append("Anomalous ratio of special character spam.")
            
        # Decision boundary
        is_bot = bot_score >= 50
        
        return {
            "is_bot": is_bot,
            "bot_score": min(bot_score, 100),
            "reasons": reasons
        }
