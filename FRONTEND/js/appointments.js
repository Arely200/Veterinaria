// Funciones para agendar citas
import { getServices, createAppointment, getMyAppointments } from './api.js';
import { requireAuth } from './auth.js';
import { showNotification } from './main.js';

// Inicializar sistema de citas
export async function initializeAppointments() {
    try {
        const user = await requireAuth();
        if (!user) return;
        
        // Cargar servicios disponibles
        await loadServices();
        
        // Inicializar formulario
        initializeAppointmentForm();
        
        // Cargar citas existentes del usuario
        await loadUserAppointments();
        
        // Inicializar calendario
        initializeCalendar();
    } catch (error) {
        console.error('Error inicializando citas:', error);
        showNotification('Error al cargar el sistema de citas', 'error');
    }
}

// Cargar servicios disponibles
async function loadServices() {
    try {
        const services = await getServices();
        const select = document.getElementById('serviceSelect');
        
        if (select && services.length > 0) {
            select.innerHTML = `
                <option value="">Selecciona un servicio</option>
                ${services.map(service => `
                    <option value="${service.id_servicio}" 
                            data-price="${service.precio}"
                            data-duration="${service.duracion_minutos}">
                        ${service.nombre} - $${service.precio} (${service.duracion_minutos} min)
                    </option>
                `).join('')}
            `;
            
            // Actualizar precio cuando cambie el servicio
            select.addEventListener('change', updateServiceDetails);
        }
    } catch (error) {
        console.error('Error cargando servicios:', error);
    }
}

// Actualizar detalles del servicio seleccionado
function updateServiceDetails() {
    const select = document.getElementById('serviceSelect');
    const selectedOption = select.options[select.selectedIndex];
    
    const priceDisplay = document.getElementById('servicePrice');
    const durationDisplay = document.getElementById('serviceDuration');
    
    if (selectedOption.value && priceDisplay && durationDisplay) {
        const price = selectedOption.dataset.price;
        const duration = selectedOption.dataset.duration;
        
        priceDisplay.textContent = `$${parseFloat(price).toFixed(2)}`;
        durationDisplay.textContent = `${duration} minutos`;
        
        // Calcular hora de finalización
        updateEndTime();
    }
}

// Inicializar formulario de cita
function initializeAppointmentForm() {
    const form = document.getElementById('appointmentForm');
    if (!form) return;
    
    // Establecer fecha mínima como hoy
    const dateInput = document.getElementById('appointmentDate');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
        
        // Establecer fecha por defecto (mañana)
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateInput.value = tomorrow.toISOString().split('T')[0];
        
        // Cargar horarios disponibles cuando cambie la fecha
        dateInput.addEventListener('change', loadAvailableTimes);
    }
    
    // Inicializar selector de hora
    const timeInput = document.getElementById('appointmentTime');
    if (timeInput) {
        // Establecer hora por defecto (9:00 AM)
        timeInput.value = '09:00';
        
        // Actualizar hora de finalización cuando cambie
        timeInput.addEventListener('change', updateEndTime);
    }
    
    // Manejar envío del formulario
    form.addEventListener('submit', handleAppointmentSubmit);
    
    // Inicializar validación en tiempo real
    initializeFormValidation(form);
}

// Cargar horarios disponibles
async function loadAvailableTimes() {
    const dateInput = document.getElementById('appointmentDate');
    const timeSelect = document.getElementById('appointmentTime');
    
    if (!dateInput || !timeSelect) return;
    
    const selectedDate = dateInput.value;
    if (!selectedDate) return;
    
    try {
        // Aquí deberías hacer una petición a la API para obtener horarios disponibles
        // Por ahora, generaremos horarios de ejemplo
        const availableTimes = generateAvailableTimes(selectedDate);
        
        timeSelect.innerHTML = availableTimes.map(time => 
            `<option value="${time}">${formatTimeDisplay(time)}</option>`
        ).join('');
        
        updateEndTime();
    } catch (error) {
        console.error('Error cargando horarios:', error);
    }
}

// Generar horarios disponibles (ejemplo)
function generateAvailableTimes(date) {
    const times = [];
    const startHour = 8; // 8:00 AM
    const endHour = 17; // 5:00 PM
    
    for (let hour = startHour; hour <= endHour; hour++) {
        for (let minute of ['00', '30']) {
            if (hour === endHour && minute === '30') continue;
            
            const time = `${hour.toString().padStart(2, '0')}:${minute}`;
            times.push(time);
        }
    }
    
    return times;
}

