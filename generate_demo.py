import pandas as pd
import random
from datetime import datetime, timedelta

def generate_demo_data():
    products = ["Phone", "Laptop", "Headphones"]
    reviews = []
    
    start_date = datetime(2024, 1, 1)
    
    generic_pos = [
        "Good quality, highly recommend.", 
        "Amazing delivery speed.", 
        "Great price for this product.", 
        "Battery life is fantastic."
    ]
    generic_neg = [
        "Poor quality, broke instantly.", 
        "Delivery was delayed.", 
        "Too expensive for the price.",
        "Battery drains too fast."
    ]
    generic_neu = [
        "It is okay.", 
        "Average product.", 
        "Nothing special."
    ]

    # Generate 250 random reviews
    for _ in range(250):
        prod = random.choice(products)
        sent_cat = random.choices(["pos", "neg", "neu"], weights=[0.6, 0.2, 0.2])[0]
        
        if sent_cat == "pos":
            text = random.choice(generic_pos)
            rating = random.randint(4, 5)
        elif sent_cat == "neg":
            text = random.choice(generic_neg)
            rating = random.randint(1, 2)
        else:
            text = random.choice(generic_neu)
            rating = 3
            
        r_date = start_date + timedelta(days=random.randint(0, 50))
        reviews.append([prod, text, rating, r_date.strftime("%Y-%m-%d")])
        
    # ARTIFICIAL TREND (Packaging is bad for Phone at the very end of the date range)
    trend_date = start_date + timedelta(days=60)
    for _ in range(30):
        reviews.append(["Phone", "Packaging is bad and the box was completely damaged.", 1, trend_date.strftime("%Y-%m-%d")])
        trend_date += timedelta(hours=6) # ensure they are sequentially at the very end
        
    df = pd.DataFrame(reviews, columns=["product_name", "review_text", "rating", "date"])
    df = df.sort_values(by="date")
    df.to_csv("demo_reviews.csv", index=False)
    
    print("✅ Successfully generated 'demo_reviews.csv' with 280 reviews.")
    print("Contains products: Phone, Laptop, Headphones.")
    print("Included artificial 'Packaging is bad' trend at the end of the timeline.")

if __name__ == "__main__":
    generate_demo_data()
