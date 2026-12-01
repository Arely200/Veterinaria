// ============================================
// SISTEMA DE CONTACTO - VETERINARIA AE
// ============================================

const API_BASE_URL = 'http://localhost:3000';

document.addEventListener('DOMContentLoaded', function() {
    console.log('📞 Sistema de contacto inicializando...');
    
    // Inicializar mapa
    initMap();
    
    // Configurar formulario
    setupContactForm();
    
    // Configurar búsqueda
    setupSearch();
    
    // Actualizar carrito
    updateCartCount();
    
    // Verificar autenticación
    checkAuth();
    
    console.log('✅ Sistema de contacto listo');
});

// ================= MAPA =================

function initMap() {
    try {
        // Coordenadas de Ciudad de Panamá (ejemplo)
        const panamaCoords = [8.994, -79.520];
        
        // Crear mapa
        const map = L.map('map').setView(panamaCoords, 15);
        
        // Agregar tiles de OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(map);
        
        // Agregar marcador
        const marker = L.marker(panamaCoords).addTo(map);
        marker.bindPopup(`
            <div style="padding: 10px;">
                <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Veterinaria AE</h3>
                <p style="margin: 0; color: #555;">
                    <strong>Dirección:</strong> Calle Principal #123<br>
                    <strong>Horario:</strong> Lunes a Viernes 8AM-8PM<br>
                    <strong>Teléfono:</strong> (507) 200-0000
                </p>
            </div>
        `).openPopup();
        
        // Agregar círculo de área de servicio
        L.circle(panamaCoords, {
            color: '#3498db',
            fillColor: '#3498db',
            fillOpacity: 0.1,
            radius: 2000 // 2km
        }).addTo(map).bindPopup('Área de servicio de emergencias');
        
        console.log('✅ Mapa inicializado correctamente');
        
    } catch (error) {
        console.error('❌ Error inicializando mapa:', error);
        document.getElementById('map').innerHTML = `
            <div style="height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #f8f9fa; color: #666;">
                <i class="fas fa-map-marked-alt" style="font-size: 3rem; margin-bottom: 15px; color: #3498db;"></i>
                <h3>Ubicación de Veterinaria AE</h3>
                <p>Calle Principal #123, Ciudad de Panamá</p>
                <a href="https://maps.google.com/?q=Calle+Principal+123+Ciudad+de+Panamá" 
                   target="_blank" 
                   style="background: #3498db; color: white; padding: 10px 20px; border-radius: 5px; text-decoration: none; margin-top: 15px;">
                    <i class="fas fa-external-link-alt"></i> Ver en Google Maps
                </a>
            </div>
        `;
    }
}

// ================= FORMULARIO DE CONTACTO =================

function setupContactForm() {
    const form = document.getElementById('contactForm');
    const submitBtn = document.getElementById('submitBtn');
    
    if (!form) return;
    
    form.addEventListener('submit', handleContactSubmit);
    
    // Validación en tiempo real
    const inputs = form.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateField(this);
        });
        
        input.addEventListener('input', function() {
            clearFieldError(this);
        });
    });
    
    console.log('✅ Formulario de contacto configurado');
}

function validateField(field) {
    const value = field.value.trim();
    const fieldName = field.getAttribute('name');
    let isValid = true;
    let errorMessage = '';
    
    // Limpiar error anterior
    clearFieldError(field);
    
    // Validaciones específicas
    if (field.required && !value) {
        isValid = false;
        errorMessage = 'Este campo es requerido';
    }
    
    if (fieldName === 'email' && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            isValid = false;
            errorMessage = 'Correo electrónico inválido';
        }
    }
    
    if (fieldName === 'telefono' && value) {
        const phoneRegex = /^[\+]?[0-9\s\-\(\)]+$/;
        if (!phoneRegex.test(value)) {
            isValid = false;
            errorMessage = 'Número de teléfono inválido';
        }
    }
    
    if (!isValid) {
        showFieldError(field, errorMessage);
    }
    
    return isValid;
}

function showFieldError(field, message) {
    // Crear elemento de error
    const errorElement = document.createElement('div');
    errorElement.className = 'field-error';
    errorElement.textContent = message;
    errorElement.style.cssText = `
        color: #e74c3c;
        font-size: 0.85rem;
        margin-top: 5px;
        display: flex;
        align-items: center;
        gap: 5px;
    `;
    
    // Insertar después del campo
    field.parentNode.appendChild(errorElement);
    
    // Resaltar campo
    field.style.borderColor = '#e74c3c';
    field.style.boxShadow = '0 0 0 3px rgba(231, 76, 60, 0.1)';
}

