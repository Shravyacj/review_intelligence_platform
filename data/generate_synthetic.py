import pandas as pd
import random
from datetime import datetime, timedelta
import os

os.makedirs("data", exist_ok=True)

PRODUCTS = [
    {"name": "BoomBuds X1", "category": "Electronics", "features": ["sound", "battery", "comfort", "packaging"]},
    {"name": "ComfyFit T-Shirt", "category": "Apparel", "features": ["fabric", "fit", "durability", "packaging"]},
    {"name": "FreshBites Bar", "category": "Grocery", "features": ["taste", "nutrition", "packaging", "freshness"]}
]

POSITIVE_PHRASES = {
    "sound": ["great sound", "awesome audio", "crisp and clear"],
    "battery": ["long battery life", "lasts all day", "charges fast"],
    "comfort": ["very comfortable", "fits perfectly", "soft material"],
    "packaging": ["nice packaging", "well packed", "secure box"],
    "fabric": ["soft fabric", "high quality cloth"],
    "fit": ["perfect fit", "true to size"],
    "durability": ["very durable", "still like new"],
    "taste": ["delicious", "great flavor"],
    "nutrition": ["healthy", "good ingredients"],
    "freshness": ["fresh", "good expiry"]
}

NEGATIVE_PHRASES = {
    "sound": ["terrible sound", "muffled audio", "keeps cutting"],
    "battery": ["battery dies fast", "poor battery", "won't charge"],
    "comfort": ["uncomfortable", "hurts to wear", "too tight"],
    "packaging": ["damaged packaging", "box crushed", "poor packing"],
    "fabric": ["cheap fabric", "tears easily"],
    "fit": ["wrong size", "too small", "weird fit"],
    "durability": ["broke quickly", "poor quality"],
    "taste": ["bad taste", "disgusting"],
    "nutrition": ["unhealthy", "too much sugar"],
    "freshness": ["stale", "expired"]
}

def add_noise(text):
    noise_ops = [
        lambda t: t.replace("good", "gud"),
        lambda t: t + " 😊",
        lambda t: "bhaut " + t.lower(),
        lambda t: t.upper(),
        lambda t: t + "..."
    ]
    if random.random() < 0.3:
        text = random.choice(noise_ops)(text)
    return text

def generate_review(product, sentiment, features, timestamp, is_sarcastic=False):
    selected = random.sample(features, k=random.randint(1, 2))
    parts = []
    for f in selected:
        if sentiment == "positive":
            phrase = random.choice(POSITIVE_PHRASES.get(f, ["good " + f]))
        elif sentiment == "negative":
            phrase = random.choice(NEGATIVE_PHRASES.get(f, ["bad " + f]))
        else:
            phrase = "okay " + f
        parts.append(phrase)
    
    if is_sarcastic:
        review = "Oh great, " + parts[0].lower() + ". " + ("And " + parts[1].lower() if len(parts)>1 else "")
    else:
        review = ". ".join(parts).capitalize()
    
    return add_noise(review)

def generate_dataset(total=280):
    reviews = []
    for i in range(total):
        product = random.choice(PRODUCTS)
        sentiment = random.choices(["positive", "negative", "neutral"], weights=[0.7,0.2,0.1])[0]
        
        # Seeded packaging complaint for BoomBuds X1
        is_last_50 = i >= (total - 50)
        is_headphones = product["name"] == "BoomBuds X1"
        force_packaging_neg = False
        
        if is_headphones:
            if is_last_50:
                force_packaging_neg = random.random() < 0.38   # 38% in last 50
            else:
                force_packaging_neg = random.random() < 0.08   # 8% earlier
        
        if force_packaging_neg:
            sentiment = "negative"
            if "packaging" not in product["features"]:
                product["features"].append("packaging")
        
        is_sarcastic = random.random() < 0.05
        text = generate_review(product["name"], sentiment, product["features"], i, is_sarcastic)
        
        if force_packaging_neg and "packaging" not in text.lower():
            text += " Also packaging was damaged."
        
        reviews.append({
            "review_id": f"rev_{i:04d}",
            "product_name": product["name"],
            "category": product["category"],
            "review_text": text,
            "rating": 5 if sentiment=="positive" else (1 if sentiment=="negative" else 3),
            "timestamp": (datetime.now() - timedelta(days=random.randint(0,100))).isoformat(),
            "is_sarcastic_seeded": is_sarcastic
        })
    
    df = pd.DataFrame(reviews)
    df.to_csv("data/reviews.csv", index=False)
    print(f"✅ Generated {len(df)} reviews")
    # Verify seeded trend
    headphones = df[df["product_name"]=="BoomBuds X1"]
    early = headphones.iloc[:-50] if len(headphones) > 50 else headphones
    late = headphones.iloc[-50:] if len(headphones) > 50 else headphones
    if len(early) > 0 and len(late) > 0:
        early_pkg = early["review_text"].str.contains("packaging", case=False).sum()
        late_pkg = late["review_text"].str.contains("packaging", case=False).sum()
        print(f"Packaging mentions: early {early_pkg}/{len(early)} ({early_pkg/len(early)*100:.1f}%), late {late_pkg}/{len(late)} ({late_pkg/len(late)*100:.1f}%)")
    return df

if __name__ == "__main__":
    generate_dataset()