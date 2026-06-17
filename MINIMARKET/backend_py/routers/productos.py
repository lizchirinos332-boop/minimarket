import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from core.database import get_db
from models.productos import Producto, Categoria
from core.dependencies import get_current_user
from models.usuarios import Usuario

router = APIRouter(prefix="/productos", tags=["productos"])

@router.get("/")
def listar_productos(db: Session = Depends(get_db)):
    productos = db.query(Producto).all()
    # Para ser 100% compatibles con la respuesta PHP, devolvemos formato JSON personalizado o modelamos:
    res = []
    for p in productos:
        cat = db.query(Categoria).filter(Categoria.id_categoria == p.id_categoria).first()
        res.append({
            "id_producto": p.id_producto,
            "nombre_prod": p.nombre_prod,
            "unidad_medida": p.unidad_medida,
            "imagen_prod": p.imagen_prod,
            "Stock_total_prod": p.Stock_total_prod,
            "id_categoria": p.id_categoria,
            "nombre_cat": cat.nombre_cat if cat else None
        })
    return res

@router.get("/{id_producto}")
def obtener_producto(id_producto: int, db: Session = Depends(get_db)):
    p = db.query(Producto).filter(Producto.id_producto == id_producto).first()
    if not p:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    cat = db.query(Categoria).filter(Categoria.id_categoria == p.id_categoria).first()
    return {
        "id_producto": p.id_producto,
        "nombre_prod": p.nombre_prod,
        "unidad_medida": p.unidad_medida,
        "imagen_prod": p.imagen_prod,
        "Stock_total_prod": p.Stock_total_prod,
        "id_categoria": p.id_categoria,
        "nombre_cat": cat.nombre_cat if cat else None
    }

@router.post("/")
def crear_producto(
    nombre_prod: str = Form(...),
    id_categoria: int = Form(...),
    unidad_medida: str = Form(...),
    imagen: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user)
):
    imagen_nombre = None
    if imagen and imagen.filename:
        imagen_nombre = f"{imagen.filename}"
        file_location = f"uploads/{imagen_nombre}"
        with open(file_location, "wb+") as file_object:
            shutil.copyfileobj(imagen.file, file_object)
    
    nuevo = Producto(
        nombre_prod=nombre_prod,
        id_categoria=id_categoria,
        unidad_medida=unidad_medida,
        imagen_prod=imagen_nombre,
        Stock_total_prod=0
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return {"message": "Producto creado", "id": nuevo.id_producto}
