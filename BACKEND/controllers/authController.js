const db = require('../database/connection');
const queries = require('../database/queries');

// Controlador de autenticación
const authController = {
    // Registrar nuevo usuario
    async register(req, res) {
        try {
            const { nombre, apellido, correo, usuario, contrasena, telefono, direccion } = req.body;
            
            // Validar campos requeridos
            if (!nombre || !correo || !usuario || !contrasena) {
                return res.status(400).json({
                    success: false,
                    error: 'Faltan campos requeridos: nombre, correo, usuario, contraseña'
                });
            }
            
            // Verificar si el usuario o correo ya existen
            const existingUser = await db.query(
                queries.usuarios.findByUsernameOrEmail,
                { username: usuario, email: correo }
            );
            
            if (existingUser.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    error: 'El usuario o correo electrónico ya está registrado'
                });
            }
            
            // Crear usuario
            const result = await db.query(queries.usuarios.create, {
                nombre, apellido, correo, usuario, contrasena,
                telefono: telefono || null,
                direccion: direccion || null,
                tipo: 'cliente'
            });
            
            const userId = result.rows[0].id_usuario;
            
            // Crear sesión
            req.session.userId = userId;
            req.session.userType = 'cliente';
            req.session.userName = nombre;
            
            // Obtener datos del usuario creado
            const userData = await db.query(queries.usuarios.findById, { id_usuario: userId });
            
            res.status(201).json({
                success: true,
                message: 'Usuario registrado exitosamente',
                user: {
                    id: userId,
                    nombre: userData.rows[0].nombre,
                    apellido: userData.rows[0].apellido,
                    correo: userData.rows[0].correo,
                    usuario: userData.rows[0].usuario,
                    tipo: userData.rows[0].tipo
                }
            });
            
        } catch (error) {
            console.error('Error en registro:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Iniciar sesión
    async login(req, res) {
        try {
            const { usuario, contrasena } = req.body;
            
            // Validar campos requeridos
            if (!usuario || !contrasena) {
                return res.status(400).json({
                    success: false,
                    error: 'Usuario y contraseña son requeridos'
                });
            }
            
            // Buscar usuario por credenciales
            const result = await db.query(queries.usuarios.findByCredentials, {
                username: usuario,
                password: contrasena
            });
            
            if (result.rows.length === 0) {
                return res.status(401).json({
                    success: false,
                    error: 'Credenciales incorrectas'
                });
            }
            
            const user = result.rows[0];
            
            // Verificar si el usuario está activo
            if (!user.activo) {
                return res.status(403).json({
                    success: false,
                    error: 'La cuenta está desactivada'
                });
            }
            
            // Crear sesión
            req.session.userId = user.id_usuario;
            req.session.userType = user.tipo;
            req.session.userName = user.nombre;
            
            // Omitir contraseña en la respuesta
            const { contrasena: _, ...userWithoutPassword } = user;
            
            res.json({
                success: true,
                message: 'Inicio de sesión exitoso',
                user: userWithoutPassword
            });
            
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Cerrar sesión
    logout(req, res) {
        req.session.destroy((err) => {
            if (err) {
                console.error('Error cerrando sesión:', err);
                return res.status(500).json({
                    success: false,
                    error: 'Error al cerrar sesión'
                });
            }
            
            res.clearCookie('connect.sid');
            res.json({
                success: true,
                message: 'Sesión cerrada exitosamente'
            });
        });
    },
    
    // Verificar sesión
    checkSession(req, res) {
        if (req.session.userId) {
            res.json({
                loggedIn: true,
                user: {
                    id: req.session.userId,
                    nombre: req.session.userName,
                    tipo: req.session.userType
                }
            });
        } else {
            res.json({
                loggedIn: false
            });
        }
    },
    
    // Obtener perfil del usuario
    async getProfile(req, res) {
        try {
            const userId = req.session.userId;
            
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            const result = await db.query(queries.usuarios.findById, {
                id_usuario: userId
            });
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Usuario no encontrado'
                });
            }
            
            const user = result.rows[0];
            const { contrasena, ...userWithoutPassword } = user;
            
            res.json({
                success: true,
                user: userWithoutPassword
            });
            
        } catch (error) {
            console.error('Error obteniendo perfil:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Actualizar perfil
    async updateProfile(req, res) {
        try {
            const userId = req.session.userId;
            const { nombre, apellido, telefono, direccion } = req.body;
            
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            // Actualizar usuario
            await db.query(queries.usuarios.update, {
                id_usuario: userId,
                nombre,
                apellido,
                telefono,
                direccion
            });
            
            // Actualizar nombre en sesión
            if (nombre) {
                req.session.userName = nombre;
            }
            
            // Obtener usuario actualizado
            const result = await db.query(queries.usuarios.findById, {
                id_usuario: userId
            });
            
            const user = result.rows[0];
            const { contrasena, ...userWithoutPassword } = user;
            
            res.json({
                success: true,
                message: 'Perfil actualizado exitosamente',
                user: userWithoutPassword
            });
            
        } catch (error) {
            console.error('Error actualizando perfil:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Cambiar contraseña
    async changePassword(req, res) {
        try {
            const userId = req.session.userId;
            const { currentPassword, newPassword } = req.body;
            
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            if (!currentPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    error: 'Se requieren la contraseña actual y la nueva'
                });
            }
            
            if (currentPassword === newPassword) {
                return res.status(400).json({
                    success: false,
                    error: 'La nueva contraseña debe ser diferente a la actual'
                });
            }
            
            // Cambiar contraseña
            const result = await db.query(queries.usuarios.updatePassword, {
                id_usuario: userId,
                currentPassword,
                newPassword
            });
            
            if (result.rowCount === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Contraseña actual incorrecta'
                });
            }
            
            res.json({
                success: true,
                message: 'Contraseña cambiada exitosamente'
            });
            
        } catch (error) {
            console.error('Error cambiando contraseña:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    }
};

module.exports = authController;