import re

class SarcasmDetector:
    def __init__(self):
        self.sarcasm_patterns = [
            r"oh great",
            r"wonderful",
            r"just what i needed",
            r"amazing.*not",
            r"so happy.*but",
            r"love.*damaged",
            r"perfect.*broken",
            r"great.*but",
            r"if you like garbage"
        ]
    
    def detect(self, text: str):
        text_lower = text.lower()
        is_sarcastic = False
        for pattern in self.sarcasm_patterns:
            if re.search(pattern, text_lower):
                is_sarcastic = True
                break
        
        # Only flag as ambiguous if very short AND no clear sentiment words
        words = text.split()
        hinglish_words = ["mast", "zabardast", "badhiya", "achha", "shandaar", "badiya", "superb", "kharab", "bekaar", "bakwas", "wahiyaat", "ghatiya", "tootta", "tuta"]
        has_sentiment_words = any(w in text_lower for w in ["good", "bad", "great", "poor", "love", "hate", "excellent", "terrible", "amazing", "awful"] + hinglish_words)
        is_ambiguous = len(words) <= 5 and not has_sentiment_words
        
        # Only require human review if actually sarcastic OR ambiguous (but not for normal clear reviews)
        requires_human = is_sarcastic or is_ambiguous
        
        confidence = 0.9 if is_sarcastic else (0.6 if is_ambiguous else 0.95)
        return {
            "is_sarcastic": is_sarcastic,
            "is_ambiguous": is_ambiguous,
            "confidence": confidence,
            "requires_human_review": requires_human
        }