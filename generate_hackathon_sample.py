import pandas as pd
import json
import random
from datetime import datetime, timedelta

# Categories and their specific aspects
CATEGORIES = {
    "Electronics": ["battery", "sound", "performance", "camera"],
    "Clothing": ["fit", "fabric", "comfort", "durability"],
    "Kitchen": ["durability", "value", "packaging", "performance"]
}

# General aspects
GENERAL_ASPECTS = ["packaging", "delivery", "value", "customer support"]

# Sentiment templates
TEMPLATES = {
    "positive": [
        "The {aspect} is absolutely amazing!",
        "Very happy with the {aspect}. Great value.",
        "I love the {aspect}, it works perfectly.",
        "Good {aspect}, highly recommended.",
        "Superb {aspect}! Very satisfied."
    ],
    "negative": [
        "The {aspect} is terrible.",
        "Very disappointed with the {aspect}.",
        "Worst {aspect} ever. Do not buy.",
        "The {aspect} broke immediately.",
        "Bad {aspect}, waste of money."
    ],
    "neutral": [
        "The {aspect} is okay.",
        "Average {aspect}, nothing special.",
        "The {aspect} is exactly as expected."
    ],
    "sarcastic": [
        "Oh great, another broken {aspect}. Just what I needed.",
        "The {aspect} is so amazing... not.",
        "Perfect {aspect}... if you like garbage."
    ],
    "hinglish": [
        "The {aspect} is bahut hi badhiya!",
        "Bekaar {aspect} hai, don't buy.",
        "Delivery was fast but {aspect} is ghatiya."
    ]
}

data = []

# Generate 500 random reviews
start_date = datetime(2024, 1, 1)

for i in range(500):
    category = random.choice(list(CATEGORIES.keys()))
    aspect = random.choice(CATEGORIES[category] + GENERAL_ASPECTS)
    sentiment = random.choices(
        ["positive", "negative", "neutral", "sarcastic", "hinglish"],
        weights=[0.5, 0.2, 0.15, 0.05, 0.1],
        k=1
    )[0]
    
    text = random.choice(TEMPLATES[sentiment]).format(aspect=aspect)
    
    # Add random noise/spam
    if random.random() < 0.02:
        text += " click here for free shipping!"
    
    timestamp = start_date + timedelta(days=random.randint(0, 30), hours=random.randint(0, 23))
    
    data.append({
        "review_id": f"r_{i}",
        "category": category,
        "review_text": text,
        "timestamp": timestamp.isoformat() + "Z"
    })

# 1. Deliberate Emerging Trend (Packaging Complaints in Electronics over the last 3 days)
trend_start_date = datetime(2024, 1, 28)
for i in range(60):
    text = f"The packaging was completely crushed. My electronics arrived damaged due to the poor packaging. Disappointed customer {i}."
    timestamp = trend_start_date + timedelta(hours=i)
    data.append({
        "review_id": f"trend_pkg_{i}",
        "category": "Electronics",
        "review_text": text,
        "timestamp": timestamp.isoformat() + "Z"
    })

df = pd.DataFrame(data)
# Sort by timestamp
df.sort_values(by="timestamp", inplace=True)
df.to_csv("hackathon_test_dataset.csv", index=False)
with open("hackathon_test_dataset.json", "w") as f:
    json.dump(data, f, indent=4)

print(f"✅ Generated {len(data)} reviews.")
print("✅ Categories included:", list(CATEGORIES.keys()))
print("✅ Seeded emerging trend: Packaging complaints in Electronics.")
print("✅ Saved to: hackathon_test_dataset.csv & hackathon_test_dataset.json")
