// JavaScript específico para servicios.html
document.addEventListener('DOMContentLoaded', function() {
    loadServices();
    setupServiceFilters();
    setupSearch();
    updateCartCount();
    checkAuth();
});

// Cargar servicios
async function loadServices() {
    try {
        const response = await fetch('http://localhost:3000/api/services');
        const services = await response.json();
        
        const container = document.getElementById('serviceCards');
        container.innerHTML = services.map(service => `
            <div class="service-card" data-category="${service.categoria.toLowerCase()}">
                ${service.categoria.toLowerCase() === 'emergencia' ? 
                    `<div class="emergency-badge">EMERGENCIA</div>` : ''}
                
                <div class="service-header">
                    <i class="fas ${service.icono || 'fa-stethoscope'}"></i>
                    <h3>${service.nombre}</h3>
                    <div class="service-price">$${service.precio.toFixed(2)}</div>
                </div>
                
                <div class="service-body">
                    <p>${service.descripcion || ''}</p>
                    
                    <div class="service-duration">
                        <i class="fas fa-clock"></i>
                        <span>Duración: ${service.duracion_minutos} minutos</span>
                    </div>
                    
                    ${service.incluye ? `
                        <div class="service-features">
                            <strong>Incluye:</strong>
                            <p>${service.incluye}</p>
                        </div>
                    ` : ''}
                    
                    ${service.recomendaciones ? `
                        <div class="service-features">
                            <strong>Recomendaciones:</strong>
                            <p>${service.recomendaciones}</p>
                        </div>
                    ` : ''}
                </div>
                
                <div class="service-footer">
                    <a href="citas.html?service=${service.id_servicio}" class="btn">
                        <i class="fas fa-calendar-plus"></i> Agendar
                    </a>
                    <button class="btn btn-outline more-info" data-id="${service.id_servicio}">
                        <i class="fas fa-info-circle"></i> Más Info
                    </button>
                </div>
            </div>
        `).join('');
        
        // Agregar eventos a botones de más info
        document.querySelectorAll('.more-info').forEach(btn => {
            btn.addEventListener('click', function() {
                showServiceDetails(this.dataset.id);
            });
        });
    } catch (error) {
        console.error('Error cargando servicios:', error);
        document.getElementById('serviceCards').innerHTML = `
            <div style="text-align: center; padding: 40px; grid-column: 1/-1;">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #e74c3c;"></i>
                <h3>Error al cargar servicios</h3>
                <p>No se pudieron cargar los servicios. Por favor, intenta nuevamente.</p>
                <button class="btn" onclick="loadServices()">Reintentar</button>
            </div>
        `;
    }
}

// Configurar filtros
function setupServiceFilters() {
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            const category = this.dataset.category;
            filterServices(category);
        });
    });
}

// Filtrar servicios
function filterServices(category) {
    const services = document.querySelectorAll('.service-card');
    services.forEach(service => {
        if (category === 'all' || service.dataset.category === category) {
            service.style.display = 'block';
            setTimeout(() => {
                service.style.opacity = '1';
                service.style.transform = 'translateY(0)';
            }, 100);
        } else {
            service.style.opacity = '0';
            service.style.transform = 'translateY(20px)';
            setTimeout(() => {
                service.style.display = 'none';
            }, 300);
        }
    });
}

// Mostrar detalles del servicio
function showServiceDetails(serviceId) {
    // En un sistema real, aquí podrías mostrar un modal con más detalles
    alert(`Mostrando detalles del servicio ID: ${serviceId}\n\nEsta funcionalidad se implementaría con un modal en un sistema completo.`);
}

// Configurar buscador
function setupSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') performSearch();
        });
    }
}

// Realizar búsqueda
function performSearch() {
    const query = document.getElementById('searchInput').value;
    if (query.trim()) {
        window.location.href = `productos.html?search=${encodeURIComponent(query)}`;
    }
}

// Actualizar contador del carrito
async function updateCartCount() {
    try {
        const response = await fetch('http://localhost:3000/api/cart/count', {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('cartCount').textContent = data.count;
        }
    } catch (error) {
        console.log('Error al cargar carrito:', error);
    }
}

// Verificar autenticación
async function checkAuth() {
    try {
        const response = await fetch('http://localhost:3000/api/auth/check', {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.loggedIn) {
            updateUserMenu(data.user);
        }
    } catch (error) {
        console.error('Error verificando autenticación:', error);
    }
}

// Actualizar menú de usuario
function updateUserMenu(user) {
    const userActions = document.getElementById('userActions');
    userActions.innerHTML = `
        <a href="carrito.html" class="cart-icon">
            <i class="fas fa-shopping-cart"></i>
            <span id="cartCount">0</span>
        </a>
        <div class="user-dropdown">
            <button class="user-btn">
                <i class="fas fa-user-circle"></i>
                <span>${user.nombre}</span>
            </button>
            <div class="dropdown-menu">
                <a href="citas.html"><i class="fas fa-calendar"></i> Mis Citas</a>
                <a href="carrito.html"><i class="fas fa-shopping-cart"></i> Carrito</a>
                <hr>
                <a href="#" id="logoutBtn"><i class="fas fa-sign-out-alt"></i> Cerrar Sesión</a>
            </div>
        </div>
    `;
    
    document.getElementById('logoutBtn').addEventListener('click', async function(e) {
        e.preventDefault();
        await fetch('http://localhost:3000/api/auth/logout', {
            credentials: 'include'
        });
        window.location.reload();
    });
}