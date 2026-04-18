import sys

class SentimentTransformer:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(SentimentTransformer, cls).__new__(cls)
            cls._instance.model_name = "distilbert-base-uncased-finetuned-sst-2-english"
            cls._instance.pipeline = None
        return cls._instance

    def load_model(self):
        if self.pipeline is None:
            try:
                from transformers import pipeline
                # Load the pipeline for sentiment-analysis. 
                # Run on CPU by default (-1). 
                self.pipeline = pipeline("sentiment-analysis", model=self.model_name, device=-1)
            except ImportError:
                print("Transformers library not found. Falling back to rule-based.", file=sys.stderr)
                raise
            except Exception as e:
                print(f"Error loading transformer: {e}", file=sys.stderr)
                raise

    def analyze_sentiment(self, text: str):
        """
        Takes a string fragment and returns a dict with label and score.
        E.g. {"label": "POSITIVE", "score": 0.99}
        """
        self.load_model()
        if not text.strip():
            return {"label": "NEUTRAL", "score": 0.5}
        
        # distilbert-base-uncased-finetuned-sst-2-english expects max 512 tokens
        # we will clip to roughly 500 words to be safe
        clipped_text = " ".join(text.split()[:400])
        result = self.pipeline(clipped_text)[0] 
        return {
            "label": result["label"],
            "score": round(result["score"], 4)
        }