function clearFieldError(field) {
    // Remover mensaje de error
    const errorElement = field.parentNode.querySelector('.field-error');
    if (errorElement) {
        errorElement.remove();
    }
    
    // Restaurar estilos
    field.style.borderColor = '#ddd';
    field.style.boxShadow = 'none';
}

async function handleContactSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    const submitBtn = form.querySelector('#submitBtn');
    const originalText = submitBtn.innerHTML;
    
    // Validar todos los campos
    let isValid = true;
    const requiredFields = form.querySelectorAll('[required]');
    
    requiredFields.forEach(field => {
        if (!validateField(field)) {
            isValid = false;
            field.focus();
        }
    });
    
    if (!isValid) {
        showNotification('error', 'Por favor completa todos los campos requeridos');
        return;
    }
    
    // Obtener datos del formulario
    const formData = {
        nombre: document.getElementById('nombre').value.trim(),
        email: document.getElementById('email').value.trim(),
        telefono: document.getElementById('telefono').value.trim(),
        mascota: document.getElementById('mascota').value.trim(),
        asunto: document.getElementById('asunto').value,
        mensaje: document.getElementById('mensaje').value.trim(),
        newsletter: document.getElementById('newsletter').checked,
        fecha: new Date().toISOString()
    };
    
    console.log('📤 Enviando mensaje de contacto:', formData);
    
    try {
        // Cambiar estado del botón
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
        submitBtn.disabled = true;
        
        // Enviar al servidor
        const response = await fetch(`${API_BASE_URL}/api/contact`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (response.ok) {
            // Éxito
            showNotification('success', '¡Mensaje enviado exitosamente! Te contactaremos pronto.');
            
            // Resetear formulario
            form.reset();
            
            // Opcional: Enviar a Google Sheets o email
            await sendToGoogleSheets(formData);
            
        } else {
            throw new Error('Error en el servidor');
        }
        
    } catch (error) {
        console.error('❌ Error enviando mensaje:', error);
        
        // Mostrar notificación de error
        showNotification('error', 'Error al enviar el mensaje. Por favor intenta nuevamente.');
        
        // Guardar en localStorage como backup
        saveContactBackup(formData);
        
    } finally {
        // Restaurar botón
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Función para enviar a Google Sheets (opcional)
async function sendToGoogleSheets(data) {
    try {
        // URL de Google Apps Script
        const scriptURL = 'https://script.google.com/macros/s/AKfycbzT6_4eUJvg6hN7A4Xz8HlRzK7a8oQ3vQ2X5q9H0d/exec';
        
        const response = await fetch(scriptURL, {
            method: 'POST',
            mode: 'no-cors', // Google Script requiere no-cors
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                'nombre': data.nombre,
                'email': data.email,
                'telefono': data.telefono || '',
                'asunto': data.asunto,
                'mensaje': data.mensaje,
                'fecha': new Date().toLocaleString('es-PA')
            })
        });
        
        console.log('✅ Datos enviados a Google Sheets');
        
    } catch (error) {
        console.log('⚠️ No se pudo enviar a Google Sheets:', error.message);
        // No es crítico, solo registro
    }
}

// Guardar en localStorage como backup
function saveContactBackup(data) {
    try {
        // Obtener contactos existentes
        const contacts = JSON.parse(localStorage.getItem('contact_backups') || '[]');
        
        // Agregar nuevo contacto
        contacts.push({
            ...data,
            backupDate: new Date().toISOString()
        });
        
        // Guardar (máximo 50 contactos)
        if (contacts.length > 50) {
            contacts.shift(); // Remover el más antiguo
        }
        
        localStorage.setItem('contact_backups', JSON.stringify(contacts));
        console.log('📦 Contacto guardado en backup local');
        
    } catch (error) {
        console.error('❌ Error guardando backup:', error);
    }
}

// ================= NOTIFICACIONES =================

