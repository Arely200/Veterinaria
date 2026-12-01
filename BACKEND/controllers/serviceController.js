const db = require('../database/connection');
const queries = require('../database/queries');

// Controlador de servicios
const serviceController = {
    // Obtener todos los servicios
    async getAllServices(req, res) {
        try {
            const { category } = req.query;
            
            let result;
            if (category) {
                result = await db.query(queries.servicios.listByCategory, {
                    categoria: category
                });
            } else {
                result = await db.query(queries.servicios.listAll);
            }
            
            res.json({
                success: true,
                data: result.rows
            });
            
        } catch (error) {
            console.error('Error obteniendo servicios:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener servicio por ID
    async getServiceById(req, res) {
        try {
            const { id } = req.params;
            
            const result = await db.query(queries.servicios.findById, {
                id_servicio: parseInt(id)
            });
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Servicio no encontrado'
                });
            }
            
            res.json({
                success: true,
                data: result.rows[0]
            });
            
        } catch (error) {
            console.error('Error obteniendo servicio:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Crear servicio (admin)
    async createService(req, res) {
        try {
            // Verificar permisos de admin
            if (req.session.userType !== 'admin') {
                return res.status(403).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            const {
                nombre,
                descripcion,
                categoria,
                duracion_minutos,
                precio,
                icono,
                incluye,
                recomendaciones
            } = req.body;
            
            // Validar campos requeridos
            if (!nombre || !categoria || !duracion_minutos || !precio) {
                return res.status(400).json({
                    success: false,
                    error: 'Faltan campos requeridos: nombre, categoria, duracion_minutos, precio'
                });
            }
            
            // Crear servicio
            const result = await db.query(`
                INSERT INTO Servicios (
                    nombre, descripcion, categoria, duracion_minutos,
                    precio, icono, incluye, recomendaciones, disponible
                ) VALUES (
                    @nombre, @descripcion, @categoria, @duracion_minutos,
                    @precio, @icono, @incluye, @recomendaciones, 1
                )
                SELECT SCOPE_IDENTITY() as id_servicio;
            `, {
                nombre,
                descripcion: descripcion || '',
                categoria,
                duracion_minutos: parseInt(duracion_minutos),
                precio: parseFloat(precio),
                icono: icono || null,
                incluye: incluye || null,
                recomendaciones: recomendaciones || null
            });
            
            const serviceId = result.rows[0].id_servicio;
            
            // Obtener servicio creado
            const service = await db.query(queries.servicios.findById, {
                id_servicio: serviceId
            });
            
            res.status(201).json({
                success: true,
                message: 'Servicio creado exitosamente',
                data: service.rows[0]
            });
            
        } catch (error) {
            console.error('Error creando servicio:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Actualizar servicio (admin)
    async updateService(req, res) {
        try {
            // Verificar permisos de admin
            if (req.session.userType !== 'admin') {
                return res.status(403).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            const { id } = req.params;
            const {
                nombre,
                descripcion,
                categoria,
                duracion_minutos,
                precio,
                icono,
                incluye,
                recomendaciones,
                disponible
            } = req.body;
            
            // Verificar si el servicio existe
            const existingService = await db.query(queries.servicios.findById, {
                id_servicio: parseInt(id)
            });
            
            if (existingService.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Servicio no encontrado'
                });
            }
            
            // Actualizar servicio
            await db.query(`
                UPDATE Servicios
                SET nombre = @nombre,
                    descripcion = @descripcion,
                    categoria = @categoria,
                    duracion_minutos = @duracion_minutos,
                    precio = @precio,
                    icono = @icono,
                    incluye = @incluye,
                    recomendaciones = @recomendaciones,
                    disponible = @disponible
                WHERE id_servicio = @id_servicio
            `, {
                id_servicio: parseInt(id),
                nombre: nombre || existingService.rows[0].nombre,
                descripcion: descripcion !== undefined ? descripcion : existingService.rows[0].descripcion,
                categoria: categoria || existingService.rows[0].categoria,
                duracion_minutos: duracion_minutos ? parseInt(duracion_minutos) : existingService.rows[0].duracion_minutos,
                precio: precio ? parseFloat(precio) : existingService.rows[0].precio,
                icono: icono !== undefined ? icono : existingService.rows[0].icono,
                incluye: incluye !== undefined ? incluye : existingService.rows[0].incluye,
                recomendaciones: recomendaciones !== undefined ? recomendaciones : existingService.rows[0].recomendaciones,
                disponible: disponible !== undefined ? (disponible ? 1 : 0) : existingService.rows[0].disponible
            });
            
            // Obtener servicio actualizado
            const service = await db.query(queries.servicios.findById, {
                id_servicio: parseInt(id)
            });
            
            res.json({
                success: true,
                message: 'Servicio actualizado exitosamente',
                data: service.rows[0]
            });
            
        } catch (error) {
            console.error('Error actualizando servicio:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Eliminar servicio (admin)
    async deleteService(req, res) {
        try {
            // Verificar permisos de admin
            if (req.session.userType !== 'admin') {
                return res.status(403).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            const { id } = req.params;
            
            // Verificar si el servicio existe
            const existingService = await db.query(queries.servicios.findById, {
                id_servicio: parseInt(id)
            });
            
            if (existingService.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Servicio no encontrado'
                });
            }
            
            // Marcar como no disponible
            await db.query(`
                UPDATE Servicios
                SET disponible = 0
                WHERE id_servicio = @id_servicio
            `, {
                id_servicio: parseInt(id)
            });
            
            res.json({
                success: true,
                message: 'Servicio eliminado exitosamente'
            });
            
        } catch (error) {
            console.error('Error eliminando servicio:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener categorías de servicios
    async getServiceCategories(req, res) {
        try {
            const result = await db.query(`
                SELECT DISTINCT categoria
                FROM Servicios
                WHERE disponible = 1
                ORDER BY categoria
            `);
            
            const categories = result.rows.map(row => row.categoria);
            
            res.json({
                success: true,
                data: categories
            });
            
        } catch (error) {
            console.error('Error obteniendo categorías de servicios:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener servicios populares
    async getPopularServices(req, res) {
        try {
            const result = await db.query(`
                SELECT TOP 5 s.*, COUNT(c.id_cita) as total_citas
                FROM Servicios s
                LEFT JOIN Citas c ON s.id_servicio = c.id_servicio
                WHERE s.disponible = 1
                GROUP BY s.id_servicio, s.nombre, s.descripcion, s.categoria,
                         s.duracion_minutos, s.precio, s.icono, s.incluye,
                         s.recomendaciones, s.fecha_creacion
                ORDER BY COUNT(c.id_cita) DESC, s.nombre
            `);
            
            res.json({
                success: true,
                data: result.rows
            });
            
        } catch (error) {
            console.error('Error obteniendo servicios populares:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener servicios por veterinario
    async getServicesByVeterinarian(req, res) {
        try {
            const { veterinarianId } = req.params;
            
            // Verificar si el veterinario existe
            const veterinarian = await db.query(`
                SELECT id_usuario, nombre
                FROM Usuarios
                WHERE id_usuario = @id_usuario
                AND tipo = 'veterinario'
                AND activo = 1
            `, {
                id_usuario: parseInt(veterinarianId)
            });
            
            if (veterinarian.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Veterinario no encontrado'
                });
            }
            
            // Obtener servicios que ha realizado el veterinario
            const result = await db.query(`
                SELECT DISTINCT s.*
                FROM Servicios s
                INNER JOIN Citas c ON s.id_servicio = c.id_servicio
                WHERE c.id_veterinario = @id_veterinario
                AND s.disponible = 1
                ORDER BY s.nombre
            `, {
                id_veterinario: parseInt(veterinarianId)
            });
            
            res.json({
                success: true,
                veterinarian: veterinarian.rows[0],
                services: result.rows
            });
            
        } catch (error) {
            console.error('Error obteniendo servicios por veterinario:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    }
};

module.exports = serviceController;