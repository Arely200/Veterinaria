import { login, register, logout, checkAuth } from './api.js';

// Verificar si el usuario está autenticado
export async function checkUserAuth() {
    const auth = await checkAuth();
    if (auth.loggedIn) {
        updateUIForLoggedInUser(auth.user);
        return auth.user;
    }
    return null;
}

// Actualizar la UI cuando el usuario inicia sesión
export function updateUIForLoggedInUser(user) {
    const userActions = document.getElementById('userActions');
    if (userActions) {
        userActions.innerHTML = `
            <div class="user-dropdown">
                <button class="user-btn">
                    <i class="fas fa-user-circle"></i>
                    <span>${user.nombre}</span>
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
        
        document.getElementById('logoutBtn').addEventListener('click', async (e) => {
            e.preventDefault();
            await logout();
            window.location.reload();
        });
    }
}

// Manejar formulario de login
export function setupLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            const result = await login(username, password);
            
            if (result.success) {
                alert('¡Inicio de sesión exitoso!');
                window.location.href = 'index.html';
            } else {
                alert('Error: ' + (result.message || result.error));
            }
        });
    }
}

// Manejar formulario de registro
export function setupRegisterForm() {
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const userData = {
                nombre: document.getElementById('nombre').value,
                apellido: document.getElementById('apellido').value,
                correo: document.getElementById('correo').value,
                usuario: document.getElementById('usuario').value,
                contrasena: document.getElementById('contrasena').value,
                telefono: document.getElementById('telefono').value,
                direccion: document.getElementById('direccion').value
            };
            
            const result = await register(userData);
            
            if (result.success) {
                alert('¡Registro exitoso! Ahora puedes iniciar sesión.');
                window.location.href = 'login.html';
            } else {
                alert('Error: ' + (result.message || result.error));
            }
        });
    }
}

// Proteger rutas que requieren autenticación
export async function requireAuth(redirectTo = 'login.html') {
    const user = await checkUserAuth();
    if (!user) {
        window.location.href = redirectTo;
        return null;
    }
    return user;
}