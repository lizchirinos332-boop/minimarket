// ============================================================
// reservas.js — Gestión completa de Reservas
//
// ── CLIENTE ──────────────────────────────────────────────────
//   views/cliente/reservas.html      → carrito local + confirmarReserva()
//   views/cliente/pendientes.html    → cargarPendientes(), cancelarReserva()
//   views/cliente/detalle_reserva.html → cargarDetalleReservaCliente()
//   views/detalle_producto.html      → agregarAlCarrito()
//
// ── ADMIN ────────────────────────────────────────────────────
//   views/admin/reservas/activas.html     → cargarReservasActivas()
//   views/admin/reservas/atendidas.html   → cargarReservasAtendidas()
//   views/admin/reservas/canceladas.html  → cargarReservasCanceladas()
//   views/admin/reservas/vencidas.html    → cargarReservasVencidas()
//   views/admin/reservas/detalle.html     → cargarDetalleAdmin()
//
// Migrado de: agregar_a_reservas.php, procesar_reserva.php,
//   actualizar_reserva.php, eliminar_reserva.php,
//   cancelar_reserva.php, pendientes.php, reservas.php,
//   detalle_reserva.php (público y admin),
//   gestionar_reserva_items.php, Reservas_*.php
// ============================================================


// ╔══════════════════════════════════════════════════════════╗
// ║               CARRITO LOCAL (CLIENTE)                    ║
// ║  Migrado de: $_SESSION['reservas'] de agregar_a_reservas ║
// ║  Ahora el carrito vive en sessionStorage del navegador   ║
// ╚══════════════════════════════════════════════════════════╝

const CARRITO_KEY = 'carrito_reserva';

// Devuelve el carrito actual (array de items)
function getCarrito() {
    try {
        return JSON.parse(sessionStorage.getItem(CARRITO_KEY)) || [];
    } catch {
        return [];
    }
}

// Guarda el carrito en sessionStorage
function saveCarrito(items) {
    sessionStorage.setItem(CARRITO_KEY, JSON.stringify(items));
}

// ----------------------------------------------------------
// AGREGAR AL CARRITO — desde detalle_producto.html
// Migrado de: agregar_a_reservas.php
// Llamado: agregarAlCarrito(5, 'Martillo', 25.00, 3, 'img.png')
// ----------------------------------------------------------
async function agregarAlCarrito(idProducto, nombre, precio, idLote, imagen) {
    // Verificar si ya tiene reserva activa en BD
    try {
        const check = await api.get('/reservas');
        // Filtrar en JS porque el backend devuelve todas las del cliente
        const activas = (check.data || []).filter(r => r.estado?.toLowerCase() === 'activa');
        if (activas.length > 0) {
            mostrarAlerta(
                'Ya tienes una reserva activa. Debes recogerla o cancelarla antes de iniciar una nueva. ' +
                '<a href="/SistemaReservasMinimarket/frontend/views/cliente/pendientes.html" class="alert-link">Ver Pendientes</a>',
                'warning', 7000
            );
            return;
        }
    } catch (_) { }

    const carrito = getCarrito();
    const existente = carrito.find(i => i.id_producto === idProducto);

    if (existente) {
        existente.cantidad += 1;
        mostrarAlerta(`Cantidad de "${nombre}" actualizada en el carrito.`, 'info');
    } else {
        carrito.push({ id_producto: idProducto, id_lote: idLote, nombre, precio, cantidad: 1, imagen });
        mostrarAlerta(`"${nombre}" agregado al carrito de reservas.`, 'success');
    }

    saveCarrito(carrito);
    actualizarContadorCarrito();
}

// Actualiza el badge del ícono del carrito en el navbar
function actualizarContadorCarrito() {
    const badge = document.getElementById('carrito-count');
    if (badge) {
        const count = getCarrito().length;
        badge.textContent = count;
        badge.style.display = count > 0 ? 'inline' : 'none';
    }
}


// ╔══════════════════════════════════════════════════════════╗
// ║         PÁGINA DE CARRITO  (reservas.html)               ║
// ║   Migrado de: reservas.php + actualizar_reserva.php +    ║
// ║               eliminar_reserva.php + procesar_reserva.php║
// ╚══════════════════════════════════════════════════════════╝

// ----------------------------------------------------------
// Renderizar la tabla del carrito
// ----------------------------------------------------------
function cargarCarrito() {
    // Alias de renderCarrito() — los IDs correctos están en renderCarrito
    renderCarrito();
}

