from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Date
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base

class Categoria(Base):
    __tablename__ = "categorias"

    id_categoria = Column(Integer, primary_key=True, index=True)
    nombre_cat = Column(String(100), unique=True, index=True)
    descripcion_cat = Column(Text, nullable=True)
    estado_cat = Column(String(20), default='on')
    fecha_registro_cat = Column(DateTime(timezone=True), server_default=func.now())

    productos = relationship("Producto", back_populates="categoria")

class Producto(Base):
    __tablename__ = "productos"

    id_producto = Column(Integer, primary_key=True, index=True)
    nombre_prod = Column(String(150), index=True)
    id_categoria = Column(Integer, ForeignKey("categorias.id_categoria"))
    unidad_medida = Column(String(50))
    imagen_prod = Column(String(255), nullable=True)
    Stock_total_prod = Column(Integer, default=0)
    fecha_ultima_modificacion_prod = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    categoria = relationship("Categoria", back_populates="productos")
    lotes = relationship("Lote", back_populates="producto")

class Lote(Base):
    __tablename__ = "lote_productos"

    id_lote = Column(Integer, primary_key=True, index=True)
    id_producto = Column(Integer, ForeignKey("productos.id_producto"))
    presentacion = Column(String(100))
    cantidad_por_presentacion = Column(Integer)
    num_presentaciones = Column(Integer)
    stock_total_lote = Column(Integer)
    precio_unitario = Column(Float)
    fecha_ingreso_lote = Column(DateTime(timezone=True), server_default=func.now())

    producto = relationship("Producto", back_populates="lotes")
    fecha_vencimiento_rel = relationship("FechaVencimientoLote", back_populates="lote", uselist=False)

class FechaVencimientoLote(Base):
    __tablename__ = "fecha_vencimiento_lote"

    id_lote = Column(Integer, ForeignKey("lote_productos.id_lote"), primary_key=True)
    fecha_vencimiento = Column(Date)

    lote = relationship("Lote", back_populates="fecha_vencimiento_rel")
