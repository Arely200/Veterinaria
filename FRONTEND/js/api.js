
export async function createAppointment(appointmentData) {
    try {
        console.log('Creando cita con datos:', appointmentData);
        
        const response = await fetch(`${API_BASE_URL}/appointments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(appointmentData),
            credentials: 'include'
        });
        
        console.log('Respuesta status:', response.status);
        
        // Verificar si la respuesta es JSON
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const result = await response.json();
            console.log('Resultado JSON:', result);
            return result;
        } else {
            const text = await response.text();
            console.log('Respuesta no JSON:', text);
            return { 
                success: false, 
                error: `Respuesta inesperada: ${text.substring(0, 100)}` 
            };
        }
    } catch (error) {
        console.error('Error en createAppointment:', error);
        return { 
            success: false, 
            error: error.message || 'Error de conexión' 
        };
    }
}