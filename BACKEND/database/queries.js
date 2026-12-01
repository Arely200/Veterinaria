// Consultas SQL organizadas por módulo
const queries = {
    // ========== USUARIOS ==========
    usuarios: {
        // Crear usuario
        create: `
            INSERT INTO Usuarios (
                nombre, apellido, correo, usuario, contrasena, 
                telefono, direccion, tipo, activo
            ) VALUES (
                @nombre, @apellido, @correo, @usuario, @contrasena,
                @telefono, @direccion, @tipo, 1
            )
            SELECT SCOPE_IDENTITY() as id_usuario;
        `,
        
        // Buscar por usuario o email
        findByUsernameOrEmail: `
            SELECT id_usuario, nombre, apellido, correo, usuario, 
                   tipo, telefono, direccion, activo
            FROM Usuarios
            WHERE (usuario = @username OR correo = @email)
            AND activo = 1
        `,
        
        // Buscar por credenciales
        findByCredentials: `
            SELECT id_usuario, nombre, apellido, correo, usuario, 
                   tipo, telefono, direccion, activo
            FROM Usuarios
            WHERE usuario = @username 
            AND contrasena = @password
            AND activo = 1
        `,
        
        // Buscar por ID
        findById: `
            SELECT id_usuario, nombre, apellido, correo, usuario, 
                   tipo, telefono, direccion, activo,
                   fecha_registro, fecha_actualizacion
            FROM Usuarios
            WHERE id_usuario = @id_usuario
            AND activo = 1
        `,
        
        // Actualizar usuario
        update: `
            UPDATE Usuarios
            SET nombre = @nombre,
                apellido = @apellido,
                correo = @correo,
                telefono = @telefono,
                direccion = @direccion,
                fecha_actualizacion = GETDATE()
            WHERE id_usuario = @id_usuario
            AND activo = 1
        `,
        
        // Actualizar contraseña
        updatePassword: `
            UPDATE Usuarios
            SET contrasena = @newPassword,
                fecha_actualizacion = GETDATE()
            WHERE id_usuario = @id_usuario
            AND contrasena = @currentPassword
            AND activo = 1
        `,
        
        // Desactivar usuario
        deactivate: `
            UPDATE Usuarios
            SET activo = 0,
                fecha_actualizacion = GETDATE()
            WHERE id_usuario = @id_usuario
        `,
        
        // Listar usuarios (admin)
        listAll: `
            SELECT id_usuario, nombre, apellido, correo, usuario,
                   tipo, telefono, direccion, activo,
                   fecha_registro, fecha_actualizacion
            FROM Usuarios
            ORDER BY fecha_registro DESC
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Contar usuarios
        countAll: `
            SELECT COUNT(*) as total
            FROM Usuarios
            WHERE activo = 1
        `
    },
    
    // ========== PRODUCTOS ==========
    productos: {
        // Crear producto
        create: `
            INSERT INTO Productos (
                nombre, descripcion, precio, precio_anterior,
                stock, stock_minimo, id_categoria, codigo,
                imagen_url, marca, peso, presentacion,
                destacado, descuento, activo
            ) VALUES (
                @nombre, @descripcion, @precio, @precio_anterior,
                @stock, @stock_minimo, @id_categoria, @codigo,
                @imagen_url, @marca, @peso, @presentacion,
                @destacado, @descuento, 1
            )
            SELECT SCOPE_IDENTITY() as id_producto;
        `,
        
        // Buscar por ID
        findById: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE p.id_producto = @id_producto
            AND p.activo = 1
        `,
        
        // Buscar por código
        findByCode: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE p.codigo = @codigo
            AND p.activo = 1
        `,
        
        // Listar todos los productos
        listAll: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE p.activo = 1
            ORDER BY p.destacado DESC, p.nombre
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Listar por categoría
        listByCategory: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE c.nombre LIKE '%' + @categoria + '%'
            AND p.activo = 1
            ORDER BY p.destacado DESC, p.nombre
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Listar productos destacados
        listFeatured: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE p.destacado = 1
            AND p.activo = 1
            ORDER BY p.fecha_creacion DESC
            OFFSET 0 ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Buscar productos
        search: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE (p.nombre LIKE '%' + @query + '%'
                OR p.descripcion LIKE '%' + @query + '%'
                OR c.nombre LIKE '%' + @query + '%'
                OR p.marca LIKE '%' + @query + '%')
            AND p.activo = 1
            ORDER BY 
                CASE WHEN p.nombre LIKE '%' + @query + '%' THEN 1 ELSE 2 END,
                p.destacado DESC,
                p.nombre
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Actualizar producto
        update: `
            UPDATE Productos
            SET nombre = @nombre,
                descripcion = @descripcion,
                precio = @precio,
                precio_anterior = @precio_anterior,
                stock = @stock,
                stock_minimo = @stock_minimo,
                id_categoria = @id_categoria,
                marca = @marca,
                peso = @peso,
                presentacion = @presentacion,
                destacado = @destacado,
                descuento = @descuento,
                imagen_url = @imagen_url,
                fecha_actualizacion = GETDATE()
            WHERE id_producto = @id_producto
            AND activo = 1
        `,
        
        // Actualizar stock
        updateStock: `
            UPDATE Productos
            SET stock = stock - @cantidad,
                fecha_actualizacion = GETDATE()
            WHERE id_producto = @id_producto
            AND stock >= @cantidad
            AND activo = 1
        `,
        
        // Desactivar producto
        deactivate: `
            UPDATE Productos
            SET activo = 0,
                fecha_actualizacion = GETDATE()
            WHERE id_producto = @id_producto
        `,
        
        // Contar productos
        countAll: `
            SELECT COUNT(*) as total
            FROM Productos
            WHERE activo = 1
        `,
        
        // Contar por categoría
        countByCategory: `
            SELECT COUNT(*) as total
            FROM Productos p
            JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE c.nombre LIKE '%' + @categoria + '%'
            AND p.activo = 1
        `,
        
        // Productos con bajo stock
        lowStock: `
            SELECT p.*, c.nombre as categoria_nombre
            FROM Productos p
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE p.stock <= p.stock_minimo
            AND p.activo = 1
            ORDER BY p.stock ASC
        `
    },
    
    // ========== CARRITO ==========
    carrito: {
        // Agregar al carrito
        add: `
            IF EXISTS (
                SELECT 1 FROM Carrito 
                WHERE id_usuario = @id_usuario 
                AND id_producto = @id_producto
            )
            BEGIN
                UPDATE Carrito
                SET cantidad = cantidad + @cantidad,
                    fecha_agregado = GETDATE()
                WHERE id_usuario = @id_usuario
                AND id_producto = @id_producto
            END
            ELSE
            BEGIN
                INSERT INTO Carrito (
                    id_usuario, id_producto, cantidad, 
                    precio_unitario, fecha_agregado
                ) VALUES (
                    @id_usuario, @id_producto, @cantidad,
                    @precio_unitario, GETDATE()
                )
            END
        `,
        
        // Obtener carrito del usuario
        getByUser: `
            SELECT c.*, p.nombre, p.imagen_url, p.precio as precio_actual
            FROM Carrito c
            JOIN Productos p ON c.id_producto = p.id_producto
            WHERE c.id_usuario = @id_usuario
            ORDER BY c.fecha_agregado DESC
        `,
        
        // Actualizar cantidad
        updateQuantity: `
            UPDATE Carrito
            SET cantidad = @cantidad,
                fecha_agregado = GETDATE()
            WHERE id_usuario = @id_usuario
            AND id_producto = @id_producto
        `,
        
        // Eliminar del carrito
        remove: `
            DELETE FROM Carrito
            WHERE id_usuario = @id_usuario
            AND id_producto = @id_producto
        `,
        
        // Vaciar carrito
        clear: `
            DELETE FROM Carrito
            WHERE id_usuario = @id_usuario
        `,
        
        // Contar items en carrito
        countItems: `
            SELECT SUM(cantidad) as total_items
            FROM Carrito
            WHERE id_usuario = @id_usuario
        `,
        
        // Calcular total del carrito
        calculateTotal: `
            SELECT SUM(cantidad * precio_unitario) as total
            FROM Carrito
            WHERE id_usuario = @id_usuario
        `
    },
    
    // ========== SERVICIOS ==========
    servicios: {
        // Listar todos los servicios
        listAll: `
            SELECT *
            FROM Servicios
            WHERE disponible = 1
            ORDER BY categoria, precio
        `,
        
        // Buscar por ID
        findById: `
            SELECT *
            FROM Servicios
            WHERE id_servicio = @id_servicio
            AND disponible = 1
        `,
        
        // Listar por categoría
        listByCategory: `
            SELECT *
            FROM Servicios
            WHERE categoria = @categoria
            AND disponible = 1
            ORDER BY precio
        `,
        
        // Contar servicios
        countAll: `
            SELECT COUNT(*) as total
            FROM Servicios
            WHERE disponible = 1
        `
    },
    
    // ========== CITAS ==========
    citas: {
        // Crear cita
        create: `
            INSERT INTO Citas (
                id_usuario, id_servicio, id_veterinario,
                mascota_nombre, mascota_tipo, mascota_edad,
                fecha, hora, estado, observaciones
            ) VALUES (
                @id_usuario, @id_servicio, @id_veterinario,
                @mascota_nombre, @mascota_tipo, @mascota_edad,
                @fecha, @hora, 'pendiente', @observaciones
            )
            SELECT SCOPE_IDENTITY() as id_cita;
        `,
        
        // Obtener cita por ID
        findById: `
            SELECT c.*, s.nombre as servicio_nombre, s.precio as servicio_precio,
                   u.nombre as veterinario_nombre
            FROM Citas c
            JOIN Servicios s ON c.id_servicio = s.id_servicio
            LEFT JOIN Usuarios u ON c.id_veterinario = u.id_usuario
            WHERE c.id_cita = @id_cita
        `,
        
        // Obtener citas del usuario
        getByUser: `
            SELECT c.*, s.nombre as servicio_nombre, s.precio as servicio_precio
            FROM Citas c
            JOIN Servicios s ON c.id_servicio = s.id_servicio
            WHERE c.id_usuario = @id_usuario
            ORDER BY c.fecha DESC, c.hora DESC
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Obtener citas por fecha
        getByDate: `
            SELECT c.*, s.nombre as servicio_nombre, s.precio as servicio_precio,
                   u.nombre as cliente_nombre, u.telefono as cliente_telefono
            FROM Citas c
            JOIN Servicios s ON c.id_servicio = s.id_servicio
            JOIN Usuarios u ON c.id_usuario = u.id_usuario
            WHERE c.fecha = @fecha
            AND c.estado IN ('pendiente', 'confirmada')
            ORDER BY c.hora
        `,
        
        // Actualizar estado de cita
        updateStatus: `
            UPDATE Citas
            SET estado = @estado,
                observaciones = @observaciones,
                fecha_actualizacion = GETDATE()
            WHERE id_cita = @id_cita
        `,
        
        // Asignar veterinario
        assignVeterinarian: `
            UPDATE Citas
            SET id_veterinario = @id_veterinario,
                fecha_actualizacion = GETDATE()
            WHERE id_cita = @id_cita
        `,
        
        // Cancelar cita
        cancel: `
            UPDATE Citas
            SET estado = 'cancelada',
                fecha_actualizacion = GETDATE()
            WHERE id_cita = @id_cita
            AND estado IN ('pendiente', 'confirmada')
        `,
        
        // Verificar disponibilidad
        checkAvailability: `
            SELECT COUNT(*) as citas_programadas
            FROM Citas
            WHERE fecha = @fecha
            AND hora = @hora
            AND id_veterinario = @id_veterinario
            AND estado IN ('pendiente', 'confirmada')
        `,
        
        // Contar citas del usuario
        countByUser: `
            SELECT COUNT(*) as total,
                   SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) as pendientes,
                   SUM(CASE WHEN estado = 'confirmada' THEN 1 ELSE 0 END) as confirmadas,
                   SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as completadas,
                   SUM(CASE WHEN estado = 'cancelada' THEN 1 ELSE 0 END) as canceladas
            FROM Citas
            WHERE id_usuario = @id_usuario
        `
    },
    
    // ========== VENTAS ==========
    ventas: {
        // Crear venta
        create: `
            INSERT INTO Ventas (
                id_usuario, subtotal, impuesto, total,
                metodo_pago, direccion_envio, notas, estado
            ) VALUES (
                @id_usuario, @subtotal, @impuesto, @total,
                @metodo_pago, @direccion_envio, @notas, 'pendiente'
            )
            SELECT SCOPE_IDENTITY() as id_venta;
        `,
        
        // Crear detalle de venta
        createDetail: `
            INSERT INTO DetalleVentas (
                id_venta, id_producto, cantidad,
                precio_unitario, subtotal
            ) VALUES (
                @id_venta, @id_producto, @cantidad,
                @precio_unitario, @subtotal
            )
        `,
        
        // Obtener venta por ID
        findById: `
            SELECT v.*, u.nombre as cliente_nombre,
                   u.correo as cliente_email
            FROM Ventas v
            JOIN Usuarios u ON v.id_usuario = u.id_usuario
            WHERE v.id_venta = @id_venta
        `,
        
        // Obtener detalle de venta
        getDetails: `
            SELECT d.*, p.nombre as producto_nombre,
                   p.imagen_url as producto_imagen
            FROM DetalleVentas d
            JOIN Productos p ON d.id_producto = p.id_producto
            WHERE d.id_venta = @id_venta
        `,
        
        // Obtener ventas del usuario
        getByUser: `
            SELECT v.*
            FROM Ventas v
            WHERE v.id_usuario = @id_usuario
            ORDER BY v.fecha_venta DESC
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY
        `,
        
        // Actualizar estado de venta
        updateStatus: `
            UPDATE Ventas
            SET estado = @estado,
                notas = @notas
            WHERE id_venta = @id_venta
        `,
        
        // Contar ventas del usuario
        countByUser: `
            SELECT COUNT(*) as total,
                   SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) as pendientes,
                   SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as completadas,
                   SUM(CASE WHEN estado = 'cancelada' THEN 1 ELSE 0 END) as canceladas
            FROM Ventas
            WHERE id_usuario = @id_usuario
        `
    },
    
    // ========== CATEGORÍAS ==========
    categorias: {
        // Listar todas las categorías
        listAll: `
            SELECT *
            FROM CategoriasProductos
            WHERE activo = 1
            ORDER BY nombre
        `,
        
        // Buscar por ID
        findById: `
            SELECT *
            FROM CategoriasProductos
            WHERE id_categoria = @id_categoria
            AND activo = 1
        `
    },
    
    // ========== FAVORITOS ==========
    favoritos: {
        // Agregar a favoritos
        add: `
            IF NOT EXISTS (
                SELECT 1 FROM Favoritos 
                WHERE id_usuario = @id_usuario 
                AND id_producto = @id_producto
            )
            BEGIN
                INSERT INTO Favoritos (id_usuario, id_producto)
                VALUES (@id_usuario, @id_producto)
            END
        `,
        
        // Eliminar de favoritos
        remove: `
            DELETE FROM Favoritos
            WHERE id_usuario = @id_usuario
            AND id_producto = @id_producto
        `,
        
        // Obtener favoritos del usuario
        getByUser: `
            SELECT f.*, p.nombre, p.precio, p.imagen_url,
                   c.nombre as categoria_nombre
            FROM Favoritos f
            JOIN Productos p ON f.id_producto = p.id_producto
            LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
            WHERE f.id_usuario = @id_usuario
            AND p.activo = 1
            ORDER BY f.fecha_agregado DESC
        `,
        
        // Verificar si es favorito
        isFavorite: `
            SELECT 1 as es_favorito
            FROM Favoritos
            WHERE id_usuario = @id_usuario
            AND id_producto = @id_producto
        `
    },
    
    // ========== ESTADÍSTICAS ==========
    estadisticas: {
        // Ventas por día
        ventasPorDia: `
            SELECT 
                CAST(fecha_venta AS DATE) as fecha,
                COUNT(*) as total_ventas,
                SUM(total) as total_ingresos
            FROM Ventas
            WHERE fecha_venta >= DATEADD(DAY, -30, GETDATE())
            AND estado = 'completada'
            GROUP BY CAST(fecha_venta AS DATE)
            ORDER BY fecha DESC
        `,
        
        // Productos más vendidos
        productosMasVendidos: `
            SELECT 
                p.nombre as producto,
                p.codigo,
                SUM(dv.cantidad) as total_vendido,
                SUM(dv.subtotal) as total_ingresos
            FROM DetalleVentas dv
            JOIN Productos p ON dv.id_producto = p.id_producto
            JOIN Ventas v ON dv.id_venta = v.id_venta
            WHERE v.fecha_venta >= DATEADD(MONTH, -1, GETDATE())
            AND v.estado = 'completada'
            GROUP BY p.id_producto, p.nombre, p.codigo
            ORDER BY total_vendido DESC
            OFFSET 0 ROWS
            FETCH NEXT 10 ROWS ONLY
        `,
        
        // Citas por estado
        citasPorEstado: `
            SELECT 
                estado,
                COUNT(*) as total,
                COUNT(CASE WHEN fecha >= CAST(GETDATE() AS DATE) THEN 1 END) as futuras,
                COUNT(CASE WHEN fecha < CAST(GETDATE() AS DATE) THEN 1 END) as pasadas
            FROM Citas
            GROUP BY estado
            ORDER BY estado
        `,
        
        // Ingresos por servicio
        ingresosPorServicio: `
            SELECT 
                s.nombre as servicio,
                s.categoria,
                COUNT(*) as total_citas,
                SUM(s.precio) as total_ingresos
            FROM Citas c
            JOIN Servicios s ON c.id_servicio = s.id_servicio
            WHERE c.estado = 'completada'
            AND c.fecha >= DATEADD(MONTH, -1, GETDATE())
            GROUP BY s.id_servicio, s.nombre, s.categoria
            ORDER BY total_ingresos DESC
        `
    }
};

module.exports = queries;