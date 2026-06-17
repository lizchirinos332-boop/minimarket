from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date

class Token(BaseModel):
    access_token: str
    token_type: str
    usuario: dict

class TokenData(BaseModel):
    username: Optional[str] = None

class LoginRequest(BaseModel):
    usuario: str
    contrasena: str

# Producto
class ProductoBase(BaseModel):
    nombre_prod: str
    id_categoria: int
    unidad_medida: str

class ProductoCreate(ProductoBase):
    pass

class ProductoResponse(ProductoBase):
    id_producto: int
    imagen_prod: Optional[str]
    Stock_total_prod: int
    fecha_ultima_modificacion_prod: Optional[datetime]
    class Config:
        from_attributes = True

# Categoria
class CategoriaCreate(BaseModel):
    nombre: str
    descripcion: str

class CategoriaResponse(BaseModel):
    id_categoria: int
    nombre_cat: str
    descripcion_cat: Optional[str]
    estado_cat: str
    class Config:
        from_attributes = True

# Rol
class RolCreate(BaseModel):
    nombre_rol: str
    descripcion_rol: str

class RolResponse(BaseModel):
    id_rol: int
    nombre_rol: str
    descripcion_rol: Optional[str]
    class Config:
        from_attributes = True

# Lote
class LoteCreate(BaseModel):
    id_producto: int
    presentacion: str
    cantidad_por_presentacion: int
    num_presentaciones: int
    precio_unitario: float
    fecha_vencimiento: Optional[str] = None

class LoteResponse(BaseModel):
    id_lote: int
    id_producto: int
    presentacion: str
    cantidad_por_presentacion: int
    num_presentaciones: int
    stock_total_lote: int
    precio_unitario: float
    fecha_ingreso_lote: datetime
    class Config:
        from_attributes = True

# Venta
class VentaItemCreate(BaseModel):
    id_lote: int
    cantidad: int
    precio: float
    descuento: Optional[float] = 0.0

class VentaCreate(BaseModel):
    id_persona: int
    monto_total: float
    items: List[VentaItemCreate]

class ReservaAVentaCreate(BaseModel):
    id_reserva: int
    descuentos: dict # id_reserva_prod: descuento

# Cliente
class RegistroCliente(BaseModel):
    usuario: str
    password: str
    ci: str
    email: str
    nombre: str
    paterno: str
    materno: Optional[str] = None
    telefono: Optional[str] = None
    ciudad: Optional[str] = None
    zona: Optional[str] = None
    calle: Optional[str] = None
    numero_exterior: Optional[str] = None

class PerfilResponse(BaseModel):
    id_usuario: int
    nombre_usuario: str
    id_persona: int
    ci: str
    nombre: str
    paterno: str
    materno: Optional[str]
    telefono: Optional[str]
    correo: str
    ciudad: Optional[str]
    zona: Optional[str]
    calle: Optional[str]
    numero_exterior: Optional[str]
    class Config:
        from_attributes = True

class ActualizarPerfil(BaseModel):
    nombre: str
    paterno: str
    materno: Optional[str] = None
    telefono: Optional[str] = None
    correo: Optional[str] = None
    ciudad: Optional[str] = None
    zona: Optional[str] = None
    calle: Optional[str] = None

class CambiarPassword(BaseModel):
    pass_actual: str
    pass_nueva: str
    pass_repetir: str

# Usuario
class UsuarioCreate(BaseModel):
    ci: str
    nombre: str
    paterno: str
    materno: Optional[str] = None
    telefono: Optional[str] = None
    correo: Optional[str] = None
    ciudad: Optional[str] = None
    zona: Optional[str] = None
    calle: Optional[str] = None
    numero_exterior: Optional[str] = None
    id_rol: int

class UsuarioUpdate(UsuarioCreate):
    pass

class UsuarioResponse(BaseModel):
    id_usuario: int
    nombre_usuario: str
    fecha_registro: datetime
    ultimo_ingreso: Optional[datetime]
    nombre_rol: str
    id_rol: int
    id_persona: int
    ci: str
    nombre: str
    paterno: str
    materno: Optional[str]
    telefono: Optional[str]
    correo: Optional[str]
    ciudad: Optional[str]
    zona: Optional[str]
    calle: Optional[str]
    numero_exterior: Optional[str]
    class Config:
        from_attributes = True
