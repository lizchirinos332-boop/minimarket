// ============================================================
// api.js — Helper base para todas las llamadas al backend
// Todos los demás archivos JS usan estas funciones.
//
// Uso:
//   const data = await api.get('/productos');
//   const res  = await api.post('/auth/login', { usuario, contrasena });
//   const res  = await api.put('/usuarios/5', { nombre: 'Juan' });
//   const res  = await api.delete('/usuarios/5');
// ============================================================
 
// ⚙️ Cambia esta URL según tu entorno

const API_BASE     = 'http://localhost:8000'; // <- URL del nuevo backend FastAPI (Python)
const UPLOADS_BASE = 'http://localhost:8000/uploads';  // <- URL de archivos estáticos (Python)

const api = {
 
    // Token guardado en sessionStorage (lo guarda auth.js al login)
    getToken() {
        return sessionStorage.getItem('api_token') || '';
    },
 
    // Headers comunes para todas las peticiones JSON
    headers() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getToken()}`
        };
    },
 
    // Manejo centralizado de respuestas
    async _handle(response) {
        let data = await response.json().catch(() => ({}));
        if (!response.ok) {
            const msg = data.detail || data.error || `Error ${response.status}`;
            throw new Error(msg);
        }
        
        // Adaptación para FastAPI
        // FastAPI devuelve los datos directamente, pero el código viejo PHP esperaba { success: true, data: [...] }
        if (data && typeof data === 'object' && !('data' in data) && !('message' in data)) {
             return { success: true, data: data };
        } else if (Array.isArray(data)) {
             return { success: true, data: data };
        }
        
        return data;
    },
 
    // GET /recurso  o  GET /recurso/id
    async get(endpoint) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'GET',
            headers: this.headers()
        });
        return this._handle(res);
    },
 
    // POST /recurso  (body JSON)
    async post(endpoint, body = {}) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: this.headers(),
            body: JSON.stringify(body)
        });
        return this._handle(res);
    },
 
    // POST con FormData (para subir imágenes)
    async postForm(endpoint, formData) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${this.getToken()}` },
            body: formData   // NO poner Content-Type; el browser lo pone solo
        });
        return this._handle(res);
    },
 
    // PUT /recurso/id  (body JSON)
    async put(endpoint, body = {}) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'PUT',
            headers: this.headers(),
            body: JSON.stringify(body)
        });
        return this._handle(res);
    },
 
    // PUT con FormData (editar producto con imagen opcional)
    async putForm(endpoint, formData) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${this.getToken()}` },
            body: formData
        });
        return this._handle(res);
    },
 
    // DELETE /recurso/id
    async delete(endpoint) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'DELETE',
            headers: this.headers()
        });
        return this._handle(res);
    }
};
 
// ============================================================
// UTILIDADES UI — compartidas por todos los archivos JS
// ============================================================
 
// Muestra un toast/alert fijo arriba a la derecha
// tipo: 'success' | 'danger' | 'warning' | 'info'
function mostrarAlerta(mensaje, tipo = 'success', duracion = 4000) {
    let container = document.getElementById('alert-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'alert-container';
        container.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;min-width:300px;';
        document.body.appendChild(container);
    }
 
    const emoji = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' }[tipo] || '';
    const div = document.createElement('div');
    div.className = `alert alert-${tipo} alert-dismissible fade show shadow`;
    div.innerHTML = `${emoji} ${mensaje}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
    container.appendChild(div);
 
    if (duracion) setTimeout(() => div.remove(), duracion);
}
 
// Muestra spinner en un botón y lo deshabilita mientras espera
function btnLoading(btn, texto = 'Procesando...') {
    btn.disabled = true;
    btn._textoOriginal = btn.innerHTML;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>${texto}`;
}
function btnReset(btn) {
    btn.disabled = false;
    btn.innerHTML = btn._textoOriginal || 'Guardar';
}
 
// Redirige al login si el error es 401
function manejarError(err, btn = null) {
    if (btn) btnReset(btn);
    if (err.message.includes('401') || err.message.toLowerCase().includes('autorizado')) {
        mostrarAlerta('Tu sesión expiró. Redirigiendo al login...', 'warning');
        setTimeout(() => window.location.href = '/SistemaReservasMinimarket/frontend/views/login.html', 1500);
        return;
    }
    mostrarAlerta(err.message, 'danger');
}