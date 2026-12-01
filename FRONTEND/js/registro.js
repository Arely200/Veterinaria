// JavaScript específico para registro.html
document.addEventListener('DOMContentLoaded', function() {
    initializeRegisterForm();
    setupPasswordValidation();
    setupRealTimeValidation();
    setupTermsLinks();
});

// Inicializar formulario de registro
function initializeRegisterForm() {
    const form = document.getElementById('registerForm');
    const messageDiv = document.getElementById('authMessage');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Resetear mensajes
        messageDiv.className = 'auth-message';
        messageDiv.textContent = '';
        clearErrors();
        
        // Validar formulario
        if (!validateForm()) {
            return;
        }
        
        // Mostrar carga
        showMessage('Creando tu cuenta...', 'info');
        disableForm(true);
        
        try {
            // Obtener datos del formulario
            const formData = {
                nombre: document.getElementById('nombre').value.trim(),
                apellido: document.getElementById('apellido').value.trim() || null,
                correo: document.getElementById('correo').value.trim(),
                usuario: document.getElementById('usuario').value.trim(),
                contrasena: document.getElementById('contrasena').value,
                telefono: document.getElementById('telefono').value.trim() || null,
                direccion: document.getElementById('direccion').value.trim() || null
            };
            
            // Registrar usuario
            const response = await fetch('http://localhost:3000/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Mostrar éxito
                showMessage('¡Cuenta creada exitosamente! Redirigiendo al login...', 'success');
                
                // Redirigir después de 2 segundos
                setTimeout(() => {
                    window.location.href = 'login.html?registered=true';
                }, 2000);
            } else {
                // Mostrar error
                showMessage(data.error || 'Error al crear la cuenta', 'error');
                
                // Mostrar errores específicos
                if (data.error && data.error.includes('usuario') || data.error.includes('correo')) {
                    showError('usuario', 'El usuario o correo ya está registrado');
                    showError('correo', 'El usuario o correo ya está registrado');
                }
            }
        } catch (error) {
            console.error('Error en registro:', error);
            showMessage('Error de conexión con el servidor', 'error');
        } finally {
            disableForm(false);
        }
    });
}

// Configurar validación de contraseña
function setupPasswordValidation() {
    const passwordInput = document.getElementById('contrasena');
    const strengthBar = document.getElementById('strengthBar');
    const strengthText = document.getElementById('strengthText');
    const confirmInput = document.getElementById('confirmarContrasena');
    
    passwordInput.addEventListener('input', function() {
        const password = this.value;
        const strength = calculatePasswordStrength(password);
        
        // Actualizar barra de fuerza
        strengthBar.style.width = strength.percentage + '%';
        strengthBar.style.background = strength.color;
        
        // Actualizar texto
        strengthText.textContent = strength.text;
        strengthText.style.color = strength.color;
        
        // Validar fortaleza mínima
        if (password.length >= 8 && strength.score < 2) {
            showError('contrasena', 'La contraseña debe incluir números y letras');
        } else {
            clearError('contrasena');
        }
        
        // Validar coincidencia si hay texto en confirmación
        if (confirmInput.value) {
            validatePasswordMatch();
        }
    });
    
    // Validar confirmación de contraseña
    confirmInput.addEventListener('input', validatePasswordMatch);
}

// Validar coincidencia de contraseñas
function validatePasswordMatch() {
    const password = document.getElementById('contrasena').value;
    const confirm = document.getElementById('confirmarContrasena').value;
    
    if (confirm && password !== confirm) {
        showError('confirmarContrasena', 'Las contraseñas no coinciden');
        return false;
    } else {
        clearError('confirmarContrasena');
        return true;
    }
}

// Calcular fortaleza de contraseña
function calculatePasswordStrength(password) {
    let score = 0;
    
    // Longitud mínima
    if (password.length >= 8) score++;
    
    // Contiene letras minúsculas y mayúsculas
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    
    // Contiene números
    if (/\d/.test(password)) score++;
    
    // Contiene caracteres especiales
    if (/[^A-Za-z0-9]/.test(password)) score++;
    
    // Determinar fuerza
    const strength = {
        0: { text: 'Muy débil', color: '#e74c3c', percentage: 25 },
        1: { text: 'Débil', color: '#e67e22', percentage: 50 },
        2: { text: 'Regular', color: '#f1c40f', percentage: 75 },
        3: { text: 'Fuerte', color: '#2ecc71', percentage: 90 },
        4: { text: 'Muy fuerte', color: '#27ae60', percentage: 100 }
    };
    
    return {
        score: score,
        ...strength[Math.min(score, 4)]
    };
}

// Configurar validación en tiempo real
function setupRealTimeValidation() {
    // Validar email
    const emailInput = document.getElementById('correo');
    emailInput.addEventListener('blur', function() {
        const email = this.value.trim();
        if (email && !isValidEmail(email)) {
            showError('correo', 'Por favor ingresa un email válido');
        } else {
            clearError('correo');
        }
    });
    
    // Validar teléfono
    const phoneInput = document.getElementById('telefono');
    phoneInput.addEventListener('blur', function() {
        const phone = this.value.trim();
        if (phone && !isValidPhone(phone)) {
            showError('telefono', 'Por favor ingresa un teléfono válido');
        } else {
            clearError('telefono');
        }
    });
    
    // Validar usuario (solo letras, números y guiones bajos)
    const userInput = document.getElementById('usuario');
    userInput.addEventListener('input', function() {
        const user = this.value.trim();
        if (user && !/^[a-zA-Z0-9_]+$/.test(user)) {
            showError('usuario', 'Solo letras, números y guiones bajos (_)');
        } else if (user.length < 3) {
            showError('usuario', 'Mínimo 3 caracteres');
        } else if (user.length > 20) {
            showError('usuario', 'Máximo 20 caracteres');
        } else {
            clearError('usuario');
        }
    });
    
    // Validar nombre y apellido
    const nameInput = document.getElementById('nombre');
    nameInput.addEventListener('blur', function() {
        const name = this.value.trim();
        if (name && !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) {
            showError('nombre', 'Solo letras y espacios');
        } else {
            clearError('nombre');
        }
    });
}

