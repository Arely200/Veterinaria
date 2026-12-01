// Configuración del servidor
const dotenv = require('dotenv');
dotenv.config();

const config = {
    // Puerto del servidor
    port: process.env.PORT || 3000,
    
    // Configuración de la base de datos
    database: {
        user: process.env.DB_USER || 'veterinaria_user',
        password: process.env.DB_PASSWORD || 'MiNuevaPass123',
        server: process.env.DB_SERVER || 'localhost',
        database: process.env.DB_NAME || 'VeterinariaAE',
        options: {
            encrypt: true,
            trustServerCertificate: true,
            enableArithAbort: true
        },
        pool: {
            max: 10,
            min: 0,
            idleTimeoutMillis: 30000
        }
    },
    
    // Configuración de sesión
    session: {
        secret: process.env.SESSION_SECRET || 'veterinaria-secret-key-2024',
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: process.env.NODE_ENV === 'production',
            maxAge: 24 * 60 * 60 * 1000 // 24 horas
        }
    },
    
    // Configuración de CORS
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5500',
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization']
    },
    
    // Configuración de seguridad
    security: {
        bcryptRounds: 10,
        jwtSecret: process.env.JWT_SECRET || 'jwt-secret-key-2024',
        tokenExpiration: '24h'
    },
    
    // Configuración de email (para futuras funcionalidades)
    email: {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: process.env.EMAIL_PORT || 587,
        secure: process.env.EMAIL_SECURE || false,
        auth: {
            user: process.env.EMAIL_USER || '',
            pass: process.env.EMAIL_PASS || ''
        }
    },
    
    // Configuración de archivos
    uploads: {
        directory: './uploads',
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ['image/jpeg', 'image/png', 'image/gif']
    },
    
    // Configuración de paginación
    pagination: {
        defaultLimit: 20,
        maxLimit: 100
    }
};

module.exports = config;