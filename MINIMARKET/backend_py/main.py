from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from routers import auth, productos, reservas

app = FastAPI(title="Minimarket API", description="API para el sistema de Minimarket", version="1.0.0")

# CORS config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Servir imágenes estáticas (para simular el directorio uploads original localmente)
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
def read_root():
    return {"message": "Bienvenido a Minimarket API (FastAPI)"}

app.include_router(auth.router)
app.include_router(productos.router)
app.include_router(reservas.router)

