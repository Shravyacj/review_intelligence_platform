from app.hybrid import HybridNLPAnalyzer

analyzer = HybridNLPAnalyzer()
text = "The battery is amazing but the packaging was horrible and torn. Oh great, another fantastic purchase."

res = analyzer.analyze_review(text)
import json
print(json.dumps(res, indent=2))