// Configurar enlaces de términos
function setupTermsLinks() {
    document.getElementById('termsLink').addEventListener('click', function(e) {
        e.preventDefault();
        showMessage('Términos y condiciones:\n\n1. Uso responsable del servicio\n2. Confidencialidad de datos\n3. Responsabilidades del usuario\n4. Políticas de cancelación\n5. Propiedad intelectual', 'info');
    });
    
    document.getElementById('privacyLink').addEventListener('click', function(e) {
        e.preventDefault();
        showMessage('Política de privacidad:\n\n• Tus datos están protegidos\n• No compartimos información personal\n• Puedes solicitar eliminación de datos\n• Usamos encriptación SSL\n• Cumplimos con regulaciones', 'info');
    });
}

// Validar formulario completo
function validateForm() {
    let isValid = true;
    
    // Validar campos requeridos
    const requiredFields = ['nombre', 'correo', 'usuario', 'contrasena', 'confirmarContrasena'];
    requiredFields.forEach(field => {
        const input = document.getElementById(field);
        if (!input.value.trim()) {
            showError(field, 'Este campo es requerido');
            isValid = false;
        }
    });
    
    // Validar términos
    if (!document.getElementById('acceptTerms').checked) {
        showError('terms', 'Debes aceptar los términos y condiciones');
        isValid = false;
    }
    
    // Validar email
    const email = document.getElementById('correo').value.trim();
    if (email && !isValidEmail(email)) {
        showError('correo', 'Email inválido');
        isValid = false;
    }
    
    // Validar contraseñas coinciden
    if (!validatePasswordMatch()) {
        isValid = false;
    }
    
    // Validar fortaleza de contraseña
    const password = document.getElementById('contrasena').value;
    if (password.length < 8) {
        showError('contrasena', 'Mínimo 8 caracteres');
        isValid = false;
    }
    
    return isValid;
}

// Validar email
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Validar teléfono
function isValidPhone(phone) {
    const re = /^[\+]?[\d\s\-\(\)]{8,20}$/;
    return re.test(phone);
}

// Mostrar error
function showError(fieldId, message) {
    const errorElement = document.getElementById(fieldId + 'Error');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
        const input = document.getElementById(fieldId);
        if (input) input.classList.add('error');
    }
}

// Limpiar error
function clearError(fieldId) {
    const errorElement = document.getElementById(fieldId + 'Error');
    if (errorElement) {
        errorElement.classList.remove('show');
        errorElement.textContent = '';
    }
    const input = document.getElementById(fieldId);
    if (input) input.classList.remove('error');
}

// Limpiar todos los errores
function clearErrors() {
    document.querySelectorAll('.error-message').forEach(el => {
        el.classList.remove('show');
        el.textContent = '';
    });
    
    document.querySelectorAll('input, textarea').forEach(input => {
        input.classList.remove('error');
    });
}

// Mostrar mensaje
function showMessage(message, type) {
    const messageDiv = document.getElementById('authMessage');
    messageDiv.textContent = message;
    messageDiv.className = `auth-message ${type}`;
    
    // Auto-ocultar mensajes informativos después de 5 segundos
    if (type === 'info') {
        setTimeout(() => {
            messageDiv.style.opacity = '0';
            setTimeout(() => {
                messageDiv.className = 'auth-message';
                messageDiv.textContent = '';
                messageDiv.style.opacity = '1';
            }, 300);
        }, 5000);
    }
}

// Deshabilitar/habilitar formulario
function disableForm(disabled) {
    const form = document.getElementById('registerForm');
    const submitBtn = form.querySelector('button[type="submit"]');
    
    if (disabled) {
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';
        submitBtn.disabled = true;
        
        // Deshabilitar todos los inputs
        form.querySelectorAll('input, textarea, button, select').forEach(element => {
            element.disabled = true;
        });
    } else {
        submitBtn.innerHTML = '<i class="fas fa-user-plus"></i> Crear Cuenta';
        submitBtn.disabled = false;
        
        // Habilitar todos los inputs
        form.querySelectorAll('input, textarea, button, select').forEach(element => {
            element.disabled = false;
        });
    }
}

// Generar usuario sugerido
function generateSuggestedUsername(email) {
    if (!email) return '';
    
    // Extraer la parte antes del @
    const username = email.split('@')[0];
    
    // Limpiar caracteres no deseados
    return username.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
}

// Auto-completar usuario desde email
document.getElementById('correo').addEventListener('blur', function() {
    const email = this.value.trim();
    const userInput = document.getElementById('usuario');
    
    // Solo sugerir si el campo de usuario está vacío
    if (email && isValidEmail(email) && !userInput.value.trim()) {
        const suggestedUser = generateSuggestedUsername(email);
        userInput.value = suggestedUser;
        
        // Validar el usuario generado
        if (suggestedUser.length < 3) {
            showError('usuario', 'El email no genera un usuario válido. Elige uno manualmente.');
        } else {
            clearError('usuario');
        }
    }
});