// Renderiza la tabla del carrito en reservas.html
// Usa los IDs: carrito-vacio, carrito-contenido, tbody-carrito, resumen-total, resumen-cantidad
function renderCarrito() {
    const secVacia = document.getElementById('carrito-vacio');
    const secContenido = document.getElementById('carrito-form');
    const carritoLocal = getCarrito();

    actualizarContadorCarrito();

    if (!secVacia && !secContenido) return; // No estamos en reservas.html

    if (!carritoLocal.length) {
        if (secVacia) { secVacia.classList.remove('d-none'); secVacia.style.display = ''; }
        if (secContenido) { secContenido.classList.add('d-none'); secContenido.style.display = 'none'; }
        return;
    }

    if (secVacia) { secVacia.classList.add('d-none'); secVacia.style.display = 'none'; }
    if (secContenido) { secContenido.classList.remove('d-none'); secContenido.style.display = ''; }

    let total = 0;
    const tbody = document.getElementById('contenedor-carrito');
    if (tbody) {
        tbody.innerHTML = carritoLocal.map((item, idx) => {
            const precio = parseFloat(item.precio || 0);
            const subtotal = precio * parseInt(item.cantidad || 1);
            total += subtotal;
            const img = item.imagen
                ? `/SistemaReservasMinimarket/uploads/productos/${item.imagen}`
                : '/SistemaReservasMinimarket/frontend/img/sin_imagen.png';
            return `
            <tr>
                <td class="ps-4">
                    <div class="d-flex align-items-center gap-2">
                        <img src="${img}" style="width:45px;height:45px;object-fit:contain"
                             onerror="this.onerror=null; this.src='/SistemaReservasMinimarket/frontend/img/sin_imagen.png'">
                        <span class="fw-bold">${item.nombre}</span>
                    </div>
                </td>
                <td class="text-center">
                    <input type="number" class="form-control form-control-sm text-center mx-auto"
                           style="width:80px" min="1" value="${item.cantidad || 1}"
                           onchange="cambiarCantidadCarrito(${idx}, this.value)">
                </td>
                <td class="text-end">Bs. ${precio.toFixed(2)}</td>
                <td class="text-end fw-bold text-primary">Bs. ${subtotal.toFixed(2)}</td>
                <td class="text-center pe-4">
                    <button class="btn btn-sm btn-outline-danger" onclick="quitarItemCarrito(${idx})">
                        <i class="bi bi-trash-fill"></i>
                    </button>
                </td>
            </tr>`;
        }).join('');
    }

    // Actualizar todos los elementos de total (el HTML puede tener varios IDs)
    const totalStr = total.toFixed(2);
    const cantStr = `${carritoLocal.length} ítem(s)`;
    ['resumen-total', 'total-carrito', 'total-carrito-sidebar'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = totalStr;
    });
    ['resumen-cantidad'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = cantStr;
    });
}

function cambiarCantidadCarrito(idx, val) {
    const carrito = getCarrito();
    carrito[idx].cantidad = Math.max(1, parseInt(val) || 1);
    saveCarrito(carrito);
    renderCarrito();
}

function quitarItemCarrito(idx) {
    const carrito = getCarrito();
    const nombre = carrito[idx]?.nombre || 'Producto';
    carrito.splice(idx, 1);
    saveCarrito(carrito);
    mostrarAlerta(`"${nombre}" retirado del carrito.`, 'warning');
    renderCarrito();
}


// ----------------------------------------------------------
// Actualizar cantidad de un item en el carrito
// Migrado de: actualizar_reserva.php
// ----------------------------------------------------------
function actualizarCantidad(idx, nuevaCantidad) {
    const carrito = getCarrito();
    nuevaCantidad = Math.max(1, parseInt(nuevaCantidad) || 1);
    if (carrito[idx]) {
        carrito[idx].cantidad = nuevaCantidad;
        saveCarrito(carrito);
        cargarCarrito();
    }
}

// ----------------------------------------------------------
// Eliminar item del carrito
// Migrado de: eliminar_reserva.php
// ----------------------------------------------------------
function eliminarDelCarrito(idx) {
    const carrito = getCarrito();
    const nombre = carrito[idx]?.nombre || 'Producto';
    carrito.splice(idx, 1);
    saveCarrito(carrito);
    mostrarAlerta(`"${nombre}" retirado del carrito.`, 'warning');
    cargarCarrito();
}

