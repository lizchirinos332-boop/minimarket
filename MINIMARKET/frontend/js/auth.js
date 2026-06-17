// ============================================================
// auth.js — Login, Logout, Registro de cliente, Perfil
//
// Páginas que lo usan:
//   views/login.html       → login()
//   views/registro.html    → registro()
//   views/index.html       → togglePassword()
//   Todas las páginas      → verificarSesion(), logout()
// ============================================================

// ----------------------------------------------------------
// LOGIN
// Llamado desde el formulario del modal de login (login.html / index.html)
// ----------------------------------------------------------
async function login(event) {
    event.preventDefault();
    const btn = event.submitter || document.querySelector('#form-login [type="submit"]');
 
    const usuario    = document.getElementById('input-usuario').value.trim();
    const contrasena = document.getElementById('input-contrasena').value;
 
    if (!usuario || !contrasena) {
        mostrarAlerta('Usuario y contraseña son obligatorios.', 'warning');
        return;
    }
 
    btnLoading(btn, 'Ingresando...');
 
    try {
        const res = await api.post('/auth/login', { usuario, contrasena });
 
        // Guardar token y datos de sesión en sessionStorage
        sessionStorage.setItem('api_token',      res.data.token);
        sessionStorage.setItem('id_usuario',     res.data.id_usuario);
        sessionStorage.setItem('usuario',        res.data.usuario);
        sessionStorage.setItem('rol',            res.data.rol.toLowerCase());
        sessionStorage.setItem('nombre_completo',res.data.nombre_completo);
 
        // Redirigir según rol
        const rol = res.data.rol.toLowerCase();
        if (rol === 'administrador' || rol === 'empleado') {
            window.location.href = '../views/admin/dashboard.html';
        } else {
            window.location.href = '../views/index.html';
        }
 
    } catch (err) {
        btnReset(btn);
        mostrarAlerta(err.message, 'danger');
    }
}
 
// ----------------------------------------------------------
// LOGOUT
// Llamado desde el botón "Cerrar sesión" en el menú
// ----------------------------------------------------------
async function logout() {
    try {
        await api.post('/auth/logout');
    } catch (_) { /* ignorar errores de red al cerrar sesión */ }
 
    sessionStorage.clear();
    window.location.href = '/SistemaReservasMinimarket/frontend/views/';
}
 
// ----------------------------------------------------------
// VERIFICAR SESIÓN
// Llamar al inicio de páginas protegidas.
// Devuelve los datos del usuario o redirige al login.
// ----------------------------------------------------------
async function verificarSesion(rolesPermitidos = []) {
    const token = sessionStorage.getItem('api_token');
    if (!token) {
        window.location.href = '/SistemaReservasMinimarket/frontend/views/login.html';
        return null;
    }
 
    try {
        const res = await api.get('/auth/verify');
        const rol = res.data.rol.toLowerCase();
 
        // Si se especifican roles permitidos, verificar acceso
        if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(rol)) {
            mostrarAlerta('No tienes permisos para esta sección.', 'danger');
            setTimeout(() => window.location.href = '../views/index.html', 1500);
            return null;
        }
 
        return res.data;
    } catch (_) {
        sessionStorage.clear();
        window.location.href = '/SistemaReservasMinimarket/frontend/views/login.html';
        return null;
    }
}
 
// ----------------------------------------------------------
// REGISTRO DE CLIENTE
// Llamado desde views/registro.html
// ----------------------------------------------------------
async function registro(event) {
    event.preventDefault();

    const btn = event.submitter;

   const data = {
    usuario:          document.getElementById('reg-usuario').value.trim(),
    password:         document.getElementById('reg-password').value,
    confirm_password: document.getElementById('reg-confirm-password').value,
    ci:               document.getElementById('reg-ci').value.trim(),
    email:            document.getElementById('reg-email').value.trim(),
    nombre:           document.getElementById('reg-nombre').value.trim(),
    paterno:          document.getElementById('reg-paterno').value.trim(),
    materno:          document.getElementById('reg-materno')?.value.trim() || '',
    telefono:         document.getElementById('reg-telefono')?.value.trim() || '',
    ciudad:           document.getElementById('reg-ciudad')?.value.trim() || '',
    zona:             document.getElementById('reg-zona')?.value.trim() || '',
    calle:            document.getElementById('reg-calle')?.value.trim() || '',
    numero_exterior:  document.getElementById('reg-numero')?.value.trim() || '',
};

    if (data.password !== data.confirm_password) {
        mostrarAlerta('Las contraseñas no coinciden.', 'warning');
        return;
    }

    btnLoading(btn, 'Registrando...');

    try {

        console.log(data);

        const res = await api.post('/auth/registrar_cliente', data);

        console.log(res);

        mostrarAlerta(
            '✅ Registro exitoso. Redirigiendo al login...',
            'success'
        );

        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);

    } catch (err) {

        console.error(err);

        manejarError(err, btn);
    }
}
 
