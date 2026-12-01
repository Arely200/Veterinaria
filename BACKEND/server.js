const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');  // <-- AGREGAR ESTA LÍNEA
const sql = require('mssql');
require('dotenv').config();

const app = express();

// ================= CONFIGURACIÓN =================
const JWT_SECRET = 'veterinaria-secret-jwt-12345';  // <-- AGREGAR ESTO

// CORS
app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'null'],
    credentials: true
}));
P}P}
// Parsear JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware de logging
app.use((req, res, next) => {
    console.log(`📱 ${req.method} ${req.path}`);
    next();
});

// ================= CONEXIÓN A BD =================
const dbConfig = {
    user: process.env.DB_USER || 'veterinaria_user',
    password: process.env.DB_PASSWORD || 'MiNuevaPass123',
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'VeterinariaAE',
    options: {
        encrypt: true,
        trustServerCertificate: true
    }
};

let pool;
async function connectDB() {
    try {
        pool = await sql.connect(dbConfig);
        console.log('Conectado a SQL Server');
    } catch (err) {
        console.error('Error de conexión:', err.message);
    }
}
connectDB();

// ================= MIDDLEWARE JWT =================
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            success: false, 
            error: 'Token no proporcionado' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ 
            success: false, 
            error: 'Token inválido o expirado' 
        });
    }
}

// ================= RUTAS PÚBLICAS =================

// Ruta raíz
app.get('/', (req, res) => {
    res.json({ 
        message: 'API Veterinaria AE con JWT',
        status: 'online',
        timestamp: new Date().toISOString()
    });
});

