// ============================================
// SISTEMA DE CITAS VETERINARIA AE - CON JWT
// ============================================

const API_BASE_URL = 'http://localhost:3000';
let isLoggedIn = false;
let currentUser = null;

// ============================================
// 1. INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Sistema de citas inicializando...');
    
    // Verificar autenticación
    checkAuthentication();
    
    // Cargar servicios SIEMPRE
    loadServices();
    
    // Configurar fecha y hora
    setupDateTime();
    
    // Configurar formulario
    setupForm();
    
    console.log('✅ Sistema de citas listo');
});

// ============================================
// 2. VERIFICAR AUTENTICACIÓN (CON JWT)
// ============================================

async function checkAuthentication() {
    try {
        console.log('🔐 Verificando autenticación...');
        
        // Obtener token del localStorage
        const token = localStorage.getItem('token');
        
        if (!token) {
            console.log('⚠️ No hay token - usuario no autenticado');
            isLoggedIn = false;
            showLoginWarning();
            return;
        }
        
        // Verificar token con el servidor
        const response = await fetch(`${API_BASE_URL}/api/auth/check`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            isLoggedIn = true;
            currentUser = data.user;
            
            console.log('✅ Usuario autenticado:', currentUser);
            showUserSection();
            updateUserInfo();
            loadUserAppointments();
            
        } else {
            // Token inválido o expirado
            console.log('❌ Token inválido');
            localStorage.removeItem('token');
            isLoggedIn = false;
            showLoginWarning();
        }
        
    } catch (error) {
        console.error('❌ Error verificando autenticación:', error);
        isLoggedIn = false;
        showLoginWarning();
    }
}

function showLoginWarning() {
    const warning = document.getElementById('loginWarning');
    if (warning) {
        warning.style.display = 'block';
    }
    
    // Ocultar sección de citas
    const section = document.getElementById('citasSection');
    if (section) {
        section.style.display = 'none';
    }
}

function showUserSection() {
    const warning = document.getElementById('loginWarning');
    if (warning) {
        warning.style.display = 'none';
    }
    
    const section = document.getElementById('citasSection');
    if (section) {
        section.style.display = 'block';
    }
}

function updateUserInfo() {
    // Si tienes elementos que muestren el nombre del usuario
    const userNameElements = document.querySelectorAll('.user-name');
    userNameElements.forEach(el => {
        if (currentUser) {
            el.textContent = currentUser.nombre;
        }
    });
}

// ============================================
// 3. CARGAR SERVICIOS (SIN CAMBIOS)
// ============================================

async function loadServices() {
    console.log('🔄 Cargando servicios...');
    
    try {
        const select = document.getElementById('servicios');
        if (!select) {
            console.error('❌ No se encontró el select de servicios');
            return;
        }
        
        select.innerHTML = '<option value="">Cargando servicios...</option>';
        select.disabled = true;
        
        const response = await fetch(`${API_BASE_URL}/servicios`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        });
        
        console.log('📥 Respuesta status:', response.status);
        
        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }
        
        const servicios = await response.json();
        console.log(`✅ ${servicios.length} servicios recibidos`);
        
        select.innerHTML = '<option value="">Seleccione un servicio</option>';
        
        servicios.forEach(servicio => {
            const option = document.createElement('option');
            option.value = servicio.id_servicio;
            option.textContent = `${servicio.nombre} - $${servicio.precio}`;
            
            if (servicio.descripcion) {
                option.title = servicio.descripcion;
            }
            
            option.dataset.precio = servicio.precio;
            option.dataset.duracion = servicio.duracion_minutos;
            
            select.appendChild(option);
        });
        
        select.disabled = false;
        console.log('✅ Servicios cargados exitosamente');
        
    } catch (error) {
        console.error('❌ Error cargando servicios:', error);
        showError('serviciosError', 'No se pudieron cargar los servicios. Intenta recargar la página.');
        loadEmergencyServices();
    }
}

function loadEmergencyServices() {
    const select = document.getElementById('servicios');
    if (!select) return;
    
    const servicios = [
        { id: 1, nombre: 'Consulta General', precio: 25.00 },
        { id: 2, nombre: 'Vacunación Completa', precio: 45.00 },
        { id: 3, nombre: 'Estética Completa', precio: 35.00 },
        { id: 4, nombre: 'Cirugía de Esterilización', precio: 120.00 }
    ];
    
    select.innerHTML = '<option value="">Servicios (modo emergencia)</option>';
    
    servicios.forEach(servicio => {
        const option = document.createElement('option');
        option.value = servicio.id;
        option.textContent = `${servicio.nombre} - $${servicio.precio}`;
        select.appendChild(option);
    });
    
    select.disabled = false;
    console.log('⚠️ Servicios de emergencia cargados');
}

// ============================================
// 4. CONFIGURAR FECHA Y HORA
// ============================================

