from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base

class Rol(Base):
    __tablename__ = "roles"

    id_rol = Column(Integer, primary_key=True, index=True)
    nombre_rol = Column(String(50), unique=True, index=True)
    descripcion_rol = Column(Text)

    usuarios = relationship("Usuario", back_populates="rol")

class Usuario(Base):
    __tablename__ = "usuarios"

    id_usuario = Column(Integer, primary_key=True, index=True)
    nombre_usuario = Column(String(50), unique=True, index=True)
    contrasena_usu = Column(String(255))
    id_rol = Column(Integer, ForeignKey("roles.id_rol"))
    fecha_registro = Column(DateTime(timezone=True), server_default=func.now())
    ultimo_ingreso = Column(DateTime(timezone=True), nullable=True)

    rol = relationship("Rol", back_populates="usuarios")
    persona = relationship("Persona", back_populates="usuario", uselist=False)

class Persona(Base):
    __tablename__ = "personas"

    id_persona = Column(Integer, primary_key=True, index=True)
    id_usuario = Column(Integer, ForeignKey("usuarios.id_usuario"))
    ci = Column(String(20), unique=True, index=True)
    nombre = Column(String(100))
    paterno = Column(String(100))
    materno = Column(String(100), nullable=True)
    telefono = Column(String(20), nullable=True)
    correo = Column(String(100), nullable=True, index=True)
    ciudad = Column(String(100), nullable=True)
    zona = Column(String(100), nullable=True)
    calle = Column(String(100), nullable=True)
    numero_exterior = Column(String(20), nullable=True)
    fecha_registro = Column(DateTime(timezone=True), server_default=func.now())

    usuario = relationship("Usuario", back_populates="persona")