// ----------------------------------------------------------
// CONFIRMAR RESERVA → POST /reservas
// Migrado de: procesar_reserva.php
// Validaciones de hora migradas del inline JS de reservas.php
// ----------------------------------------------------------
async function confirmarReserva(event) {
    event.preventDefault();
    const btn = document.getElementById('btn-confirmar-reserva');

    const carrito = getCarrito();
    if (carrito.length === 0) {
        mostrarAlerta('El carrito está vacío.', 'warning');
        return;
    }

    const fechaRecojoDate = document.getElementById('fecha_reserva_date')?.value;
    const fechaRecojoTime = document.getElementById('fecha_reserva_time')?.value;
    const toggle = document.getElementById('toggle_fecha_tentativa');
    const usaTentativa = toggle?.checked;
    const fechaTentDate = document.getElementById('fecha_tentativa_date')?.value;
    const fechaTentTime = document.getElementById('fecha_tentativa_time')?.value;
    const detalles = document.getElementById('detalles')?.value.trim() || '';

    if (!fechaRecojoDate || !fechaRecojoTime) {
        mostrarAlerta('La fecha y hora definitiva de recojo es obligatoria.', 'warning');
        return;
    }

    // Validar hora en punto entre 9:00 y 17:00 (migrado de reservas.php inline JS)
    if (!validarHoraEnPunto(fechaRecojoTime)) {
        mostrarAlerta('La hora de recojo debe ser en punto y estar entre las 9:00 AM y las 5:00 PM.', 'warning');
        document.getElementById('fecha_reserva_time')?.focus();
        return;
    }

    if (usaTentativa) {
        if (!fechaTentDate || !fechaTentTime) {
            mostrarAlerta('Completa la fecha y hora tentativa o desactiva esa opción.', 'warning');
            return;
        }
        if (!validarHoraEnPunto(fechaTentTime)) {
            mostrarAlerta('La hora estimada debe ser en punto y entre las 9:00 AM y las 5:00 PM.', 'warning');
            return;
        }
        const dtTent = new Date(`${fechaTentDate}T${fechaTentTime}`);
        const dtRecojo = new Date(`${fechaRecojoDate}T${fechaRecojoTime}`);
        if (dtTent > dtRecojo) {
            mostrarAlerta('La fecha estimada no puede ser posterior a la fecha definitiva de recojo.', 'warning');
            return;
        }
    }

    btnLoading(btn, 'Procesando reserva...');

    const payload = {
        fecha_reserva: `${fechaRecojoDate} ${fechaRecojoTime}:00`,
        fecha_tentativa: usaTentativa ? `${fechaTentDate} ${fechaTentTime}:00` : null,
        detalles,
        items: carrito.map(i => ({
            id_producto: i.id_producto,
            id_lote: i.id_lote,
            cantidad: i.cantidad,
            precio: i.precio,
        })),
    };

    try {
        const res = await api.post('/reservas', payload);
        saveCarrito([]); // Vaciar carrito
        actualizarContadorCarrito();
        mostrarAlerta(res.message || '¡Reserva confirmada!', 'success');
        setTimeout(() => window.location.href = 'pendientes.html', 2000);
    } catch (err) {
        manejarError(err, btn);
    }
}

// Valida que una hora string "HH:MM" sea en punto y entre 09:00 y 17:00
// Migrado del inline JS de reservas.php
function validarHoraEnPunto(timeStr) {
    if (!timeStr) return false;
    // Acepta tanto "HH:MM" como "HH:MM:SS" (Chrome con step=3600 puede dar cualquiera)
    const partes = timeStr.split(':').map(Number);
    const h = partes[0];
    const m = partes[1];
    // Solo validar que esté entre 9:00 y 17:00 — NO exigir minutos exactamente en 0
    // El input ya tiene step=3600 y min/max en el HTML, eso es suficiente restricción
    return h >= 9 && h <= 17 && m === 0;
}


// ╔══════════════════════════════════════════════════════════╗
// ║          PENDIENTES (CLIENTE)  — pendientes.html          ║
// ║   Migrado de: pendientes.php + cancelar_reserva.php       ║
// ╚══════════════════════════════════════════════════════════╝

