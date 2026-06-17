// ============================================================
// buscador.js — Buscador de productos en modal
//
// Migrado de: app/views/components/menu.php (referencia js/buscador.js)
// El modal HTML (#searchModal) vive en el componente de navbar.
//
// Funciona en todas las páginas que incluyan el navbar.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');

    if (!searchInput || !searchResults) return;

    let debounceTimer = null;

    // Escuchar mientras el usuario escribe (con debounce de 350ms)
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        const termino = searchInput.value.trim();

        if (termino.length < 2) {
            searchResults.innerHTML = '';
            return;
        }

        debounceTimer = setTimeout(() => buscar(termino), 350);
    });

    // Limpiar resultados al cerrar el modal
    const searchModal = document.getElementById('searchModal');
    if (searchModal) {
        searchModal.addEventListener('hidden.bs.modal', () => {
            searchInput.value = '';
            searchResults.innerHTML = '';
        });
        // Foco automático al abrir
        searchModal.addEventListener('shown.bs.modal', () => {
            searchInput.focus();
        });
    }

    // --------------------------------------------------------
    // Buscar productos llamando al endpoint GET /busqueda?q=
    // Migrado de: app/models/buscar.php
    // --------------------------------------------------------
    async function buscar(termino) {
        searchResults.innerHTML = `
            <div class="text-center py-3 text-muted">
                <span class="spinner-border spinner-border-sm me-2"></span>Buscando...
            </div>`;

        try {
            const res = await api.get(`/busqueda?q=${encodeURIComponent(termino)}&limit=6`);
            renderResultados(res.data);
        } catch (err) {
            searchResults.innerHTML = `
                <div class="text-center py-3 text-danger">
                    <i class="bi bi-exclamation-circle me-1"></i>Error al buscar.
                </div>`;
        }
    }

    // --------------------------------------------------------
    // Renderizar lista de resultados en el modal
    // Mismo diseño que el buscador original (list-group con imagen)
    // --------------------------------------------------------
function renderResultados(productos) {
        if (!productos || productos.length === 0) {
            searchResults.innerHTML = `
                <div class="text-center py-4 text-muted">
                    <i class="bi bi-search fs-4 d-block mb-2"></i>
                    Sin resultados para "<strong>${searchInput.value}</strong>"
                </div>`;
            return;
        }

        const pathname = window.location.pathname;
        const baseViews = pathname.substring(0, pathname.indexOf('/views/') + 7);

        const items = productos.map(p => {
            const img = p.url_imagen || `${baseViews}img/sin_imagen.png`;

            const stock = p.Stock_total_prod > 0
                ? `<span class="badge bg-success ms-1">${p.Stock_total_prod} disponibles</span>`
                : `<span class="badge bg-secondary ms-1">Sin stock</span>`;

            // 🚀 CAMBIO CLAVE: En lugar de pasar una URL larga, pasamos directamente el ID numérico
            return `
                <a href="javascript:void(0);"
                   onclick="prepararYRedirigir('${p.id_producto}', '${baseViews}detalle_producto.html')"
                   class="list-group-item list-group-item-action d-flex align-items-center gap-3 py-2">
                    <img src="${img}"
                         onerror="this.src='${baseViews}img/sin_imagen.png'"
                         style="width:48px;height:48px;object-fit:contain;border-radius:6px;background:#f8f9fa;padding:3px;">
                    <div class="flex-grow-1 overflow-hidden">
                        <div class="fw-bold text-truncate">${p.nombre_prod}</div>
                        <small class="text-muted">${p.nombre_cat || 'General'}</small>
                    </div>
                    ${stock}
                </a>`;
        }).join('');

        searchResults.innerHTML = `<div class="list-group list-group-flush">${items}</div>`;
    }
});

// 🔥 FUNCIÓN GLOBAL ADAPTADA PARA LA ALTERNATIVA 1
window.prepararYRedirigir = function (idProducto, urlDestino) {
    // 1. Guardar de forma invisible el ID del producto seleccionado
    localStorage.setItem('producto_seleccionado_id', idProducto);

    // 2. Limpieza de interfaz del Modal de Bootstrap
    const searchModalEl = document.getElementById('searchModal');
    if (searchModalEl) {
        const modalInstance = bootstrap.Modal.getInstance(searchModalEl);
        if (modalInstance) modalInstance.hide();
    }
    document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';

    // 3. Redirección completamente limpia (sin ?id=4)
    window.location.href = urlDestino;
};