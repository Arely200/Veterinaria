document.getElementById('adminLoginForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('adminEmail').value;
    const password = document.getElementById('adminPassword').value;
    
    try {
        const response = await fetch('http://localhost:3000/api/auth/admin/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success && data.token) {
            localStorage.setItem('adminToken', data.token);
            
            // Redirigir a la página solicitada o al dashboard
            const urlParams = new URLSearchParams(window.location.search);
            const redirect = urlParams.get('redirect') || 'admin-dashboard.html';
            window.location.href = redirect;
        } else {
            throw new Error(data.message || 'Credenciales incorrectas');
        }
        
    } catch (error) {
        console.error('❌ Error en login:', error);
        alert('Error: ' + error.message);
    }
});