async function cargarPendientes() {
    const tbody = document.getElementById('tbody-pendientes');
    const alert = document.getElementById('alert-sin-pendientes');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4">
        <span class="spinner-border spinner-border-sm me-2"></span>Cargando...
    </td></tr>`;

    try {
        const res = await api.get('/reservas');
        // Solo las Activas y Pendientes del cliente
        const pendientes = (res.data || []).filter(r =>
            ['activa', 'pendiente'].includes(r.estado?.toLowerCase())
        );

        if (pendientes.length === 0) {
            tbody.closest('.table-responsive')?.classList.add('d-none');
            if (alert) alert.classList.remove('d-none');
            return;
        }

        tbody.innerHTML = pendientes.map(r => {
            const badgeClass = r.estado?.toLowerCase() === 'activa'
                ? 'bg-warning text-dark'
                : 'bg-info text-dark';
            const fecha = r.fecha_reserva
                ? new Date(r.fecha_reserva).toLocaleString('es-BO')
                : '—';

            return `
            <tr>
                <td class="fw-bold text-primary">#${r.id_reserva}</td>
                <td><i class="bi bi-calendar-check me-1"></i>${fecha}</td>
                <td class="text-end fw-bold text-success">${parseFloat(r.costo_total_reserva || 0).toFixed(2)} Bs.</td>
                <td class="text-center">
                    <span class="badge ${badgeClass} p-2">${r.estado}</span>
                </td>
                <td class="small text-muted">${r.detalles || 'Sin observaciones'}</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-danger me-1"
                        onclick="abrirModalCancelacion(${r.id_reserva})"
                        data-bs-toggle="modal" data-bs-target="#cancelacionModal">
                        <i class="bi bi-x-circle-fill me-1"></i> Cancelar
                    </button>
                    
                    <a href="javascript:void(0);" 
                       onclick="verDetalleDeReserva('${r.id_reserva}')" 
                       class="btn btn-sm btn-info text-white">
                        <i class="bi bi-eye-fill me-1"></i> Ver
                    </a>
                </td>
            </tr>`;
        }).join('');

    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger">${err.message}</td></tr>`;
    }
}

// 🚀 FUNCIÓN GLOBAL COMPLEMENTARIA (Añádela en tu archivo reservas.js)
window.verDetalleDeReserva = function (idReserva) {
    // 1. Guardamos de manera segura el ID en el disco local del navegador
    localStorage.setItem('ver_id_reserva', idReserva);

    // 2. Redirección completamente limpia (sin parámetros en la barra de direcciones)
    window.location.href = 'detalle_reserva.html';
};

// ----------------------------------------------------------
// Abrir modal de cancelación con el ID de la reserva
// Migrado del inline JS de pendientes.php
// ----------------------------------------------------------
function abrirModalCancelacion(idReserva) {
    const input = document.getElementById('modalIdReserva');
    const display = document.getElementById('reservaIdDisplay');
    if (input) input.value = idReserva;
    if (display) display.textContent = '#' + idReserva;
}

// ----------------------------------------------------------
// CANCELAR RESERVA → PUT /reservas/{id}/cancelar
// Migrado de: cancelar_reserva.php
// ----------------------------------------------------------
async function cancelarReserva(event) {
    event.preventDefault();
    const btn = event.submitter;
    const idReserva = document.getElementById('modalIdReserva')?.value;
    const motivo = document.getElementById('motivoSelect')?.value;
    const detalle = document.getElementById('otroMotivo')?.value.trim() || '';

    if (!motivo) {
        mostrarAlerta('Selecciona un motivo de cancelación.', 'warning');
        return;
    }

    const result = await Swal.fire({
        title: `¿ABSOLUTAMENTE SEGURO de cancelar la Reserva #${idReserva}? Esta acción es IRREVERSIBLE.`,
        text: "Esta accion se puede deshacer",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Si, Cancelar Reserva",
        cancelButtonText: "Cancelar"
    });
    if (!result.isConfirmed) return;
    btnLoading(btn, 'Cancelando...');

    try {

        const res = await api.put(`/reservas/${idReserva}/cancelar`, {
            motivo_cancelacion: motivo,
            detalle_motivo: detalle,
        });
        bootstrap.Modal.getInstance(document.getElementById('cancelacionModal'))?.hide();
        mostrarAlerta(res.message || 'Reserva cancelada correctamente.', 'success');
        setTimeout(() => cargarPendientes(), 1000);
        await Swal.fire({
            icon: "success",
            title: "Cancelado",
            text: "La reserva fue cancelada correctamente",
            timer: 1500,
            showConfirmButton: false,
        });
        btnReset(btn);
        cargarReservasActivas();
    } catch (err) {
        manejarError(err, btn);
    }
}

