// ============================================================
// productos.js — Productos: CRUD admin + catálogo público
//
// Páginas que lo usan:
//   views/index.html                       → (catálogo manejado directamente en index.html)
//   views/admin/productos/listar.html      → cargarProductos(), toggleStock()
//   views/admin/productos/formulario.html  → iniciarFormProducto(), guardarProducto()
//
// Migrado de: procesar_producto.php, toggle_stock.php,
//             listar_productos.php, registrar_producto.php
// ============================================================


// ==========================================================
// ADMIN — LISTAR PRODUCTOS
// ==========================================================

async function cargarProductos() {
    const tbody = document.getElementById('tbody-productos');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">
        <span class="spinner-border spinner-border-sm me-2"></span>Cargando...
    </td></tr>`;

    try {
        const res = await api.get('/productos');
        renderTablaProductos(res.data || [], tbody);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">${err.message}</td></tr>`;
    }
}

function renderTablaProductos(productos, tbody) {
    if (!productos.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-5">
            <i class="bi bi-box-seam d-block fs-1 mb-2 opacity-25"></i>Sin productos registrados.
        </td></tr>`;
        return;
    }

    tbody.innerHTML = productos.map((p, idx) => {

        // Imagen
        const imgHtml = p.imagen_prod
            ? `<img src="${UPLOADS_BASE}/productos/${p.imagen_prod}"
                    class="img-prod-table"
                    alt="Img"
                    onerror="this.src='/SistemaReservasMinimarket/frontend/img/sin_imagen.png'">`
            : `<div class="img-prod-table d-flex align-items-center justify-content-center text-muted">
                   <i class="bi bi-image fs-4"></i>
               </div>`;

        // Badge stock circular
        const stockBadge = p.Stock_total_prod > 0
            ? `<span class="badge-stock badge-stock-active">${p.Stock_total_prod}</span>`
            : `<span class="badge-stock badge-stock-zero">0</span>`;

        // Botón Activo/Inactivo
        const toggleBtn = p.Stock_total_prod > 0
            ? `<button class="btn btn-sm btn-success" onclick="toggleStock(${p.id_producto}, 'desactivar')"
                       title="Desactivar producto (poner stock a 0)">
                   <i class="bi bi-toggle-on me-1"></i>Activo
               </button>`
            : `<button class="btn btn-sm btn-danger" onclick="toggleStock(${p.id_producto}, 'activar')"
                       title="Activar producto (recalcular stock desde lotes)">
                   <i class="bi bi-toggle-off me-1"></i>Inactivo
               </button>`;

        return `
        <tr>
            <td class="text-center text-muted ps-3">${idx + 1}</td>
            <td class="text-center">${imgHtml}</td>
            <td class="fw-bold">${p.nombre_prod}</td>
            <td>${p.nombre_cat || '-'}</td>
            <td>${p.unidad_medida}</td>
            <td class="text-center">${stockBadge}</td>
            <td class="text-center">
                <div class="d-flex justify-content-center gap-1 flex-wrap">
                    <a href="formulario.html?id=${p.id_producto}"
                       class="btn btn-sm btn-info text-white" title="Editar Producto">
                        <i class="bi bi-pencil-square"></i>
                    </a>
                    <a href="../lotes/gestionar.html?id_producto=${p.id_producto}"
                       class="btn btn-sm btn-warning" title="Gestionar Lotes">
                        <i class="bi bi-boxes me-1"></i>Lotes
                    </a>
                    <a href="../lotes/listar.html?id_producto=${p.id_producto}"
                       class="btn btn-sm btn-success" title="Ver Lotes del producto">
                        <i class="bi bi-eye me-1"></i>Ver Lotes
                    </a>
                    ${toggleBtn}
                </div>
            </td>
        </tr>`;
    }).join('');
}

// ----------------------------------------------------------
// TOGGLE STOCK  →  PUT /productos/{id}/stock
// ----------------------------------------------------------
async function toggleStock(idProducto, accion) {
    const msg = accion === 'desactivar'
        ? '¿Desactivar el stock de este producto? Se pondrá en 0.'
        : '¿Activar el stock? Se recalculará desde los lotes.';
    const msgc = accion === 'desactivar'
        ? 'Desactivado'
        : 'Activado';
    try {
        const result = await Swal.fire({
            title: msg,
            text: "Esta accion se puede deshacer",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Si, Continuar",
            cancelButtonText: "Cancelar"
        });
        if (!result.isConfirmed) return;
        const res = await api.put(`/productos/${idProducto}/stock`, { accion });
        mostrarAlerta(res.message, 'success');
        await Swal.fire({
            icon: "success",
            title: msgc,
            text: `El stock fue ${msgc} correctamente.`,
            timer: 1500,
            showConfirmButton: false,
        });
        cargarProductos();
    } catch (err) {
        manejarError(err);
    }
}


// ==========================================================
// ADMIN — FORMULARIO CREAR / EDITAR
// ==========================================================

async function iniciarFormProducto() {
    const params = new URLSearchParams(window.location.search);
    const idProducto = params.get('id');

    await cargarSelectCategorias('select-categoria');

    if (idProducto) {
        document.getElementById('titulo-form').textContent = 'Editar Producto';
        document.getElementById('input-id-producto').value = idProducto;

        try {
            const res = await api.get(`/productos/${idProducto}`);
            const p = res.data;
            document.getElementById('input-nombre-prod').value = p.nombre_prod;
            document.getElementById('select-categoria').value = p.id_categoria;
            document.getElementById('input-unidad').value = p.unidad_medida;

            if (p.imagen_prod) {
                const prev = document.getElementById('image-preview');
                if (prev) {
                    prev.src = `${UPLOADS_BASE}/productos/${p.imagen_prod}`;
                    prev.style.display = 'block';
                }
            }
        } catch (err) {
            mostrarAlerta('No se pudo cargar el producto: ' + err.message, 'danger');
        }
    }
}

async function cargarSelectCategorias(selectId) {
    try {
        const res = await api.get('/categorias');
        const select = document.getElementById(selectId);
        if (!select) return;
        select.innerHTML = '<option value="">— Seleccionar categoría —</option>'
            + (res.data || []).map(c =>
                `<option value="${c.id_categoria}">${c.nombre_cat}</option>`
            ).join('');
    } catch (_) { }
}

// Vista previa de imagen
function previewImage(event) {
    const file = event.target.files[0];
    const preview = document.getElementById('image-preview');
    const texto = document.querySelector('.image-preview-container p');

    if (!file || !preview) return;

    const reader = new FileReader();
    reader.onload = e => {
        preview.src = e.target.result;
        preview.style.display = 'block';
        if (texto) texto.style.display = 'none';
    };
    reader.readAsDataURL(file);
}

// ----------------------------------------------------------
// GUARDAR producto  →  POST/PUT /productos  (multipart)
// ----------------------------------------------------------
async function guardarProducto(event) {
    event.preventDefault();
    const btn = event.submitter;
    const idProducto = document.getElementById('input-id-producto')?.value;
    const esEdicion = !!idProducto;

    const formData = new FormData();
    formData.append('nombre_prod', document.getElementById('input-nombre-prod').value.trim());
    formData.append('id_categoria', document.getElementById('select-categoria').value);
    formData.append('unidad_medida', document.getElementById('input-unidad').value.trim());

    const imgInput = document.getElementById('input-imagen');
    if (imgInput?.files[0]) {
        formData.append('imagen_prod', imgInput.files[0]);
    }

    btnLoading(btn);

    try {
        if (esEdicion) {
            formData.append('_method', 'PUT');
            await api.postForm(`/productos/${idProducto}`, formData);
            mostrarAlerta('Producto actualizado correctamente.', 'success');
        } else {
            await api.postForm('/productos', formData);
            mostrarAlerta('Producto registrado con éxito.', 'success');
        }
        setTimeout(() => window.location.href = 'listar.html', 1500);
        btnReset(btn);
    } catch (err) {
        manejarError(err, btn);
    }
}