// Formatear hora para display
function formatTimeDisplay(time) {
    const [hour, minute] = time.split(':');
    const hourNum = parseInt(hour);
    const ampm = hourNum >= 12 ? 'PM' : 'AM';
    const displayHour = hourNum % 12 || 12;
    
    return `${displayHour}:${minute} ${ampm}`;
}

// Actualizar hora de finalización
function updateEndTime() {
    const timeInput = document.getElementById('appointmentTime');
    const durationDisplay = document.getElementById('serviceDuration');
    const endTimeDisplay = document.getElementById('endTime');
    
    if (!timeInput || !durationDisplay || !endTimeDisplay) return;
    
    const startTime = timeInput.value;
    if (!startTime) return;
    
    const durationText = durationDisplay.textContent;
    const durationMatch = durationText.match(/(\d+)/);
    const durationMinutes = durationMatch ? parseInt(durationMatch[1]) : 30;
    
    const [hour, minute] = startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hour, minute, 0, 0);
    
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000);
    const endHour = endDate.getHours().toString().padStart(2, '0');
    const endMinute = endDate.getMinutes().toString().padStart(2, '0');
    
    endTimeDisplay.textContent = `${endHour}:${endMinute} (${formatTimeDisplay(endHour + ':' + endMinute)})`;
}

// Inicializar validación del formulario
function initializeFormValidation(form) {
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateInput(input));
        input.addEventListener('input', () => clearError(input));
    });
}

// Validar input individual
function validateInput(input) {
    const value = input.value.trim();
    let isValid = true;
    let errorMessage = '';
    
    // Validaciones específicas por tipo
    switch (input.type) {
        case 'email':
            if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                isValid = false;
                errorMessage = 'Por favor ingresa un email válido';
            }
            break;
            
        case 'tel':
            if (value && !/^[+]?[\d\s\-\(\)]{8,20}$/.test(value)) {
                isValid = false;
                errorMessage = 'Por favor ingresa un número de teléfono válido';
            }
            break;
            
        case 'date':
            if (value) {
                const selectedDate = new Date(value);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                if (selectedDate < today) {
                    isValid = false;
                    errorMessage = 'La fecha no puede ser en el pasado';
                }
            }
            break;
    }
    
    // Validación general para campos requeridos
    if (input.required && !value) {
        isValid = false;
        errorMessage = 'Este campo es requerido';
    }
    
    // Mostrar/ocultar error
    if (!isValid) {
        showInputError(input, errorMessage);
    } else {
        clearError(input);
    }
    
    return isValid;
}