function setupDateTime() {
    const fechaInput = document.getElementById('fecha');
    const horaInput = document.getElementById('hora');
    
    if (fechaInput) {
        const hoy = new Date();
        const fechaHoy = formatDateForInput(hoy);
        fechaInput.min = fechaHoy;
        fechaInput.value = fechaHoy;
        
        fechaInput.addEventListener('change', function() {
            updateTimeRestrictions(this.value === fechaHoy);
        });
    }
    
    if (horaInput) {
        updateTimeRestrictions(true);
        horaInput.addEventListener('change', validateTime);
    }
}

function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function updateTimeRestrictions(isToday) {
    const horaInput = document.getElementById('hora');
    if (!horaInput) return;
    
    if (isToday) {
        const ahora = new Date();
        const horaActual = ahora.getHours();
        const minutoActual = ahora.getMinutes();
        
        if (horaActual >= 17) {
            const fechaInput = document.getElementById('fecha');
            if (fechaInput) {
                const manana = new Date();
                manana.setDate(manana.getDate() + 1);
                fechaInput.value = formatDateForInput(manana);
                showMessage('info', 'Para hoy solo se aceptan citas hasta las 5:00 PM.');
            }
            horaInput.min = '08:00';
            horaInput.value = '09:00';
        } else {
            let horaMin = horaActual;
            let minutoMin = Math.ceil(minutoActual / 30) * 30;
            
            if (minutoMin === 60) {
                horaMin += 1;
                minutoMin = 0;
            }
            
            const horaStr = horaMin.toString().padStart(2, '0');
            const minutoStr = minutoMin.toString().padStart(2, '0');
            
            horaInput.min = `${horaStr}:${minutoStr}`;
            horaInput.value = `${horaStr}:${minutoStr}`;
        }
    } else {
        horaInput.min = '08:00';
        horaInput.value = '09:00';
    }
}

function validateTime() {
    const horaInput = document.getElementById('hora');
    if (!horaInput || !horaInput.value) return;
    
    const [hours, minutes] = horaInput.value.split(':').map(Number);
    
    if (hours < 8 || hours > 17 || (hours === 17 && minutes > 0)) {
        showMessage('error', 'El horario de atención es de 8:00 AM a 5:00 PM');
        horaInput.value = '09:00';
    }
}

// ============================================
// 5. CONFIGURAR FORMULARIO
// ============================================

function setupForm() {
    const form = document.getElementById('citaForm');
    if (!form) {
        console.error('❌ No se encontró el formulario');
        return;
    }
    
    form.addEventListener('submit', handleFormSubmit);
    console.log('✅ Formulario configurado');
}

async function handleFormSubmit(event) {
    event.preventDefault();
    
    console.log('📝 Procesando formulario...');
    
    // Verificar autenticación primero
    if (!isLoggedIn) {
        showMessage('error', 'Debes iniciar sesión para agendar una cita');
        setTimeout(() => {
            window.location.href = 'login.html?redirect=citas.html';
        }, 2000);
        return;
    }
    
    if (!validateForm()) {
        return;
    }
    
    const formData = getFormData();
    await submitAppointment(formData);
}

function validateForm() {
    const requiredFields = [
        { id: 'mascota_nombre', name: 'Nombre de la mascota' },
        { id: 'mascota_tipo', name: 'Tipo de mascota' },
        { id: 'servicios', name: 'Servicio' },
        { id: 'fecha', name: 'Fecha' },
        { id: 'hora', name: 'Hora' }
    ];
    
    for (const field of requiredFields) {
        const element = document.getElementById(field.id);
        if (!element || !element.value.trim()) {
            showMessage('error', `${field.name} es requerido`);
            element?.focus();
            return false;
        }
    }
    
    return true;
}

function getFormData() {
    return {
        id_servicio: parseInt(document.getElementById('servicios').value),
        mascota_nombre: document.getElementById('mascota_nombre').value.trim(),
        mascota_tipo: document.getElementById('mascota_tipo').value,
        mascota_edad: parseInt(document.getElementById('mascota_edad').value) || 0,
        fecha: document.getElementById('fecha').value,
        hora: document.getElementById('hora').value,
        observaciones: document.getElementById('observaciones').value.trim()
    };
}

// ============================================
// 6. ENVIAR CITA (CON JWT)
// ============================================