// ----------------------------------------------------------
// DETALLE RESERVA CLIENTE → GET /reservas/{id}
// Migrado de: public/detalle_reserva.php
// ----------------------------------------------------------
async function cargarDetalleReservaCliente() {
    const id = new URLSearchParams(window.location.search).get('id');
    const contenedor = document.getElementById('detalle-reserva');
    if (!id || !contenedor) return;

    contenedor.innerHTML = `<div class="text-center py-4">
        <span class="spinner-border"></span>
    </div>`;

    try {
        const res = await api.get(`/reservas/${id}`);
        const r = res.data;
        const productos = r.items || [];

        const badgeClass = {
            activa: 'bg-warning text-dark', pendiente: 'bg-info text-dark',
            atendida: 'bg-success', cancelada: 'bg-danger',
        }[r.estado?.toLowerCase()] || 'bg-secondary';

        const fechaCreacion = r.fecha_reserva ? new Date(r.fecha_reserva).toLocaleString('es-BO') : '—';
        const fechaTentativa = r.fecha_tentativa ? new Date(r.fecha_tentativa).toLocaleString('es-BO') : 'No especificada';
        const fechaRecojo = r.fecha_reserva ? new Date(r.fecha_reserva).toLocaleString('es-BO') : 'No especificada';

        contenedor.innerHTML = `
        <div class="card shadow-lg border-primary mb-4">
            <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                <h5 class="mb-0">Resumen General</h5>
                <span class="badge rounded-pill ${badgeClass} p-2 fs-6">${r.estado}</span>
            </div>
            <div class="card-body">
                <ul class="list-group list-group-flush">
                    <li class="list-group-item d-flex justify-content-between">
                        <span class="fw-bold">Fecha de Creación:</span>
                        <span>${fechaCreacion}</span>
                    </li>
                    <li class="list-group-item d-flex justify-content-between">
                        <span class="fw-bold">Fecha Tentativa:</span>
                        <span class="text-warning fw-bold">${fechaTentativa}</span>
                    </li>
                    <li class="list-group-item d-flex justify-content-between">
                        <span class="fw-bold">Fecha Definitiva de Recojo:</span>
                        <span class="text-info fw-bold">${fechaRecojo}</span>
                    </li>
                    <li class="list-group-item d-flex justify-content-between">
                        <span class="fw-bold">Costo Total Estimado:</span>
                        <span class="text-success fw-bold">${parseFloat(r.costo_total_reserva || 0).toFixed(2)} Bs.</span>
                    </li>
                    <li class="list-group-item">
                        <span class="fw-bold">Observaciones:</span>
                        <p class="text-muted small mb-0 fst-italic">${r.detalles || 'Sin observaciones'}</p>
                    </li>
                </ul>
            </div>
        </div>
 
        <h4 class="mb-3 text-secondary"><i class="bi bi-boxes me-2"></i>Productos Incluidos</h4>
        <div class="list-group shadow-sm">
            ${productos.length === 0
                ? '<div class="list-group-item text-muted">Sin productos registrados.</div>'
                : productos.map(p => `
                    <div class="list-group-item d-flex justify-content-between align-items-start">
                        <div>
                            <div class="fw-bold text-primary">${p.nombre_prod}</div>
                            <small class="text-muted">Unidad: ${p.unidad_medida || '—'} | Presentación: ${p.presentacion || '—'}</small>
                        </div>
                        <div class="text-end">
                            <span class="d-block">Cantidad: <strong>${p.cantidad_reservada}</strong></span>
                            <span class="d-block">Precio: <strong>${parseFloat(p.precio_unitario || 0).toFixed(2)} Bs.</strong></span>
                            <span class="d-block text-success fw-bold">Subtotal: ${parseFloat(p.subtotal || 0).toFixed(2)} Bs.</span>
                        </div>
                    </div>`).join('')
            }
        </div>`;

    } catch (err) {
        contenedor.innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
    }
}


// ╔══════════════════════════════════════════════════════════╗
// ║         VISTAS ADMIN (activas, atendidas, etc.)           ║
// ║   Migrado de: Reservas_Activas.php, Reservas_*.php        ║
// ╚══════════════════════════════════════════════════════════╝

// Función genérica para cargar cualquier estado de reservas
async function cargarReservasPorEstado(estado) {
    const tbody = document.getElementById('tbody-reservas');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">
        <span class="spinner-border spinner-border-sm me-2"></span>Cargando...
    </td></tr>`;

    try {
        const res = await api.get(`/reservas/${estado}`);
        renderTablaReservasAdmin(res.data, tbody);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${err.message}</td></tr>`;
    }
}

function cargarReservasActivas() { cargarReservasPorEstado('activas'); }
function cargarReservasAtendidas() { cargarReservasPorEstado('atendidas'); }
function cargarReservasCanceladas() { cargarReservasPorEstado('canceladas'); }
function cargarReservasVencidas() { cargarReservasPorEstado('vencidas'); }

