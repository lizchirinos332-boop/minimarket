from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from core.database import get_db
from core.dependencies import get_current_user
from models.usuarios import Usuario
from models.ventas import Reserva, ReservaProducto

router = APIRouter(prefix="/reservas", tags=["reservas"])

@router.get("/")
def listar_reservas(db: Session = Depends(get_db), current_user: Usuario = Depends(get_current_user)):
    reservas = db.query(Reserva).all()
    # TODO: Formatear respuesta igual a la versión PHP
    return reservas

@router.post("/")
def crear_reserva(data: dict, db: Session = Depends(get_db), current_user: Usuario = Depends(get_current_user)):
    # TODO: Lógica para carrito -> Reserva
    return {"message": "Reserva creada temporalmente"}
