from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from core.database import get_db
from models.usuarios import Usuario, Persona, Rol
from core.security import verify_password, create_access_token, get_password_hash
from schemas.core import LoginRequest, Token, RegistroCliente

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=Token)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.nombre_usuario == request.usuario).first()
    if not usuario or not verify_password(request.contrasena, usuario.contrasena_usu):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
        )
    
    rol = db.query(Rol).filter(Rol.id_rol == usuario.id_rol).first()
    nombre_rol = rol.nombre_rol.lower() if rol else ""

    access_token = create_access_token(data={"sub": usuario.nombre_usuario, "rol": nombre_rol})
    
    # Datos extras
    persona = db.query(Persona).filter(Persona.id_usuario == usuario.id_usuario).first()
    nombre_completo = f"{persona.nombre} {persona.paterno}" if persona else usuario.nombre_usuario

    return {
        "token": access_token,
        "id_usuario": usuario.id_usuario,
        "usuario": usuario.nombre_usuario,
        "rol": nombre_rol,
        "nombre_completo": nombre_completo
    }

@router.post("/registrar_cliente")
def registrar_cliente(request: RegistroCliente, db: Session = Depends(get_db)):
    # Verificar usuario
    if db.query(Usuario).filter(Usuario.nombre_usuario == request.usuario).first():
        raise HTTPException(status_code=400, detail="El usuario ya existe")
    
    # Verificar email
    if db.query(Persona).filter(Persona.correo == request.email).first():
        raise HTTPException(status_code=400, detail="El correo ya existe")
    
    rol_cliente = db.query(Rol).filter(Rol.nombre_rol.ilike('cliente')).first()
    if not rol_cliente:
        rol_cliente = Rol(nombre_rol="Cliente", descripcion_rol="Rol cliente autogenerado")
        db.add(rol_cliente)
        db.commit()
        db.refresh(rol_cliente)

    nuevo_usuario = Usuario(
        nombre_usuario=request.usuario,
        contrasena_usu=get_password_hash(request.password),
        id_rol=rol_cliente.id_rol
    )
    db.add(nuevo_usuario)
    db.commit()
    db.refresh(nuevo_usuario)

    nueva_persona = Persona(
        id_usuario=nuevo_usuario.id_usuario,
        ci=request.ci,
        nombre=request.nombre,
        paterno=request.paterno,
        materno=request.materno,
        telefono=request.telefono,
        correo=request.email,
        ciudad=request.ciudad,
        zona=request.zona,
        calle=request.calle,
        numero_exterior=request.numero_exterior
    )
    db.add(nueva_persona)
    db.commit()

    return {"message": "Cliente registrado correctamente"}
