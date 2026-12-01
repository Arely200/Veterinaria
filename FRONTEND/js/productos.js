// ============================================
// SISTEMA DE ADMINISTRACIÓN DE PRODUCTOS
// ============================================

const API_BASE_URL = 'http://localhost:3000/api';
let currentProducts = [];
let selectedProducts = [];
let currentPage = 1;
let totalPages = 1;
const ITEMS_PER_PAGE = 10;

document.addEventListener('DOMContentLoaded', function() {
    console.log('🛒 Sistema de administración de productos iniciando...');
    
    // Verificar autenticación de admin
    checkAdminAuth();
    
    // Cargar productos
    loadProducts();
    
    // Configurar eventos
    setupEventListeners();
    
    console.log('✅ Sistema de productos listo');
});

// ============================================
// 1. VERIFICACIÓN DE ADMIN
// ============================================

async function checkAdminAuth() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            redirectToLogin();
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/auth/admin/check`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            redirectToLogin();
            return;
        }
        
        const data = await response.json();
        updateAdminInfo(data.admin);
        
    } catch (error) {
        console.error('❌ Error verificando admin:', error);
        redirectToLogin();
    }
}

function redirectToLogin() {
    window.location.href = 'admin-login.html?redirect=' + encodeURIComponent(window.location.href);
}

function updateAdminInfo(admin) {
    document.getElementById('adminName').textContent = admin.nombre;
}

// ============================================
// 2. CARGAR PRODUCTOS
// ============================================

async function loadProducts() {
    try {
        showLoading(true);
        
        const token = localStorage.getItem('adminToken');
        const filters = getCurrentFilters();
        
        const response = await fetch(`${API_BASE_URL}/admin/products?page=${currentPage}&limit=${ITEMS_PER_PAGE}&${filters}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.status === 401) {
            redirectToLogin();
            return;
        }
        
        const data = await response.json();
        
        if (data.success) {
            currentProducts = data.products;
            totalPages = Math.ceil(data.total / ITEMS_PER_PAGE);
            
            renderProductsTable();
            updateStats(data.stats);
            updatePagination();
        } else {
            throw new Error(data.message || 'Error al cargar productos');
        }
        
    } catch (error) {
        console.error('❌ Error cargando productos:', error);
        showError('Error al cargar productos: ' + error.message);
    } finally {
        showLoading(false);
    }
}

function getCurrentFilters() {
    const params = new URLSearchParams();
    
    const category = document.getElementById('categoryFilter').value;
    const stock = document.getElementById('stockFilter').value;
    const status = document.getElementById('statusFilter').value;
    const sort = document.getElementById('sortFilter').value;
    const search = document.getElementById('searchInput').value;
    
    if (category && category !== 'all') params.append('category', category);
    if (stock && stock !== 'all') params.append('stock', stock);
    if (status && status !== 'all') params.append('status', status);
    if (sort && sort !== 'name_asc') params.append('sort', sort);
    if (search) params.append('search', search);
    
    return params.toString();
}

