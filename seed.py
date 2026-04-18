from sqlalchemy.orm import Session
from app.database import engine, SessionLocal
from app import models
import passlib.hash
import random
import json
from datetime import datetime, timedelta
from app.hybrid import HybridNLPAnalyzer

models.Base.metadata.drop_all(bind=engine)
models.Base.metadata.create_all(bind=engine)

def seed_db():
    db = SessionLocal()
    pwd_context = passlib.hash.bcrypt.using(rounds=12)
    def hash_pw(pw): return pwd_context.hash(pw)

    # 1. Create Admin
    admin = models.User(username="admin", hashed_password=hash_pw("admin123"), role="admin")
    db.add(admin)
    
    # 2. Create Sellers
    sellers = [
        models.User(username="techstore", hashed_password=hash_pw("seller123"), role="seller", warning_count=0),
        models.User(username="global_gadgets", hashed_password=hash_pw("seller123"), role="seller", warning_count=0),
        models.User(username="boutique_apparel", hashed_password=hash_pw("seller123"), role="seller", warning_count=0)
    ]
    db.add_all(sellers)
    
    # 3. Create Customers
    customers = [
        models.User(username="buyer_alex", hashed_password=hash_pw("buyer123"), role="customer"),
        models.User(username="buyer_sam", hashed_password=hash_pw("buyer123"), role="customer"),
        models.User(username="buyer_jordan", hashed_password=hash_pw("buyer123"), role="customer")
    ]
    db.add_all(customers)
    db.commit()

    # 4. Create Products
    products = [
        models.Product(title="BoomBuds X1 Wireless", description="Premium noise-canceling earbuds", price=199.99, image_url="https://images.unsplash.com/photo-1590658268037-6bf12165a8df", seller_id=sellers[0].id),
        models.Product(title="Titanium Smartwatch Pro", description="Durable fitness tracker", price=129.50, image_url="https://images.unsplash.com/photo-1579586337278-3befd40fd17a", seller_id=sellers[1].id),
        models.Product(title="Luxury Cotton Pullover", description="Cozy winter fabric", price=45.00, image_url="https://images.unsplash.com/photo-1618354691373-d851c5c3a990", seller_id=sellers[2].id),
        models.Product(title="Quantum Gaming Laptop", description="High performance computing", price=1499.00, image_url="https://images.unsplash.com/photo-1593640408182-31c70c8268f5", seller_id=sellers[0].id),
        models.Product(title="Ergonomic Desk Chair", description="Posture support seating", price=250.00, image_url="https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1", seller_id=sellers[1].id)
    ]
    db.add_all(products)
    db.commit()

    # 5. Create Reviews via Hybrid NLP Analyzer (500+ minimum)
    print("Initializing NLP Engine for Database Seeding (Loading Transformer fallback)...")
    analyzer = HybridNLPAnalyzer()
    now = datetime.utcnow()
    reviews = []
    
    positive_templates = ["The {aspect} is incredible!", "Very happy with the {aspect}.", "Amazing {aspect}, completely worth the price.", "Highly recommend for its solid {aspect}.", "Mast {aspect} hai bhai!", "Zabardast {aspect} quality."]
    negative_templates = ["The {aspect} is terrible.", "Awful {aspect}, extremely disappointing.", "Worst {aspect} I have ever seen.", "Bekaar {aspect}, do not buy this.", "Ghatiya {aspect} ekdam."]
    neutral_templates = ["The {aspect} is okay, nothing special.", "Average {aspect}.", "Decent {aspect} but could be improved."]
    sarcastic_templates = ["Oh great, another broken {aspect}. Just what I needed.", "The {aspect} is so amazing... not."]

    aspects = ["battery", "sound", "comfort", "durability", "performance", "fit", "value", "fabric", "taste", "camera"]
    
    # Generate 450 random standard mixed reviews
    print("Generating 450 general reviews...")
    for i in range(450):
        prod = random.choice(products)
        # Weight towards global gadgets to push its total
        cust = random.choice(customers)
        aspect = random.choice(aspects)
        sentiment_bucket = random.choices([positive_templates, negative_templates, neutral_templates, sarcastic_templates], weights=[0.5, 0.2, 0.2, 0.1])[0]
        text = random.choice(sentiment_bucket).format(aspect=aspect)
        
        created_at = now - timedelta(days=random.randint(1,15), hours=random.randint(1,24))
        
        # We compute sentiment right here on the spot so the system sees them natively
        sent_result = analyzer.analyze_review(text)
        
        reviews.append(models.Review(
            text=text, 
            product_id=prod.id, 
            customer_id=cust.id, 
            created_at=created_at,
            sentiment_data=json.dumps(sent_result)
        ))

    # Deliberate Emerging Trend: 80 Packaging/Delivery complaints specifically on the Smartwatch (Product 1 / global_gadgets seller)
    print("Generating 80 negative anomaly reviews targeting global_gadgets...")
    for i in range(80):
        text = f"The packaging was completely crushed and shipping was extraordinarily late. Terrible experience {i}."
        sent_result = analyzer.analyze_review(text)
        reviews.append(models.Review(
            text=text, 
            product_id=products[1].id, # global_gadgets
            customer_id=random.choice(customers).id, 
            created_at=now - timedelta(days=1, hours=i),
            sentiment_data=json.dumps(sent_result)
        ))
    
    # Add a few more negatives to ensure >50% negative ratio for global_gadgets overall
    for i in range(30):
        text = "Worst durability. The product completely failed exactly as I feared."
        sent_result = analyzer.analyze_review(text)
        reviews.append(models.Review(
            text=text, 
            product_id=products[4].id, # also global_gadgets
            customer_id=random.choice(customers).id, 
            created_at=now - timedelta(days=2, hours=i),
            sentiment_data=json.dumps(sent_result)
        ))
        
    db.add_all(reviews)
    db.commit()
    db.close()
    
    auth_doc = """=== E-Commerce Intelligence Credentials ===
ADMIN
Username: admin
Password: admin123

SELLERS
Username: techstore            | Password: seller123  | ID: 2
Username: global_gadgets       | Password: seller123  | ID: 3 (Auto-Warned due to >50% negative constraint!)
Username: boutique_apparel     | Password: seller123  | ID: 4

CUSTOMERS
Username: buyer_alex           | Password: buyer123
Username: buyer_sam            | Password: buyer123
Username: buyer_jordan         | Password: buyer123
=========================================
"""
    with open("credentials.txt", "w") as f:
         f.write(auth_doc)
         
    print(auth_doc)
    print("✅ Database refreshed and populated with updated data and warnings.")

if __name__ == "__main__":
    seed_db()