// ----------------------------------------------------------
// MOSTRAR/OCULTAR CONTRASEÑA
// Migrado de index.php y detalle_producto.php
// Uso HTML: <button onclick="togglePassword('input-id', this)">
// ----------------------------------------------------------
function togglePassword(fieldId, btn) {
    const input = document.getElementById(fieldId);
    const icon  = btn.querySelector('i');
    if (!input) return;
 
    if (input.type === 'password') {
        input.type = 'text';
        icon?.classList.replace('bi-eye', 'bi-eye-slash');
    } else {
        input.type = 'password';
        icon?.classList.replace('bi-eye-slash', 'bi-eye');
    }
}


 
// ----------------------------------------------------------
// ACTUALIZAR PERFIL
// Llamado desde el modal de perfil (cliente y admin)
// ----------------------------------------------------------
async function guardarPerfil(event) {
    event.preventDefault();
    const btn = event.submitter;
 
    const data = {
        nombre:   document.getElementById('perfil-nombre').value.trim(),
        paterno:  document.getElementById('perfil-paterno').value.trim(),
        materno:  document.getElementById('perfil-materno')?.value.trim() || '',
        telefono: document.getElementById('perfil-telefono')?.value.trim() || '',
        correo:   document.getElementById('perfil-correo')?.value.trim() || '',
        ciudad:   document.getElementById('perfil-ciudad')?.value.trim() || '',
        zona:     document.getElementById('perfil-zona')?.value.trim() || '',
        calle:    document.getElementById('perfil-calle')?.value.trim() || '',
    };
 
    btnLoading(btn, 'Guardando...');
 
    try {
        await api.put('/perfil', data);
        mostrarAlerta('Datos personales actualizados.', 'success');
        btnReset(btn);
    } catch (err) {
        manejarError(err, btn);
    }
}
 
// ----------------------------------------------------------
// CAMBIAR CONTRASEÑA
// Migrado de actualizar_perfil.php + validarPass() de menu.php
// ----------------------------------------------------------
async function cambiarPassword(event) {
    event.preventDefault();
    const btn = event.submitter;
 
    const passActual  = document.getElementById('pass-actual').value;
    const passNueva   = document.getElementById('pass-nueva').value;
    const passRepetir = document.getElementById('pass-repetir').value;
 
    if (!passActual) {
        mostrarAlerta('Debes ingresar tu contraseña actual.', 'warning');
        return;
    }
    if (passNueva !== passRepetir) {
        mostrarAlerta('Las contraseñas nuevas no coinciden.', 'warning');
        return;
    }
    if (passNueva.length < 6) {
        mostrarAlerta('La contraseña nueva debe tener al menos 6 caracteres.', 'warning');
        return;
    }
 
    btnLoading(btn, 'Cambiando...');
 
    try {
        await api.put('/perfil/password', { pass_actual: passActual, pass_nueva: passNueva, pass_repetir: passRepetir });
        mostrarAlerta('Contraseña actualizada correctamente.', 'success');
        btnReset(btn);
        event.target.reset();
    } catch (err) {
        manejarError(err, btn);
    }
}
 
// ----------------------------------------------------------
// CARGAR DATOS DE PERFIL en el modal
// ----------------------------------------------------------
async function cargarPerfil() {
    try {
        const res = await api.get('/perfil');
        const p   = res.data;
        document.getElementById('perfil-nombre')  && (document.getElementById('perfil-nombre').value   = p.nombre   || '');
        document.getElementById('perfil-paterno') && (document.getElementById('perfil-paterno').value  = p.paterno  || '');
        document.getElementById('perfil-materno') && (document.getElementById('perfil-materno').value  = p.materno  || '');
        document.getElementById('perfil-telefono')&& (document.getElementById('perfil-telefono').value = p.telefono || '');
        document.getElementById('perfil-correo')  && (document.getElementById('perfil-correo').value   = p.correo   || '');
        document.getElementById('perfil-ciudad')  && (document.getElementById('perfil-ciudad').value   = p.ciudad   || '');
        document.getElementById('perfil-zona')    && (document.getElementById('perfil-zona').value     = p.zona     || '');
        document.getElementById('perfil-calle')   && (document.getElementById('perfil-calle').value    = p.calle    || '');
    } catch (err) {
        mostrarAlerta('No se pudo cargar el perfil.', 'danger');
    }
}