function renderProductsTable() {
    const tbody = document.getElementById('productsTableBody');
    
    if (currentProducts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-row">
                    <i class="fas fa-box-open fa-2x"></i>
                    <p>No se encontraron productos</p>
                    <button class="btn btn-primary" onclick="showAddProductModal()">
                        <i class="fas fa-plus"></i> Agregar Primer Producto
                    </button>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = currentProducts.map(product => `
        <tr>
            <td>
                <input type="checkbox" class="select-product" value="${product.id_producto}" 
                       ${selectedProducts.includes(product.id_producto) ? 'checked' : ''}>
            </td>
            <td>#${product.id_producto}</td>
            <td>
                <div class="product-cell">
                    <div class="product-image">
                        ${product.imagen_url ? 
                            `<img src="${product.imagen_url}" alt="${product.nombre}">` : 
                            `<i class="fas fa-box"></i>`}
                    </div>
                    <div class="product-info">
                        <h4>${product.nombre}</h4>
                        <p>${product.marca || 'Sin marca'}</p>
                    </div>
                </div>
            </td>
            <td>
                <span class="category-badge">${getCategoryLabel(product.categoria)}</span>
            </td>
            <td>
                <span class="stock-badge ${getStockClass(product.stock, product.stock_minimo)}">
                    ${product.stock} unidades
                </span>
            </td>
            <td>
                <strong>$${product.precio.toFixed(2)}</strong>
            </td>
            <td>
                <span class="status-badge status-${product.activo ? 'active' : 'inactive'}">
                    ${product.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                ${formatDate(product.updated_at)}
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-view" onclick="viewProduct(${product.id_producto})" 
                            title="Ver detalles">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-action btn-edit" onclick="editProduct(${product.id_producto})" 
                            title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action btn-delete" onclick="confirmDelete(${product.id_producto})" 
                            title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
    
    // Configurar eventos de checkboxes
    document.querySelectorAll('.select-product').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            updateSelectedProducts();
        });
    });
}

function getCategoryLabel(category) {
    const categories = {
        'alimento': 'Alimento',
        'medicamento': 'Medicamento',
        'accesorio': 'Accesorio',
        'juguete': 'Juguete',
        'higiene': 'Higiene',
        'otros': 'Otros'
    };
    return categories[category] || category;
}

function getStockClass(stock, minStock) {
    if (stock === 0) return 'stock-out';
    if (stock <= minStock) return 'stock-low';
    if (stock <= minStock * 2) return 'stock-medium';
    return 'stock-high';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// ============================================
// 3. ESTADÍSTICAS Y PAGINACIÓN
// ============================================

function updateStats(stats) {
    document.getElementById('totalProducts').textContent = stats.total || 0;
    document.getElementById('totalValue').textContent = `$${(stats.totalValue || 0).toFixed(2)}`;
    document.getElementById('lowStock').textContent = stats.lowStock || 0;
    document.getElementById('topSellers').textContent = stats.topSellers || 0;
}

function updatePagination() {
    const pagination = document.getElementById('pagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = '';
    
    // Botón anterior
    html += `
        <button ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Números de página
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            html += `<button class="active">${i}</button>`;
        } else {
            html += `<button onclick="changePage(${i})">${i}</button>`;
        }
    }
    
    // Botón siguiente
    html += `
        <button ${currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    pagination.innerHTML = html;
}

window.changePage = function(page) {
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    loadProducts();
};

// ============================================
// 4. GESTIÓN DE PRODUCTOS
// ============================================

window.showAddProductModal = function() {
    const modal = document.getElementById('productModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('productForm');
    
    title.textContent = 'Nuevo Producto';
    form.reset();
    document.getElementById('productId').value = '';
    document.getElementById('productActive').checked = true;
    
    modal.classList.add('active');
};

window.editProduct = async function(productId) {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const product = data.product;
            const modal = document.getElementById('productModal');
            const title = document.getElementById('modalTitle');
            
            title.textContent = 'Editar Producto';
            
            // Llenar formulario
            document.getElementById('productId').value = product.id_producto;
            document.getElementById('productName').value = product.nombre;
            document.getElementById('productSku').value = product.sku || '';
            document.getElementById('productCategory').value = product.categoria;
            document.getElementById('productPrice').value = product.precio;
            document.getElementById('productStock').value = product.stock;
            document.getElementById('productMinStock').value = product.stock_minimo || 5;
            document.getElementById('productBrand').value = product.marca || '';
            document.getElementById('productAnimal').value = product.para || 'all';
            document.getElementById('productDescription').value = product.descripcion || '';
            document.getElementById('productImage').value = product.imagen_url || '';
            document.getElementById('productActive').checked = product.activo;
            
            modal.classList.add('active');
        } else {
            throw new Error(data.message || 'Error al cargar producto');
        }
        
    } catch (error) {
        console.error('❌ Error cargando producto:', error);
        showError('Error al cargar producto: ' + error.message);
    }
};

window.viewProduct = function(productId) {
    // Redirigir a la página de vista detallada
    window.location.href = `admin-producto-detalle.html?id=${productId}`;
};

// ============================================
// 5. GUARDAR PRODUCTO
// ============================================

document.getElementById('saveProductBtn')?.addEventListener('click', async function() {
    const form = document.getElementById('productForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const productData = {
        nombre: document.getElementById('productName').value,
        sku: document.getElementById('productSku').value,
        categoria: document.getElementById('productCategory').value,
        precio: parseFloat(document.getElementById('productPrice').value),
        stock: parseInt(document.getElementById('productStock').value),
        stock_minimo: parseInt(document.getElementById('productMinStock').value) || 5,
        marca: document.getElementById('productBrand').value,
        para: document.getElementById('productAnimal').value,
        descripcion: document.getElementById('productDescription').value,
        imagen_url: document.getElementById('productImage').value,
        activo: document.getElementById('productActive').checked
    };
    
    const productId = document.getElementById('productId').value;
    const isEdit = !!productId;
    
    try {
        const token = localStorage.getItem('adminToken');
        const url = isEdit ? 
            `${API_BASE_URL}/admin/products/${productId}` : 
            `${API_BASE_URL}/admin/products`;
        
        const response = await fetch(url, {
            method: isEdit ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(productData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess(isEdit ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente');
            
            // Cerrar modal y recargar productos
            document.getElementById('productModal').classList.remove('active');
            loadProducts();
            
        } else {
            throw new Error(data.message || 'Error al guardar producto');
        }
        
    } catch (error) {
        console.error('❌ Error guardando producto:', error);
        showError('Error al guardar producto: ' + error.message);
    }
});

// ============================================
// 6. ELIMINAR PRODUCTOS
// ============================================

window.confirmDelete = function(productId) {
    const modal = document.getElementById('confirmModal');
    const message = document.getElementById('confirmMessage');
    
    message.textContent = `¿Estás seguro de que quieres eliminar este producto? Esta acción no se puede deshacer.`;
    
    modal.classList.add('active');
    
    document.getElementById('confirmActionBtn').onclick = function() {
        deleteProduct(productId);
    };
};

async function deleteProduct(productId) {
    try {
        const token = localStorage.getItem('adminToken');
        
        const response = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess('Producto eliminado exitosamente');
            document.getElementById('confirmModal').classList.remove('active');
            loadProducts();
        } else {
            throw new Error(data.message || 'Error al eliminar producto');
        }
        
    } catch (error) {
        console.error('❌ Error eliminando producto:', error);
        showError('Error al eliminar producto: ' + error.message);
    }
}

// ============================================
// 7. SELECCIÓN MÚLTIPLE
// ============================================

function updateSelectedProducts() {
    selectedProducts = Array.from(document.querySelectorAll('.select-product:checked'))
        .map(checkbox => parseInt(checkbox.value));
    
    const deleteBtn = document.getElementById('deleteSelectedBtn');
    const selectAll = document.getElementById('selectAll');
    
    if (selectedProducts.length > 0) {
        deleteBtn.style.display = 'inline-flex';
    } else {
        deleteBtn.style.display = 'none';
    }
    
    // Actualizar checkbox "Seleccionar todos"
    const allCheckboxes = document.querySelectorAll('.select-product');
    selectAll.checked = allCheckboxes.length > 0 && 
                        selectedProducts.length === allCheckboxes.length &&
                        selectedProducts.length > 0;
}

document.getElementById('selectAll')?.addEventListener('change', function() {
    const checkboxes = document.querySelectorAll('.select-product');
    checkboxes.forEach(checkbox => {
        checkbox.checked = this.checked;
    });
    updateSelectedProducts();
});

document.getElementById('deleteSelectedBtn')?.addEventListener('click', function() {
    if (selectedProducts.length === 0) return;
    
    const modal = document.getElementById('confirmModal');
    const message = document.getElementById('confirmMessage');
    
    message.textContent = `¿Estás seguro de que quieres eliminar ${selectedProducts.length} producto(s) seleccionado(s)?`;
    
    modal.classList.add('active');
    
    document.getElementById('confirmActionBtn').onclick = async function() {
        try {
            const token = localStorage.getItem('adminToken');
            
            const response = await fetch(`${API_BASE_URL}/admin/products/bulk`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ productIds: selectedProducts })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showSuccess(`${selectedProducts.length} producto(s) eliminado(s) exitosamente`);
                document.getElementById('confirmModal').classList.remove('active');
                selectedProducts = [];
                loadProducts();
            } else {
                throw new Error(data.message || 'Error al eliminar productos');
            }
            
        } catch (error) {
            console.error('❌ Error eliminando productos:', error);
            showError('Error al eliminar productos: ' + error.message);
        }
    };
});

// ============================================
// 8. FILTROS Y BÚSQUEDA
// ============================================

function setupEventListeners() {
    // Filtros
    document.getElementById('categoryFilter')?.addEventListener('change', loadProducts);
    document.getElementById('stockFilter')?.addEventListener('change', loadProducts);
    document.getElementById('statusFilter')?.addEventListener('change', loadProducts);
    document.getElementById('sortFilter')?.addEventListener('change', loadProducts);
    
    // Búsqueda
    document.getElementById('searchBtn')?.addEventListener('click', function() {
        currentPage = 1;
        loadProducts();
    });
    
    document.getElementById('searchInput')?.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            currentPage = 1;
            loadProducts();
        }
    });
    
    // Modal
    document.querySelectorAll('.close-modal, .close-modal').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').classList.remove('active');
        });
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });
    
    document.getElementById('cancelProductBtn')?.addEventListener('click', function() {
        document.getElementById('productModal').classList.remove('active');
    });
    
    document.getElementById('cancelConfirmBtn')?.addEventListener('click', function() {
        document.getElementById('confirmModal').classList.remove('active');
    });
    
    // Acciones rápidas
    document.getElementById('addProductBtn')?.addEventListener('click', showAddProductModal);
    document.getElementById('quickAddProduct')?.addEventListener('click', showAddProductModal);
    
    document.getElementById('quickLowStock')?.addEventListener('click', function() {
        document.getElementById('stockFilter').value = 'low';
        loadProducts();
    });
}

// ============================================
// 9. IMPORTAR/EXPORTAR
// ============================================

document.getElementById('importProductsBtn')?.addEventListener('click', function() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    
    input.onchange = async function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const formData = new FormData();
            formData.append('file', file);
            
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`${API_BASE_URL}/admin/products/import`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            const data = await response.json();
            
            if (data.success) {
                showSuccess(`${data.count} productos importados exitosamente`);
                loadProducts();
            } else {
                throw new Error(data.message || 'Error al importar productos');
            }
            
        } catch (error) {
            console.error('❌ Error importando productos:', error);
            showError('Error al importar productos: ' + error.message);
        }
    };
    
    input.click();
});

document.getElementById('exportProductsBtn')?.addEventListener('click', async function() {
    try {
        const token = localStorage.getItem('adminToken');
        const filters = getCurrentFilters();
        
        const response = await fetch(`${API_BASE_URL}/admin/products/export?${filters}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) throw new Error('Error al exportar');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `productos_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
    } catch (error) {
        console.error('❌ Error exportando productos:', error);
        showError('Error al exportar productos');
    }
});

// ============================================
// 10. FUNCIONES AUXILIARES
// ============================================

function showLoading(show) {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;
    
    if (show) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="loading-row">
                    <div class="loading-spinner">
                        <i class="fas fa-spinner fa-spin"></i> Cargando productos...
                    </div>
                </td>
            </tr>
        `;
    }
}

