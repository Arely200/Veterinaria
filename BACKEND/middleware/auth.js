// Middleware de autenticación

// Requerir autenticación
function requireAuth(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.status(401).json({
            success: false,
            error: 'Se requiere autenticación'
        });
    }
}

// Requerir rol de admin
function requireAdmin(req, res, next) {
    if (req.session.userId && req.session.userType === 'admin') {
        next();
    } else {
        res.status(403).json({
            success: false,
            error: 'Se requieren permisos de administrador'
        });
    }
}

// Requerir rol de veterinario o admin
function requireVeterinarian(req, res, next) {
    if (req.session.userId && 
        (req.session.userType === 'veterinario' || req.session.userType === 'admin')) {
        next();
    } else {
        res.status(403).json({
            success: false,
            error: 'Se requieren permisos de veterinario o administrador'
        });
    }
}

// Obtener información del usuario actual
function getCurrentUser(req, res, next) {
    if (req.session.userId) {
        req.currentUser = {
            id: req.session.userId,
            nombre: req.session.userName,
            tipo: req.session.userType
        };
    } else {
        req.currentUser = null;
    }
    next();
}

// Validar datos de entrada
function validate(schema) {
    return (req, res, next) => {
        try {
            const { error, value } = schema.validate(req.body, {
                abortEarly: false,
                stripUnknown: true
            });
            
            if (error) {
                const errors = error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message
                }));
                
                return res.status(400).json({
                    success: false,
                    error: 'Error de validación',
                    details: errors
                });
            }
            
            req.validatedData = value;
            next();
        } catch (err) {
            res.status(500).json({
                success: false,
                error: 'Error en validación'
            });
        }
    };
}

// Limitar tasa de solicitudes (rate limiting)
function rateLimit(limit = 100, windowMs = 15 * 60 * 1000) {
    const requests = new Map();
    
    return (req, res, next) => {
        const ip = req.ip || req.connection.remoteAddress;
        const now = Date.now();
        
        if (!requests.has(ip)) {
            requests.set(ip, []);
        }
        
        const userRequests = requests.get(ip);
        const windowStart = now - windowMs;
        
        // Filtrar solicitudes fuera de la ventana de tiempo
        const recentRequests = userRequests.filter(time => time > windowStart);
        requests.set(ip, recentRequests);
        
        if (recentRequests.length >= limit) {
            return res.status(429).json({
                success: false,
                error: 'Demasiadas solicitudes. Intenta nuevamente más tarde.'
            });
        }
        
        recentRequests.push(now);
        next();
    };
}

// Log de solicitudes
function requestLogger(req, res, next) {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        const logMessage = `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;
        
        // Colores para diferentes códigos de estado
        if (res.statusCode >= 500) {
            console.error('\x1b[31m%s\x1b[0m', logMessage); // Rojo para errores del servidor
        } else if (res.statusCode >= 400) {
            console.warn('\x1b[33m%s\x1b[0m', logMessage); // Amarillo para errores del cliente
        } else if (res.statusCode >= 300) {
            console.info('\x1b[36m%s\x1b[0m', logMessage); // Cyan para redirecciones
        } else {
            console.info('\x1b[32m%s\x1b[0m', logMessage); // Verde para éxitos
        }
        
        // Log adicional para desarrollo
        if (process.env.NODE_ENV === 'development') {
            console.debug('Body:', req.body);
            console.debug('Query:', req.query);
            console.debug('Params:', req.params);
            console.debug('User:', req.currentUser);
        }
    });
    
    next();
}

// Manejo de errores global
function errorHandler(err, req, res, next) {
    console.error('Error no manejado:', err);
    
    // Errores de base de datos
    if (err.name === 'ConnectionError' || err.name === 'TimeoutError') {
        return res.status(503).json({
            success: false,
            error: 'Error de conexión con la base de datos'
        });
    }
    
    // Errores de validación de SQL
    if (err.name === 'RequestError') {
        return res.status(400).json({
            success: false,
            error: 'Error en la consulta a la base de datos',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
    
    // Error por defecto
    res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
}

// CORS configuration
function corsMiddleware(req, res, next) {
    const allowedOrigins = [
        'http://localhost:5500',
        'http://localhost:3000',
        'http://127.0.0.1:5500',
        process.env.FRONTEND_URL
    ].filter(Boolean);
    
    const origin = req.headers.origin;
    
    if (allowedOrigins.includes(origin)) {
        res.header('Access-Control-Allow-Origin', origin);
    }
    
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    
    next();
}

module.exports = {
    requireAuth,
    requireAdmin,
    requireVeterinarian,
    getCurrentUser,
    validate,
    rateLimit,
    requestLogger,
    errorHandler,
    corsMiddleware
};