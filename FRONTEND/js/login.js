// JavaScript específico para login.html
document.addEventListener('DOMContentLoaded', function () {
    initializeLoginForm();
    setupSocialLogin();
    setupForgotPassword();
    checkURLParams();
    restoreRememberedData();
});

// ===============================
// Inicializar formulario de login
// ===============================
function initializeLoginForm() {
    const form = document.getElementById('loginForm');
    const messageDiv = document.getElementById('authMessage');

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Resetear mensajes
        messageDiv.className = 'auth-message';
        messageDiv.textContent = '';
        clearErrors();

        // Obtener datos
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        // Validaciones
        if (!username) {
            showError('username', 'Por favor ingresa tu usuario o email');
            return;
        }

        if (!password) {
            showError('password', 'Por favor ingresa tu contraseña');
            return;
        }

        showMessage('Verificando credenciales...', 'info');
        disableForm(true);

        try {
            const response = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    usuario: username,
                    contrasena: password
                })
            });

            const data = await response.json();

            if (data.success) {
                // ✅ GUARDAR TOKEN JWT - ESTO ES CRÍTICO
                localStorage.setItem('token', data.token);
                console.log('✅ Token guardado:', data.token);
                
                // Recordar usuario
                if (rememberMe) {
                    localStorage.setItem('rememberedUser', username);
                } else {
                    localStorage.removeItem('rememberedUser');
                }

                showMessage('¡Inicio de sesión exitoso! Redirigiendo...', 'success');

                setTimeout(() => {
                    const params = new URLSearchParams(window.location.search);
                    const redirect = params.get('redirect') || 'index.html';
                    window.location.href = redirect;
                }, 1500);
            } else {
                showMessage(data.error || 'Credenciales incorrectas', 'error');
                disableForm(false);
            }
        } catch (error) {
            console.error(error);
            showMessage('Error de conexión con el servidor', 'error');
            disableForm(false);
        }
    });
}

// ===============================
// Login social (simulado)
// ===============================
function setupSocialLogin() {
    document.querySelectorAll('.social-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const provider = this.classList.contains('google') ? 'Google' : 'Facebook';

            showMessage(`Conectando con ${provider}...`, 'info');

            this.disabled = true;
            this.classList.add('loading');

            setTimeout(() => {
                showMessage(`¡Bienvenido con ${provider}!`, 'success');
                window.location.href = 'index.html';
            }, 1500);
        });
    });
}

// ===============================
// Olvidé contraseña
// ===============================
function setupForgotPassword() {
    const forgotLink = document.getElementById('forgotPassword');

    forgotLink.addEventListener('click', function (e) {
        e.preventDefault();
        showMessage(
            'Recuperación de contraseña aún no disponible. Contacta al administrador.',
            'info'
        );
    });
}

// ===============================
// Leer parámetros URL
// ===============================
function checkURLParams() {
    const params = new URLSearchParams(window.location.search);

    if (params.get('registered') === 'true') {
        showMessage('Registro exitoso. Ahora puedes iniciar sesión.', 'success');
    }
}

// ===============================
// Recordar usuario
// ===============================
function restoreRememberedData() {
    const rememberedUser = localStorage.getItem('rememberedUser');

    if (rememberedUser) {
        document.getElementById('username').value = rememberedUser;
        document.getElementById('rememberMe').checked = true;
    }
}

// ===============================
// Funciones auxiliares
// ===============================
function showMessage(message, type) {
    const messageDiv = document.getElementById('authMessage');
    messageDiv.textContent = message;
    messageDiv.className = `auth-message ${type}`;
}

function showError(inputId, message) {
    document.getElementById(`${inputId}Error`).textContent = message;
}

function clearErrors() {
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
}

function disableForm(disabled) {
    document.querySelectorAll('#loginForm input, #loginForm button')
        .forEach(el => el.disabled = disabled);
}

// ===============================
// Cuentas demo (HTML onclick)
// ===============================
function fillCredentials(user, pass) {
    document.getElementById('username').value = user;
    document.getElementById('password').value = pass;
}

// ===============================
// BONUS: Función para cerrar sesión
// ===============================
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('rememberedUser');
    window.location.href = 'login.html';
    console.log('🚪 Sesión cerrada');
}