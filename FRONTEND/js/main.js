// Funciones generales para todas las páginas
import { checkAuth, updateUIForLoggedInUser } from './auth.js';
import { updateCartCounter } from './cart.js';

// Inicialización general
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar autenticación y actualizar UI
    await initializeAuth();
    
    // Inicializar buscador
    initializeSearch();
    
    // Inicializar carrito
    await initializeCart();
    
    // Inicializar efectos visuales
    initializeVisualEffects();
    
    // Inicializar navegación
    initializeNavigation();
});

// Inicializar autenticación
async function initializeAuth() {
    try {
        const user = await checkAuth();
        if (user) {
            updateUIForLoggedInUser(user);
        }
    } catch (error) {
        console.error('Error inicializando autenticación:', error);
    }
}

// Inicializar buscador
function initializeSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

// Realizar búsqueda
function performSearch() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    
    const query = searchInput.value.trim();
    if (query) {
        // Guardar la búsqueda en localStorage
        saveSearchHistory(query);
        
        // Redirigir a productos con la búsqueda
        window.location.href = `productos.html?search=${encodeURIComponent(query)}`;
    }
}

// Guardar historial de búsqueda
function saveSearchHistory(query) {
    let history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    history.unshift(query);
    history = [...new Set(history)].slice(0, 5); // Máximo 5 elementos únicos
    localStorage.setItem('searchHistory', JSON.stringify(history));
}

// Inicializar carrito
async function initializeCart() {
    try {
        await updateCartCounter();
        
        // Actualizar contador cada 30 segundos
        setInterval(async () => {
            await updateCartCounter();
        }, 30000);
    } catch (error) {
        console.error('Error inicializando carrito:', error);
    }
}

// Inicializar efectos visuales
function initializeVisualEffects() {
    // Efecto de scroll suave para enlaces internos
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Efecto de aparición en elementos al hacer scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Observar elementos con clase 'animate-on-scroll'
    document.querySelectorAll('.animate-on-scroll').forEach(el => {
        observer.observe(el);
    });
    
    // Animación para botones
    initializeButtonEffects();
}

// Efectos para botones
function initializeButtonEffects() {
    document.querySelectorAll('.btn').forEach(button => {
        // Efecto ripple
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.7);
                transform: scale(0);
                animation: ripple-animation 0.6s linear;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                pointer-events: none;
            `;
            
            this.appendChild(ripple);
            
            // Remover el elemento después de la animación
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
    });
}

// Inicializar navegación
function initializeNavigation() {
    // Marcar elemento activo en navegación
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-menu a').forEach(link => {
        const linkPage = link.getAttribute('href');
        if (linkPage === currentPage || 
            (currentPage === '' && linkPage === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
    
    // Menú móvil
    initializeMobileMenu();
}

// Menú móvil
function initializeMobileMenu() {
    const navMenu = document.querySelector('.nav-menu');
    if (!navMenu) return;
    
    // Crear botón de menú móvil si no existe
    if (window.innerWidth <= 767 && !document.querySelector('.mobile-menu-btn')) {
        const mobileBtn = document.createElement('button');
        mobileBtn.className = 'mobile-menu-btn';
        mobileBtn.innerHTML = '<i class="fas fa-bars"></i>';
        mobileBtn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 1001;
            background: #3498db;
            color: white;
            width: 60px;
            height: 60px;
            border-radius: 50%;
            border: none;
            font-size: 1.5rem;
            box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
        `;
        
        document.body.appendChild(mobileBtn);
        
        let isOpen = false;
        mobileBtn.addEventListener('click', function() {
            isOpen = !isOpen;
            if (isOpen) {
                navMenu.style.display = 'flex';
                navMenu.style.flexDirection = 'column';
                navMenu.style.position = 'fixed';
                navMenu.style.bottom = '90px';
                navMenu.style.right = '20px';
                navMenu.style.background = 'white';
                navMenu.style.borderRadius = '10px';
                navMenu.style.boxShadow = '0 5px 20px rgba(0,0,0,0.2)';
                navMenu.style.zIndex = '1000';
                mobileBtn.innerHTML = '<i class="fas fa-times"></i>';
            } else {
                navMenu.style.display = '';
                mobileBtn.innerHTML = '<i class="fas fa-bars"></i>';
            }
        });
        
        // Cerrar menú al hacer clic fuera
        document.addEventListener('click', function(e) {
            if (isOpen && !navMenu.contains(e.target) && !mobileBtn.contains(e.target)) {
                navMenu.style.display = '';
                mobileBtn.innerHTML = '<i class="fas fa-bars"></i>';
                isOpen = false;
            }
        });
    }
}

// Formatear precios
export function formatPrice(price) {
    return new Intl.NumberFormat('es-PA', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2
    }).format(price);
}

// Validar email
export function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Validar teléfono (Panamá)
export function validatePhone(phone) {
    const re = /^[+]?[\d\s\-\(\)]{8,20}$/;
    return re.test(phone);
}

// Mostrar notificación
export function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        animation: slideIn 0.3s ease;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
    `;
    
    if (type === 'success') {
        notification.style.background = '#2ecc71';
    } else if (type === 'error') {
        notification.style.background = '#e74c3c';
    } else if (type === 'warning') {
        notification.style.background = '#f39c12';
    } else {
        notification.style.background = '#3498db';
    }
    
    document.body.appendChild(notification);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// Animación para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    @keyframes ripple-animation {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    .animate-on-scroll {
        opacity: 0;
        transform: translateY(30px);
        transition: opacity 0.6s ease, transform 0.6s ease;
    }
    
    .animate-on-scroll.visible {
        opacity: 1;
        transform: translateY(0);
    }
`;
document.head.appendChild(style);