function showNotification(type, message) {
    // Ocultar notificaciones anteriores
    hideNotifications();
    
    // Mostrar nueva notificación
    const notification = document.getElementById(type === 'success' ? 'successNotification' : 'errorNotification');
    const messageElement = document.getElementById(type === 'success' ? 'successMessage' : 'errorMessage');
    
    if (notification && messageElement) {
        messageElement.textContent = message;
        notification.style.display = 'flex';
        
        // Auto-ocultar después de 5 segundos
        setTimeout(() => {
            notification.style.display = 'none';
        }, 5000);
    } else {
        // Fallback: alerta nativa
        alert(message);
    }
}

function hideNotifications() {
    const success = document.getElementById('successNotification');
    const error = document.getElementById('errorNotification');
    
    if (success) success.style.display = 'none';
    if (error) error.style.display = 'none';
}

// ================= BÚSQUEDA =================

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

function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (query) {
        window.location.href = `productos.html?search=${encodeURIComponent(query)}`;
    }
}

// ================= CARRITO =================

async function updateCartCount() {
    try {
        const token = localStorage.getItem('token');
        
        if (!token) {
            // Usuario no autenticado
            const cart = JSON.parse(localStorage.getItem('guest_cart') || '[]');
            document.getElementById('cartCount').textContent = cart.length;
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/api/cart/count`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            document.getElementById('cartCount').textContent = data.count || 0;
        }
        
    } catch (error) {
        console.log('⚠️ Error actualizando carrito:', error.message);
        // Mantener contador de guest
        const cart = JSON.parse(localStorage.getItem('guest_cart') || '[]');
        document.getElementById('cartCount').textContent = cart.length;
    }
}

// ================= AUTENTICACIÓN =================

async function checkAuth() {
    try {
        const token = localStorage.getItem('token');
        
        if (!token) return;
        
        const response = await fetch(`${API_BASE_URL}/api/auth/check`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            updateUserMenu(data.user);
        }
        
    } catch (error) {
        console.log('⚠️ Error verificando autenticación:', error.message);
    }
}

function updateUserMenu(user) {
    const userActions = document.getElementById('userActions');
    const authButtons = document.getElementById('authButtons');
    
    if (!userActions || !authButtons) return;
    
    authButtons.innerHTML = `
        <div class="user-dropdown">
            <button class="user-btn">
                <i class="fas fa-user-circle"></i>
                <span>${user.nombre.split(' ')[0]}</span>
            </button>
            <div class="dropdown-menu">
                <a href="perfil.html"><i class="fas fa-user"></i> Mi Perfil</a>
                <a href="citas.html"><i class="fas fa-calendar"></i> Mis Citas</a>
                <a href="carrito.html"><i class="fas fa-shopping-cart"></i> Carrito</a>
                <hr>
                <a href="#" id="logoutBtn"><i class="fas fa-sign-out-alt"></i> Cerrar Sesión</a>
            </div>
        </div>
    `;
    
    // Configurar logout
    document.getElementById('logoutBtn').addEventListener('click', async function(e) {
        e.preventDefault();
        await fetch(`${API_BASE_URL}/api/auth/logout`, {
            credentials: 'include'
        });
        localStorage.removeItem('token');
        window.location.reload();
    });
}

// ================= INICIALIZAR ESTILOS DINÁMICOS =================

// Agregar estilos CSS dinámicos
const dynamicStyles = document.createElement('style');
dynamicStyles.textContent = `
    .field-error {
        color: #e74c3c;
        font-size: 0.85rem;
        margin-top: 5px;
        display: flex;
        align-items: center;
        gap: 5px;
    }
    
    .field-error::before {
        content: "⚠️";
    }
    
    .user-dropdown {
        position: relative;
        display: inline-block;
    }
    
    .user-btn {
        background: #3498db;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 500;
    }
    
    .user-btn:hover {
        background: #2980b9;
    }
    
    .dropdown-menu {
        position: absolute;
        top: 100%;
        right: 0;
        background: white;
        min-width: 200px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        border-radius: 5px;
        padding: 10px 0;
        display: none;
        z-index: 100;
    }
    
    .user-dropdown:hover .dropdown-menu {
        display: block;
    }
    
    .dropdown-menu a {
        display: block;
        padding: 10px 20px;
        color: #333;
        text-decoration: none;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .dropdown-menu a:hover {
        background: #f8f9fa;
    }
    
    .dropdown-menu hr {
        margin: 10px 0;
        border: none;
        border-top: 1px solid #eee;
    }
`;
document.head.appendChild(dynamicStyles);

console.log('✅ contacto.js cargado correctamente');