function renderTablaReservasAdmin(reservas, tbody) {
    if (!reservas.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">Sin reservas en este estado.</td></tr>`;
        return;
    }

    tbody.innerHTML = reservas.map(r => {
        const badgeClass = {
            activa: 'bg-warning text-dark', pendiente: 'bg-info text-dark',
            atendida: 'bg-success', cancelada: 'bg-danger', vencida: 'bg-secondary',
        }[r.estado?.toLowerCase()] || 'bg-secondary';
        const fecha = r.fecha_reserva ? new Date(r.fecha_reserva).toLocaleString('es-BO') : '—';

        return `
        <tr>
            <td class="fw-bold text-primary">#${r.id_reserva}</td>
            <td>${r.nombre_cliente || `${r.nombre || ''} ${r.paterno || ''}`}</td>
            <td>${r.ci || '—'}</td>
            <td>${fecha}</td>
            <td class="text-end fw-bold text-success">${parseFloat(r.costo_total_reserva || 0).toFixed(2)} Bs.</td>
            <td class="text-center"><span class="badge ${badgeClass} p-2">${r.estado}</span></td>
            <td class="text-center">
                <a href="detalle.html?id=${r.id_reserva}" class="btn btn-sm btn-primary me-1">
                    <i class="bi bi-eye-fill"></i>
                </a>
                ${r.estado?.toLowerCase() === 'activa' ? `
                <button class="btn btn-sm btn-outline-warning" onclick="vencerReserva(${r.id_reserva})">
                    <i class="bi bi-clock-history"></i>
                </button>` : ''}
            </td>
        </tr>`;
    }).join('');
}

// Marcar como vencida → PUT /reservas/{id}/vencer
async function vencerReserva(id) {
    if (!confirm(`¿Marcar la Reserva #${id} como Vencida?`)) return;
    try {
        const res = await api.put(`/reservas/${id}/vencer`);
        mostrarAlerta(res.message, 'success');
        cargarReservasActivas();
    } catch (err) {
        manejarError(err);
    }
}


// ╔══════════════════════════════════════════════════════════╗
// ║      DETALLE ADMIN (detalle.html)                         ║
// ║  Migrado de: detalle_reserva.php + detalle_reservas_vista ║
// ║  + gestionar_reserva_items.php + procesar_venta_reserva   ║
// ╚══════════════════════════════════════════════════════════╝

let _idReservaActual = null;

async function cargarDetalleAdmin() {
    const id = new URLSearchParams(window.location.search).get('id');
    const contenedor = document.getElementById('info-reserva');
    const tbodyItems = document.getElementById('tbody-items');
    if (!id) return;

    _idReservaActual = parseInt(id);

    try {
        const [resReserva, resProd] = await Promise.all([
            api.get(`/reservas/${id}`),
            api.get('/productos'),
        ]);

        const r = resReserva.data;

        // -- Cabecera del cliente --
        if (contenedor) {
            contenedor.innerHTML = `
            <h5 class="fw-bold">${r.nombre_cliente || 'Cliente'}</h5>
            <p class="text-muted mb-1">CI: ${r.ci || '—'}</p>
            <hr>
            <p class="mb-1"><strong>Fecha Reserva:</strong> ${r.fecha_reserva ? new Date(r.fecha_reserva).toLocaleString('es-BO') : '—'}</p>
            <p class="mb-1"><strong>Fecha de Recojo:</strong> <span class="text-danger fw-bold">
                ${r.fecha_reserva ? new Date(r.fecha_reserva).toLocaleString('es-BO') : '—'}
            </span></p>
            <p class="mb-0"><strong>Estado:</strong> <span class="badge bg-success">${r.estado}</span></p>`;
        }

        // -- Select de productos disponibles para agregar --
        const selectProd = document.getElementById('select-agregar-producto');
        if (selectProd) {
            selectProd.innerHTML = '<option value="">— Seleccione —</option>'
                + resProd.data.map(p =>
                    `<option value="${p.id_producto}" data-precio="${p.precio_minimo || 0}">
                        ${p.nombre_prod} (Stock: ${p.Stock_total_prod})
                    </option>`
                ).join('');
        }

        // -- Tabla de ítems --
        renderItemsAdmin(r.items || [], tbodyItems, r);

    } catch (err) {
        mostrarAlerta('Error cargando detalle: ' + err.message, 'danger');
    }
}

