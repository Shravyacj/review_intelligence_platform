from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app import models, database
from pydantic import BaseModel
from typing import List, Optional
from app.routers.auth import get_current_user

router = APIRouter(prefix="/products", tags=["products"])

class ProductCreate(BaseModel):
    title: str
    description: str
    price: float
    image_url: str

class SellerOut(BaseModel):
    id: int
    username: str
    
    class Config:
        from_attributes = True

class ProductOut(BaseModel):
    id: int
    title: str
    description: str
    price: float
    image_url: str
    seller_id: int
    seller: Optional[SellerOut] = None
    
    class Config:
        from_attributes = True

@router.get("/", response_model=List[ProductOut])
def get_products(db: Session = Depends(database.get_db)):
    products = db.query(models.Product).options(joinedload(models.Product.seller)).all()
    return products

@router.get("/seller/{seller_id}", response_model=List[ProductOut])
def get_seller_products(seller_id: int, db: Session = Depends(database.get_db)):
    products = db.query(models.Product).options(joinedload(models.Product.seller)).filter(models.Product.seller_id == seller_id).all()
    return products

@router.post("/", response_model=ProductOut)
def create_product(product: ProductCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can add products")
    
    db_product = models.Product(**product.dict(), seller_id=current_user.id)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(database.get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product