function showSuccess(message) {
    // Crear notificación de éxito
    const notification = document.createElement('div');
    notification.className = 'notification success';
    notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        animation: slideInRight 0.3s ease, fadeOut 0.3s ease 3s forwards;
        display: flex;
        align-items: center;
        gap: 10px;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3000);
}

function showError(message) {
    // Crear notificación de error
    const notification = document.createElement('div');
    notification.className = 'notification error';
    notification.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #f44336;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        animation: slideInRight 0.3s ease;
        display: flex;
        align-items: center;
        gap: 10px;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 5000);
}

// ============================================
// 11. INICIALIZACIÓN DE ESTILOS DINÁMICOS
// ============================================

// Agregar estilos para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes fadeOut {
        to { opacity: 0; }
    }
    
    .empty-row {
        text-align: center;
        padding: 50px !important;
    }
    
    .empty-row i {
        color: #999;
        margin-bottom: 15px;
    }
    
    .empty-row p {
        color: #666;
        margin-bottom: 20px;
    }
    
    .category-badge {
        padding: 5px 10px;
        background: #e3f2fd;
        color: #1976d2;
        border-radius: 15px;
        font-size: 0.85rem;
        font-weight: 500;
    }
`;
document.head.appendChild(style);

console.log('✅ admin-productos.js cargado correctamente');

// Hacer funciones disponibles globalmente
window.adminProducts = {
    loadProducts,
    showAddProductModal,
    editProduct,
    deleteProduct
};