function renderItemsAdmin(items, tbody, reserva) {
    if (!tbody) return;

    let granTotal = 0;
    tbody.innerHTML = items.map(item => {
        const precio = parseFloat(item.precio_unitario || 0);
        const cantidad = parseInt(item.cantidad_reservada || 0);
        const subtotal = precio * cantidad;
        granTotal += subtotal;

        const img = item.imagen_prod
            ? `/SistemaReservasMinimarket/uploads/productos/${item.imagen_prod}`
            : '../img/sin_imagen.png';

        return `
        <tr class="fila-producto" data-precio="${precio}" data-cantidad="${cantidad}">
            <input type="hidden" class="precio-base" value="${precio}">
            <input type="hidden" class="cantidad-base" value="${cantidad}">
            <td class="ps-4">
                <div class="d-flex align-items-center">
                    <img src="${img}" style="width:50px;height:50px;object-fit:contain" class="me-2"
                         onerror="this.onerror=null; this.src='/SistemaReservasMinimarket/frontend/img/sin_imagen.png'">
                    <div>
                        <span class="fw-bold d-block">${item.nombre_prod}</span>
                        <small class="text-muted">${item.presentacion || ''}</small>
                    </div>
                </div>
            </td>
            <td class="text-center">Bs. ${precio.toFixed(2)}</td>
            <td class="text-center">
                <div class="d-flex justify-content-center gap-1">
                    <input type="number" class="form-control form-control-sm text-center" style="width:75px"
                           value="${cantidad}" min="1"
                           onchange="actualizarItemAdmin(${item.id_reserva_prod}, this.value)">
                    <button class="btn btn-sm btn-outline-primary" onclick="actualizarItemAdmin(${item.id_reserva_prod}, this.previousElementSibling.value)">
                        <i class="bi bi-arrow-clockwise"></i>
                    </button>
                </div>
            </td>
            <td class="text-center">
                <input type="number" class="form-control form-control-sm text-center mx-auto border-warning input-descuento"
                       style="width:80px" step="0.50" min="0" value="0.00"
                       data-id-rp="${item.id_reserva_prod}"
                       oninput="recalcularTotales()">
            </td>
            <td class="text-end pe-4 fw-bold text-primary">
                Bs. <span class="total-fila">${subtotal.toFixed(2)}</span>
            </td>
            <td class="text-center">
                <button class="btn btn-sm btn-danger" onclick="eliminarItemAdmin(${item.id_reserva_prod})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>`;
    }).join('');

    // Actualizar gran total
    const totalEl = document.getElementById('gran-total');
    if (totalEl) totalEl.textContent = granTotal.toFixed(2);
}

// Recalcular totales al editar descuentos
// Migrado del inline JS de detalle_reserva.php (admin)
function recalcularTotales() {
    let granTotal = 0;
    document.querySelectorAll('.fila-producto').forEach(fila => {
        const precio = parseFloat(fila.querySelector('.precio-base').value);
        const cantidad = parseFloat(fila.querySelector('.cantidad-base').value);
        const inputDesc = fila.querySelector('.input-descuento');
        const descuento = parseFloat(inputDesc?.value) || 0;
        let totalFila = (precio - descuento) * cantidad;
        if (totalFila < 0) totalFila = 0;
        fila.querySelector('.total-fila').textContent = totalFila.toFixed(2);
        granTotal += totalFila;
    });
    const totalEl = document.getElementById('gran-total');
    if (totalEl) totalEl.textContent = granTotal.toFixed(2);
}

// ----------------------------------------------------------
// GESTIÓN DE ÍTEMS ADMIN → PUT /reservas/{id}
// Migrado de: gestionar_reserva_items.php
// ----------------------------------------------------------
async function agregarItemAdmin(event) {
    event.preventDefault();
    const btn = event.submitter;
    const idProd = parseInt(document.getElementById('select-agregar-producto')?.value);
    const cantidad = parseInt(document.getElementById('input-agregar-cantidad')?.value);

    if (!idProd || cantidad < 1) {
        mostrarAlerta('Selecciona un producto y una cantidad válida.', 'warning');
        return;
    }

    btnLoading(btn, 'Agregando...');
    try {
        await api.put(`/reservas/${_idReservaActual}`, {
            accion: 'agregar_item', id_producto: idProd, cantidad,
        });
        mostrarAlerta('Producto agregado.', 'success');
        bootstrap.Modal.getInstance(document.getElementById('modalAgregar'))?.hide();
        btnReset(btn);
        await cargarDetalleAdmin();
    } catch (err) {
        manejarError(err, btn);
    }
}

async function actualizarItemAdmin(idReservaProd, nuevaCantidad) {
    nuevaCantidad = Math.max(1, parseInt(nuevaCantidad) || 1);
    try {
        await api.put(`/reservas/${_idReservaActual}`, {
            accion: 'actualizar_item', id_reserva_prod: idReservaProd, cantidad: nuevaCantidad,
        });
        mostrarAlerta('Cantidad actualizada.', 'success');
        await cargarDetalleAdmin();
    } catch (err) {
        manejarError(err);
    }
}

async function eliminarItemAdmin(idReservaProd) {
    if (!confirm('¿Quitar este producto de la reserva?')) return;
    try {
        await api.put(`/reservas/${_idReservaActual}`, {
            accion: 'eliminar_item', id_reserva_prod: idReservaProd,
        });
        mostrarAlerta('Ítem eliminado.', 'success');
        await cargarDetalleAdmin();
    } catch (err) {
        manejarError(err);
    }
}