// Mostrar error en input
function showInputError(input, message) {
    clearError(input);
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        color: #e74c3c;
        font-size: 0.9rem;
        margin-top: 5px;
    `;
    
    input.parentNode.appendChild(errorDiv);
    input.classList.add('error');
}

// Limpiar error de input
function clearError(input) {
    const errorDiv = input.parentNode.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.remove();
    }
    input.classList.remove('error');
}

// Manejar envío de formulario de cita
async function handleAppointmentSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    
    // Validar todos los campos
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!validateInput(input)) {
            isValid = false;
        }
    });
    
    if (!isValid) {
        showNotification('Por favor corrige los errores en el formulario', 'error');
        return;
    }
    
    try {
        // Mostrar carga
        showNotification('Agendando cita...', 'info');
        
        // Preparar datos para la API
        const appointmentData = {
            id_servicio: parseInt(formData.get('service')),
            mascota_nombre: formData.get('petName'),
            mascota_tipo: formData.get('petType'),
            mascota_edad: parseInt(formData.get('petAge')) || 0,
            fecha: formData.get('date'),
            hora: formData.get('time'),
            observaciones: formData.get('notes') || ''
        };
        
        // Crear cita
        const result = await createAppointment(appointmentData);
        
        if (result.success) {
            showNotification('¡Cita agendada exitosamente!', 'success');
            form.reset();
            
            // Recargar citas del usuario
            await loadUserAppointments();
            
            // Generar resumen de la cita
            generateAppointmentSummary(appointmentData, result.appointmentId);
        } else {
            showNotification('Error al agendar la cita: ' + (result.error || 'Intenta nuevamente'), 'error');
        }
    } catch (error) {
        console.error('Error agendando cita:', error);
        showNotification('Error al conectar con el servidor', 'error');
    }
}

// Cargar citas del usuario
async function loadUserAppointments() {
    try {
        const appointments = await getMyAppointments();
        const container = document.getElementById('userAppointments');
        
        if (!container) return;
        
        if (appointments.length === 0) {
            container.innerHTML = `
                <div class="no-appointments">
                    <i class="fas fa-calendar"></i>
                    <h3>No tienes citas agendadas</h3>
                    <p>¡Agenda tu primera cita ahora!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <h3>Tus Citas Agendadas</h3>
            <div class="appointments-list">
                ${appointments.map(appointment => createAppointmentCard(appointment)).join('')}
            </div>
        `;
        
        // Agregar eventos a los botones
        container.querySelectorAll('.cancel-appointment').forEach(btn => {
            btn.addEventListener('click', () => cancelAppointment(btn.dataset.id));
        });
        
        container.querySelectorAll('.reschedule-appointment').forEach(btn => {
            btn.addEventListener('click', () => rescheduleAppointment(btn.dataset.id));
        });
    } catch (error) {
        console.error('Error cargando citas:', error);
    }
}

// Crear tarjeta de cita
function createAppointmentCard(appointment) {
    const date = new Date(appointment.fecha);
    const formattedDate = date.toLocaleDateString('es-PA', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    const statusClass = `status-${appointment.estado}`;
    const statusColors = {
        'pendiente': '#f39c12',
        'confirmada': '#2ecc71',
        'completada': '#3498db',
        'cancelada': '#e74c3c'
    };
    
    return `
        <div class="appointment-card">
            <div class="appointment-header">
                <span class="appointment-status ${statusClass}" 
                      style="background: ${statusColors[appointment.estado] || '#95a5a6'}">
                    ${appointment.estado}
                </span>
                <span class="appointment-date">${formattedDate}</span>
            </div>
            
            <div class="appointment-body">
                <h4>${appointment.servicio_nombre}</h4>
                <div class="appointment-details">
                    <p><i class="fas fa-clock"></i> ${appointment.hora}</p>
                    <p><i class="fas fa-paw"></i> ${appointment.mascota_nombre}</p>
                    <p><i class="fas fa-dollar-sign"></i> $${appointment.servicio_precio}</p>
                </div>
                
                ${appointment.observaciones ? `
                    <div class="appointment-notes">
                        <strong>Notas:</strong>
                        <p>${appointment.observaciones}</p>
                    </div>
                ` : ''}
            </div>
            
            <div class="appointment-footer">
                ${appointment.estado === 'pendiente' || appointment.estado === 'confirmada' ? `
                    <button class="btn btn-sm btn-outline reschedule-appointment" 
                            data-id="${appointment.id_cita}">
                        <i class="fas fa-calendar-alt"></i> Reprogramar
                    </button>
                    <button class="btn btn-sm cancel-appointment" 
                            data-id="${appointment.id_cita}">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                ` : ''}
                
                ${appointment.estado === 'completada' ? `
                    <button class="btn btn-sm btn-outline add-review" 
                            data-id="${appointment.id_cita}">
                        <i class="fas fa-star"></i> Calificar
                    </button>
                ` : ''}
            </div>
        </div>
    `;
}

// Cancelar cita
async function cancelAppointment(appointmentId) {
    if (!confirm('¿Estás seguro de que quieres cancelar esta cita?')) {
        return;
    }
    
    try {
        // Aquí deberías hacer una petición a la API para cancelar la cita
        showNotification('Cita cancelada exitosamente', 'success');
        
        // Recargar citas
        await loadUserAppointments();
    } catch (error) {
        console.error('Error cancelando cita:', error);
        showNotification('Error al cancelar la cita', 'error');
    }
}

// Reprogramar cita
function rescheduleAppointment(appointmentId) {
    // Llenar formulario con datos de la cita existente
    const appointmentForm = document.getElementById('appointmentForm');
    if (appointmentForm) {
        // Aquí deberías cargar los datos de la cita y llenar el formulario
        showNotification('Ahora puedes modificar la fecha y hora de tu cita', 'info');
        
        // Hacer scroll al formulario
        appointmentForm.scrollIntoView({ behavior: 'smooth' });
    }
}

// Inicializar calendario
function initializeCalendar() {
    const calendarContainer = document.getElementById('calendarContainer');
    if (!calendarContainer) return;
    
    // Calendario simple para visualización
    const today = new Date();
    const calendarHTML = generateCalendarHTML(today);
    
    calendarContainer.innerHTML = calendarHTML;
    
    // Agregar eventos a los días
    calendarContainer.querySelectorAll('.calendar-day').forEach(day => {
        day.addEventListener('click', () => selectCalendarDay(day.dataset.date));
    });
}

// Generar HTML del calendario
function generateCalendarHTML(date) {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    const monthNames = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    
    let html = `
        <div class="calendar">
            <div class="calendar-header">
                <button class="calendar-nav prev-month">
                    <i class="fas fa-chevron-left"></i>
                </button>
                <h3>${monthNames[month]} ${year}</h3>
                <button class="calendar-nav next-month">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </div>
            
            <div class="calendar-weekdays">
                <div>Dom</div>
                <div>Lun</div>
                <div>Mar</div>
                <div>Mié</div>
                <div>Jue</div>
                <div>Vie</div>
                <div>Sáb</div>
            </div>
            
            <div class="calendar-days">
    `;
    
    // Días vacíos al inicio
    for (let i = 0; i < firstDay.getDay(); i++) {
        html += `<div class="calendar-day empty"></div>`;
    }
    
    // Días del mes
    const today = new Date().toDateString();
    
    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(year, month, day);
        const dateString = currentDate.toDateString();
        const isToday = dateString === today;
        const isPast = currentDate < new Date(new Date().setHours(0, 0, 0, 0));
        
        const classes = ['calendar-day'];
        if (isToday) classes.push('today');
        if (isPast) classes.push('past');
        
        html += `
            <div class="${classes.join(' ')}" 
                 data-date="${currentDate.toISOString().split('T')[0]}"
                 ${isPast ? 'disabled' : ''}>
                ${day}
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
    `;
    
    return html;
}

// Seleccionar día en el calendario
function selectCalendarDay(dateString) {
    const dateInput = document.getElementById('appointmentDate');
    if (dateInput) {
        dateInput.value = dateString;
        loadAvailableTimes();
        showNotification(`Fecha seleccionada: ${formatDateDisplay(dateString)}`, 'info');
    }
}

// Formatear fecha para display
function formatDateDisplay(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-PA', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Generar resumen de la cita
function generateAppointmentSummary(appointmentData, appointmentId) {
    const summaryContainer = document.getElementById('appointmentSummary');
    if (!summaryContainer) return;
    
    const serviceSelect = document.getElementById('serviceSelect');
    const selectedOption = serviceSelect.options[serviceSelect.selectedIndex];
    const serviceName = selectedOption.text.split(' - ')[0];
    
    summaryContainer.innerHTML = `
        <div class="appointment-summary">
            <h3><i class="fas fa-check-circle"></i> Cita Confirmada</h3>
            <div class="summary-details">
                <p><strong>ID de Cita:</strong> #${appointmentId}</p>
                <p><strong>Servicio:</strong> ${serviceName}</p>
                <p><strong>Mascota:</strong> ${appointmentData.mascota_nombre}</p>
                <p><strong>Fecha:</strong> ${formatDateDisplay(appointmentData.fecha)}</p>
                <p><strong>Hora:</strong> ${formatTimeDisplay(appointmentData.hora)}</p>
                <p><strong>Duración:</strong> ${document.getElementById('serviceDuration').textContent}</p>
                ${appointmentData.observaciones ? `
                    <p><strong>Notas:</strong> ${appointmentData.observaciones}</p>
                ` : ''}
            </div>
            <div class="summary-actions">
                <button class="btn" onclick="window.print()">
                    <i class="fas fa-print"></i> Imprimir
                </button>
                <button class="btn btn-outline" onclick="addToCalendar()">
                    <i class="fas fa-calendar-plus"></i> Agregar al Calendario
                </button>
            </div>
        </div>
    `;
    
    summaryContainer.scrollIntoView({ behavior: 'smooth' });
}

// Agregar al calendario (ejemplo para Google Calendar)
function addToCalendar() {
    const dateInput = document.getElementById('appointmentDate');
    const timeInput = document.getElementById('appointmentTime');
    const serviceSelect = document.getElementById('serviceSelect');
    const petNameInput = document.getElementById('petName');
    
    if (!dateInput || !timeInput || !serviceSelect || !petNameInput) return;
    
    const selectedOption = serviceSelect.options[serviceSelect.selectedIndex];
    const serviceName = selectedOption.text.split(' - ')[0];
    const [duration] = selectedOption.dataset.duration.match(/\d+/) || [30];
    
    const startDate = new Date(`${dateInput.value}T${timeInput.value}`);
    const endDate = new Date(startDate.getTime() + parseInt(duration) * 60000);
    
    // Formatear fechas para Google Calendar
    const formatForGoogle = (date) => date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=Cita Veterinaria: ${serviceName}&details=Cita para ${petNameInput.value} en Veterinaria AE&dates=${formatForGoogle(startDate)}/${formatForGoogle(endDate)}&location=Veterinaria AE, Ciudad de Panamá`;
    
    window.open(googleCalendarUrl, '_blank');
}