async function submitAppointment(formData) {
    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Agendando...';
        submitBtn.disabled = true;
        
        console.log('📤 Enviando cita:', formData);
        
        // Obtener token
        const token = localStorage.getItem('token');
        
        if (!token) {
            throw new Error('No se encontró token de autenticación');
        }
        
        // Enviar a la API CON TOKEN
        const response = await fetch(`${API_BASE_URL}/api/appointments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`  // ← ESTO ES LO IMPORTANTE
            },
            body: JSON.stringify(formData)
        });
        
        console.log('📥 Respuesta:', response.status);
        
        if (response.status === 401) {
            // Token expirado
            localStorage.removeItem('token');
            throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
        }
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || `Error ${response.status}`);
        }
        
        if (result.success) {
            showMessage('success', `✅ Cita agendada exitosamente! ID: #${result.appointmentId}`);
            
            document.getElementById('citaForm').reset();
            
            const hoy = new Date();
            document.getElementById('fecha').value = formatDateForInput(hoy);
            updateTimeRestrictions(true);
            
            if (isLoggedIn) {
                await loadUserAppointments();
            }
            
        } else {
            throw new Error(result.message || 'Error al agendar la cita');
        }
        
    } catch (error) {
        console.error('❌ Error agendando cita:', error);
        showMessage('error', `❌ ${error.message}`);
        
        if (error.message.includes('sesión ha expirado')) {
            setTimeout(() => {
                window.location.href = 'login.html?redirect=citas.html';
            }, 2000);
        }
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// ============================================
// 7. CARGAR CITAS (CON JWT)
// ============================================

async function loadUserAppointments() {
    if (!isLoggedIn) return;
    
    try {
        const container = document.getElementById('listaCitas');
        if (!container) return;
        
        container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Cargando citas...</div>';
        
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_BASE_URL}/api/appointments/my`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
        
        if (response.status === 401) {
            localStorage.removeItem('token');
            isLoggedIn = false;
            showLoginWarning();
            return;
        }
        
        const citas = await response.json();
        
        if (!citas || citas.length === 0) {
            container.innerHTML = `
                <div class="no-citas">
                    <i class="fas fa-calendar fa-3x"></i>
                    <h4>No tienes citas agendadas</h4>
                    <p>¡Agenda tu primera cita ahora!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = citas.map(cita => createAppointmentCard(cita)).join('');
        
    } catch (error) {
        console.error('❌ Error cargando citas:', error);
        const container = document.getElementById('listaCitas');
        if (container) {
            container.innerHTML = '<div class="error">Error al cargar las citas</div>';
        }
    }
}

function createAppointmentCard(cita) {
    const fecha = new Date(cita.fecha);
    const fechaFormateada = fecha.toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    const horaFormateada = formatTime(cita.hora);
    
    return `
        <div class="cita-card">
            <div class="cita-header">
                <span class="cita-fecha">${fechaFormateada}</span>
                <span class="cita-estado ${cita.estado}">${cita.estado}</span>
            </div>
            <div class="cita-body">
                <h4>${cita.servicio_nombre}</h4>
                <div class="cita-detalles">
                    <p><i class="fas fa-clock"></i> ${horaFormateada}</p>
                    <p><i class="fas fa-paw"></i> ${cita.mascota_nombre}</p>
                    <p><i class="fas fa-dollar-sign"></i> $${cita.servicio_precio || '0.00'}</p>
                </div>
                ${cita.observaciones ? `
                    <div class="cita-observaciones">
                        <strong>Notas:</strong>
                        <p>${cita.observaciones}</p>
                    </div>
                ` : ''}
            </div>
            ${cita.estado === 'pendiente' ? `
                <div class="cita-acciones">
                    <button class="btn-sm" onclick="cancelAppointment(${cita.id_cita})">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

// ============================================
// 8. FUNCIONES AUXILIARES
// ============================================

function formatTime(timeString) {
    if (!timeString) return '';
    const [hour, minute] = timeString.split(':');
    const hourNum = parseInt(hour);
    const ampm = hourNum >= 12 ? 'PM' : 'AM';
    const displayHour = hourNum % 12 || 12;
    return `${displayHour}:${minute} ${ampm}`;
}

function showMessage(type, text) {
    hideMessages();
    
    if (type === 'success') {
        const element = document.getElementById('successMessage');
        const textElement = document.getElementById('successText');
        if (element && textElement) {
            textElement.textContent = text;
            element.style.display = 'flex';
            
            setTimeout(() => {
                element.style.display = 'none';
            }, 5000);
        }
    } else if (type === 'error') {
        const element = document.getElementById('errorMessage');
        const textElement = document.getElementById('errorText');
        if (element && textElement) {
            textElement.textContent = text;
            element.style.display = 'flex';
        }
    } else if (type === 'info') {
        alert(text);
    }
}

function hideMessages() {
    const success = document.getElementById('successMessage');
    const error = document.getElementById('errorMessage');
    
    if (success) success.style.display = 'none';
    if (error) error.style.display = 'none';
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
    }
}

// ============================================
// 9. CANCELAR CITA (CON JWT)
// ============================================

window.cancelAppointment = async function(idCita) {
    if (!confirm('¿Estás seguro de que quieres cancelar esta cita?')) {
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_BASE_URL}/api/appointments/${idCita}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('success', '✅ Cita cancelada exitosamente');
            await loadUserAppointments();
        } else {
            throw new Error(result.error || 'Error al cancelar la cita');
        }
    } catch (error) {
        console.error('❌ Error cancelando cita:', error);
        showMessage('error', `❌ ${error.message}`);
    }
};

// ============================================
// 10. DEPURACIÓN
// ============================================

console.log('✅ citas.js con JWT cargado');
console.log('URL de la API:', API_BASE_URL);

window.appointments = {
    loadServices,
    checkAuthentication,
    loadUserAppointments,
    getFormData,
    isLoggedIn: () => isLoggedIn,
    currentUser: () => currentUser
};