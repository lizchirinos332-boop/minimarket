from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base

class Reserva(Base):
    __tablename__ = "reservas"

    id_reserva = Column(Integer, primary_key=True, index=True)
    id_persona = Column(Integer, ForeignKey("personas.id_persona"))
    estado = Column(String(50), default='Activa') # Activa, Atendida, Cancelada, Vencida
    costo_total_reserva = Column(Float, default=0.0)
    fecha_reserva = Column(DateTime(timezone=True), server_default=func.now())
    fecha_tentativa = Column(DateTime(timezone=True), nullable=True)
    detalles = Column(Text, nullable=True)

    persona = relationship("Persona")
    items = relationship("ReservaProducto", back_populates="reserva", cascade="all, delete-orphan")
    venta = relationship("Venta", back_populates="reserva", uselist=False)

class ReservaProducto(Base):
    __tablename__ = "reserva_productos"

    id_reserva_prod = Column(Integer, primary_key=True, index=True)
    id_reserva = Column(Integer, ForeignKey("reservas.id_reserva"))
    id_lote = Column(Integer, ForeignKey("lote_productos.id_lote"))
    cantidad_reservada = Column(Integer)
    precio_unitario = Column(Float)

    reserva = relationship("Reserva", back_populates="items")
    lote = relationship("Lote")

class Venta(Base):
    __tablename__ = "ventas"

    id_venta = Column(Integer, primary_key=True, index=True)
    id_persona = Column(Integer, ForeignKey("personas.id_persona"))
    id_reserva = Column(Integer, ForeignKey("reservas.id_reserva"), nullable=True)
    monto_total = Column(Float)
    fecha_venta = Column(DateTime(timezone=True), server_default=func.now())

    persona = relationship("Persona")
    reserva = relationship("Reserva", back_populates="venta")
    items = relationship("VentaProducto", back_populates="venta", cascade="all, delete-orphan")

class VentaProducto(Base):
    __tablename__ = "venta_productos"

    id_venta_prod = Column(Integer, primary_key=True, index=True)
    id_venta = Column(Integer, ForeignKey("ventas.id_venta"))
    id_lote = Column(Integer, ForeignKey("lote_productos.id_lote"))
    cantidad_vendida = Column(Integer)
    precio_unitario = Column(Float)
    descuento_por_prod = Column(Float, default=0.0)

    venta = relationship("Venta", back_populates="items")
    lote = relationship("Lote")