// Servicios
app.get('/servicios', async (req, res) => {
    try {
        const result = await pool.request()
            .query(`SELECT * FROM Servicios WHERE disponible = 1 ORDER BY precio`);
        
        res.json(result.recordset);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/services', async (req, res) => {
    try {
        const result = await pool.request()
            .query(`SELECT * FROM Servicios WHERE disponible = 1 ORDER BY precio`);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ================= AUTENTICACIÓN CON JWT =================

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { usuario, contrasena } = req.body;
        
        if (!usuario || !contrasena) {
            return res.status(400).json({ 
                success: false, 
                error: 'Usuario y contraseña son requeridos' 
            });
        }
        
        const result = await pool.request()
            .input('usuario', sql.VarChar, usuario)
            .input('contrasena', sql.VarChar, contrasena)
            .query(`
                SELECT id_usuario, nombre, apellido, correo, usuario, tipo 
                FROM Usuarios 
                WHERE usuario = @usuario 
                AND contrasena = @contrasena 
                AND activo = 1
            `);
        
        if (result.recordset.length > 0) {
            const user = result.recordset[0];
            
            // Crear token JWT
            const token = jwt.sign(
                {
                    id: user.id_usuario,
                    nombre: user.nombre,
                    tipo: user.tipo,
                    usuario: user.usuario
                },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            
            console.log(`✅ Login exitoso: ${user.nombre}`);
            
            res.json({ 
                success: true, 
                user: {
                    id: user.id_usuario,
                    nombre: user.nombre,
                    apellido: user.apellido,
                    correo: user.correo,
                    tipo: user.tipo
                },
                token: token
            });
            
        } else {
            res.status(401).json({ 
                success: false, 
                message: 'Usuario o contraseña incorrectos' 
            });
        }
    } catch (error) {
        console.error('❌ Error en login:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Verificar token
app.get('/api/auth/check', requireAuth, (req, res) => {
    res.json({ 
        loggedIn: true, 
        user: req.user 
    });
});

// Logout (solo frontend elimina el token)
app.post('/api/auth/logout', (req, res) => {
    res.json({ success: true, message: 'Token eliminado (lado cliente)' });
});

// Registro
app.post('/api/auth/register', async (req, res) => {
    try {
        const { nombre, apellido, correo, usuario, contrasena, telefono, direccion } = req.body;
        
        const result = await pool.request()
            .input('nombre', sql.VarChar, nombre)
            .input('apellido', sql.VarChar, apellido)
            .input('correo', sql.VarChar, correo)
            .input('usuario', sql.VarChar, usuario)
            .input('contrasena', sql.VarChar, contrasena)
            .input('telefono', sql.VarChar, telefono)
            .input('direccion', sql.VarChar, direccion)
            .query(`
                INSERT INTO Usuarios (nombre, apellido, correo, usuario, contrasena, telefono, direccion, tipo)
                VALUES (@nombre, @apellido, @correo, @usuario, @contrasena, @telefono, @direccion, 'cliente')
                SELECT SCOPE_IDENTITY() as id
            `);
        
        res.json({ 
            success: true, 
            message: 'Usuario registrado exitosamente',
            userId: result.recordset[0].id
        });
    } catch (error) {
        console.error('❌ Error en registro:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// ================= RUTAS PRIVADAS (requieren token) =================

// Agendar cita - CORREGIDO
app.post('/api/appointments', requireAuth, async (req, res) => {
    try {
        const { id_servicio, mascota_nombre, mascota_tipo, mascota_edad, fecha, hora, observaciones } = req.body;
        const id_usuario = req.user.id;
        
        console.log(`📅 Creando cita para usuario ${id_usuario}:`, req.body);
        
        const result = await pool.request()
            .input('id_usuario', sql.Int, id_usuario)
            .input('id_servicio', sql.Int, id_servicio)
            .input('mascota_nombre', sql.VarChar, mascota_nombre)
            .input('mascota_tipo', sql.VarChar, mascota_tipo)
            .input('mascota_edad', sql.Int, mascota_edad || 0)
            .input('fecha', sql.Date, fecha)
            .input('hora', sql.VarChar(5), hora)  // ← CAMBIO AQUÍ: VarChar en vez de Time
            .input('observaciones', sql.Text, observaciones || '')
            .query(`
                INSERT INTO Citas 
                (id_usuario, id_servicio, mascota_nombre, mascota_tipo, mascota_edad, fecha, hora, observaciones, estado)
                VALUES 
                (@id_usuario, @id_servicio, @mascota_nombre, @mascota_tipo, @mascota_edad, @fecha, @hora, @observaciones, 'pendiente')
                SELECT SCOPE_IDENTITY() as id_cita
            `);
        
        console.log('✅ Cita creada exitosamente:', result.recordset[0]);
        
        res.json({ 
            success: true, 
            message: 'Cita agendada exitosamente',
            appointmentId: result.recordset[0].id_cita
        });
    } catch (error) {
        console.error('❌ Error agendando cita:', error);
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// Obtener citas del usuario
app.get('/api/appointments/my', requireAuth, async (req, res) => {
    try {
        const result = await pool.request()
            .input('id_usuario', sql.Int, req.user.id)
            .query(`
                SELECT c.*, s.nombre as servicio_nombre, s.precio as servicio_precio
                FROM Citas c
                JOIN Servicios s ON c.id_servicio = s.id_servicio
                WHERE c.id_usuario = @id_usuario
                ORDER BY c.fecha DESC, c.hora DESC
            `);
        
        res.json(result.recordset);
    } catch (error) {
        console.error('❌ Error obteniendo citas:', error);
        res.status(500).json({ error: error.message });
    }
});

// Cancelar cita
app.delete('/api/appointments/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        
        await pool.request()
            .input('id_cita', sql.Int, id)
            .input('id_usuario', sql.Int, req.user.id)
            .query(`
                UPDATE Citas 
                SET estado = 'cancelada' 
                WHERE id_cita = @id_cita 
                AND id_usuario = @id_usuario
            `);
        
        res.json({ success: true, message: 'Cita cancelada' });
    } catch (error) {
        console.error('❌ Error cancelando cita:', error);
        res.status(500).json({ error: error.message });
    }
});


// ================= INICIAR SERVIDOR =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 API REST con JWT ejecutándose en http://localhost:${PORT}`);
    console.log(`📡 Endpoints:`);
    console.log(`   • POST /api/auth/login     - Login (devuelve token)`);
    console.log(`   • GET  /api/auth/check     - Verificar token`);
    console.log(`   • POST /api/appointments   - Agendar cita (necesita token)`);
    console.log(`\n🔑 Usuarios de prueba:`);
    console.log(`   • juan / 123456`);
    console.log(`   • maria / 123456`);
    console.log(`   • lu235 / Arely20*`);
    console.log(`========================================\n`);
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error('❌ Error global:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
});