// ----------------------------------------------------------
// PROCESAR VENTA DESDE RESERVA → POST /ventas
// Migrado de: procesar_venta_reserva.php
// Los descuentos se recogen de los inputs .input-descuento
// ----------------------------------------------------------
async function procesarVentaDesdeReserva() {
    if (!confirm('¿Confirmar la venta? Se aplicarán los descuentos ingresados.')) return;

    const descuentos = {};
    document.querySelectorAll('.input-descuento').forEach(el => {
        const idRp = el.getAttribute('data-id-rp');
        descuentos[idRp] = parseFloat(el.value) || 0;
    });

    try {
        const res = await api.post('/ventas', {
            id_reserva: _idReservaActual,
            descuentos,
        });
        mostrarAlerta(res.message || 'Venta registrada correctamente.', 'success');
        setTimeout(() => window.location.href = '../ventas/lista.html', 1500);
    } catch (err) {
        manejarError(err);
    }
}

// ======================================================
// INICIALIZAR reservas.html
// ======================================================

document.addEventListener('DOMContentLoaded', () => {
    // Solo ejecutar si estamos en reservas.html
    const secVacia = document.getElementById('carrito-vacio');
    if (!secVacia) return;

    // Validar sesión
    const token = sessionStorage.getItem('api_token');
    const rol = (sessionStorage.getItem('rol') || '').toLowerCase();
    if (!token || rol !== 'cliente') {
        window.location.href = '../login.html';
        return;
    }

    // Datos navbar
    const nombre = sessionStorage.getItem('nombre_completo') || '';
    const avatar = document.getElementById('nav-avatar');
    const navNom = document.getElementById('nav-nombre');
    const navFull = document.getElementById('nav-nombre-full');
    if (avatar) avatar.textContent = nombre.charAt(0).toUpperCase();
    if (navNom) navNom.textContent = nombre.split(' ')[0];
    if (navFull) navFull.textContent = nombre;

    // Fecha mínima = hoy en los inputs de fecha
    const hoy = new Date().toISOString().split('T')[0];
    ['fecha_reserva_date', 'fecha_tentativa_date'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.min = hoy;
    });

    // ── Toggle fecha tentativa ──────────────────────────────
    // IDs correctos del HTML: toggle_fecha_tentativa, fecha_tentativa_group
    const toggle = document.getElementById('toggle_fecha_tentativa');
    const grupo = document.getElementById('fecha_tentativa_group');
    if (toggle && grupo) {
        toggle.addEventListener('change', function () {
            // Mostrar/ocultar el bloque de fecha tentativa
            grupo.style.display = this.checked ? 'block' : 'none';

            // Limpiar campos y quitar required cuando se oculta
            const d = document.getElementById('fecha_tentativa_date');
            const t = document.getElementById('fecha_tentativa_time');
            if (!this.checked) {
                if (d) { d.value = ''; d.removeAttribute('required'); }
                if (t) { t.value = ''; t.removeAttribute('required'); }
            } else {
                if (d) d.setAttribute('required', 'required');
                if (t) t.setAttribute('required', 'required');
            }
        });
    }

    // ── Botón Confirmar Reserva ─────────────────────────────
    // El botón no tiene onclick ni onsubmit en el HTML — se conecta aquí
    const btnConfirmar = document.getElementById('btn-confirmar-reserva');
    if (btnConfirmar) {
        btnConfirmar.addEventListener('click', async (e) => {
            e.preventDefault();
            await confirmarReserva(e);
        });
    }

    // Renderizar carrito inicial
    renderCarrito();
});
// ----------------------------------------------------------
// CONFIRMAR VENTA RÁPIDA desde el listado de activas
// Llamado: confirmarVentaDesdeListado(id_reserva)
// Ruta: POST /ventas/reserva  → VentaController::reserva()
// Sin descuentos (0 para todos los ítems)
// ----------------------------------------------------------
async function confirmarVentaDesdeListado(idReserva) {


    try {
        const result = await Swal.fire({
            title: `¿Confirmar la venta de la Reserva #${idReserva}?\nSe procesará sin descuentos.`,
            text: "Esta accion se puede deshacer",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Si, Confirmar",
            cancelButtonText: "Cancelar"
        });
        if (!result.isConfirmed) return;
        const res = await api.post('/ventas/reserva', {
            id_reserva: idReserva,
            descuentos: {}
        });
        mostrarAlerta(res.message || `✅ Venta de Reserva #${idReserva} registrada.`, 'success');
        setTimeout(() => cargarReservasActivas(), 1500);
        await Swal.fire({
            icon: "success",
            title: "Confirmado",
            text: "La venta fue procesada correctamente",
            timer: 1500,
            showConfirmButton: false,
        });
        cargarReservasActivas();
    } catch (err) {
        manejarError(err);
    }
}