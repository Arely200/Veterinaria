const db = require('../database/connection');
const queries = require('../database/queries');

// Controlador de productos
const productController = {
    // Obtener todos los productos
    async getAllProducts(req, res) {
        try {
            const { page = 1, limit = 20, category, search, destacado } = req.query;
            const offset = (page - 1) * limit;
            
            let result;
            let countResult;
            
            if (search) {
                // Búsqueda por texto
                result = await db.query(queries.productos.search, {
                    query: search,
                    offset: parseInt(offset),
                    limit: parseInt(limit)
                });
                
                countResult = await db.query(
                    `SELECT COUNT(*) as total FROM Productos p
                     LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
                     WHERE (p.nombre LIKE '%' + @query + '%'
                        OR p.descripcion LIKE '%' + @query + '%'
                        OR c.nombre LIKE '%' + @query + '%')
                     AND p.activo = 1`,
                    { query: search }
                );
                
            } else if (category) {
                // Filtrar por categoría
                result = await db.query(queries.productos.listByCategory, {
                    categoria: category,
                    offset: parseInt(offset),
                    limit: parseInt(limit)
                });
                
                countResult = await db.query(queries.productos.countByCategory, {
                    categoria: category
                });
                
            } else if (destacado === 'true') {
                // Productos destacados
                result = await db.query(queries.productos.listFeatured, {
                    limit: parseInt(limit)
                });
                
                countResult = { rows: [{ total: result.rows.length }] };
                
            } else {
                // Todos los productos
                result = await db.query(queries.productos.listAll, {
                    offset: parseInt(offset),
                    limit: parseInt(limit)
                });
                
                countResult = await db.query(queries.productos.countAll);
            }
            
            const total = countResult.rows[0].total;
            const totalPages = Math.ceil(total / limit);
            
            res.json({
                success: true,
                data: result.rows,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    totalPages,
                    hasNextPage: page < totalPages,
                    hasPrevPage: page > 1
                }
            });
            
        } catch (error) {
            console.error('Error obteniendo productos:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener producto por ID
    async getProductById(req, res) {
        try {
            const { id } = req.params;
            
            const result = await db.query(queries.productos.findById, {
                id_producto: parseInt(id)
            });
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Producto no encontrado'
                });
            }
            
            res.json({
                success: true,
                data: result.rows[0]
            });
            
        } catch (error) {
            console.error('Error obteniendo producto:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener producto por código
    async getProductByCode(req, res) {
        try {
            const { code } = req.params;
            
            const result = await db.query(queries.productos.findByCode, {
                codigo: code
            });
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Producto no encontrado'
                });
            }
            
            res.json({
                success: true,
                data: result.rows[0]
            });
            
        } catch (error) {
            console.error('Error obteniendo producto:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Crear producto (admin)
    async createProduct(req, res) {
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
                precio,
                precio_anterior,
                stock,
                stock_minimo,
                id_categoria,
                codigo,
                imagen_url,
                marca,
                peso,
                presentacion,
                destacado,
                descuento
            } = req.body;
            
            // Validar campos requeridos
            if (!nombre || !precio || !codigo) {
                return res.status(400).json({
                    success: false,
                    error: 'Faltan campos requeridos: nombre, precio, código'
                });
            }
            
            // Verificar si el código ya existe
            const existingProduct = await db.query(queries.productos.findByCode, {
                codigo: codigo
            });
            
            if (existingProduct.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    error: 'El código del producto ya existe'
                });
            }
            
            // Crear producto
            const result = await db.query(queries.productos.create, {
                nombre,
                descripcion: descripcion || '',
                precio: parseFloat(precio),
                precio_anterior: precio_anterior ? parseFloat(precio_anterior) : null,
                stock: stock ? parseInt(stock) : 0,
                stock_minimo: stock_minimo ? parseInt(stock_minimo) : 5,
                id_categoria: id_categoria ? parseInt(id_categoria) : null,
                codigo,
                imagen_url: imagen_url || null,
                marca: marca || null,
                peso: peso || null,
                presentacion: presentacion || null,
                destacado: destacado ? 1 : 0,
                descuento: descuento ? parseFloat(descuento) : 0
            });
            
            const productId = result.rows[0].id_producto;
            
            // Obtener producto creado
            const product = await db.query(queries.productos.findById, {
                id_producto: productId
            });
            
            res.status(201).json({
                success: true,
                message: 'Producto creado exitosamente',
                data: product.rows[0]
            });
            
        } catch (error) {
            console.error('Error creando producto:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Actualizar producto (admin)
    async updateProduct(req, res) {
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
                precio,
                precio_anterior,
                stock,
                stock_minimo,
                id_categoria,
                marca,
                peso,
                presentacion,
                destacado,
                descuento,
                imagen_url
            } = req.body;
            
            // Verificar si el producto existe
            const existingProduct = await db.query(queries.productos.findById, {
                id_producto: parseInt(id)
            });
            
            if (existingProduct.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Producto no encontrado'
                });
            }
            
            // Actualizar producto
            await db.query(queries.productos.update, {
                id_producto: parseInt(id),
                nombre: nombre || existingProduct.rows[0].nombre,
                descripcion: descripcion !== undefined ? descripcion : existingProduct.rows[0].descripcion,
                precio: precio ? parseFloat(precio) : existingProduct.rows[0].precio,
                precio_anterior: precio_anterior !== undefined ? parseFloat(precio_anterior) : existingProduct.rows[0].precio_anterior,
                stock: stock !== undefined ? parseInt(stock) : existingProduct.rows[0].stock,
                stock_minimo: stock_minimo !== undefined ? parseInt(stock_minimo) : existingProduct.rows[0].stock_minimo,
                id_categoria: id_categoria !== undefined ? parseInt(id_categoria) : existingProduct.rows[0].id_categoria,
                marca: marca !== undefined ? marca : existingProduct.rows[0].marca,
                peso: peso !== undefined ? peso : existingProduct.rows[0].peso,
                presentacion: presentacion !== undefined ? presentacion : existingProduct.rows[0].presentacion,
                destacado: destacado !== undefined ? (destacado ? 1 : 0) : existingProduct.rows[0].destacado,
                descuento: descuento !== undefined ? parseFloat(descuento) : existingProduct.rows[0].descuento,
                imagen_url: imagen_url !== undefined ? imagen_url : existingProduct.rows[0].imagen_url
            });
            
            // Obtener producto actualizado
            const product = await db.query(queries.productos.findById, {
                id_producto: parseInt(id)
            });
            
            res.json({
                success: true,
                message: 'Producto actualizado exitosamente',
                data: product.rows[0]
            });
            
        } catch (error) {
            console.error('Error actualizando producto:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Eliminar producto (admin)
    async deleteProduct(req, res) {
        try {
            // Verificar permisos de admin
            if (req.session.userType !== 'admin') {
                return res.status(403).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            const { id } = req.params;
            
            // Verificar si el producto existe
            const existingProduct = await db.query(queries.productos.findById, {
                id_producto: parseInt(id)
            });
            
            if (existingProduct.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Producto no encontrado'
                });
            }
            
            // Desactivar producto (soft delete)
            await db.query(queries.productos.deactivate, {
                id_producto: parseInt(id)
            });
            
            res.json({
                success: true,
                message: 'Producto eliminado exitosamente'
            });
            
        } catch (error) {
            console.error('Error eliminando producto:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener categorías
    async getCategories(req, res) {
        try {
            const result = await db.query(queries.categorias.listAll);
            
            res.json({
                success: true,
                data: result.rows
            });
            
        } catch (error) {
            console.error('Error obteniendo categorías:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Obtener productos con bajo stock (admin)
    async getLowStockProducts(req, res) {
        try {
            // Verificar permisos de admin
            if (req.session.userType !== 'admin') {
                return res.status(403).json({
                    success: false,
                    error: 'No autorizado'
                });
            }
            
            const result = await db.query(queries.productos.lowStock);
            
            res.json({
                success: true,
                data: result.rows
            });
            
        } catch (error) {
            console.error('Error obteniendo productos con bajo stock:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    },
    
    // Buscar productos
    async searchProducts(req, res) {
        try {
            const { q, category, minPrice, maxPrice, sortBy = 'relevance' } = req.query;
            
            if (!q && !category) {
                return res.status(400).json({
                    success: false,
                    error: 'Se requiere un término de búsqueda o categoría'
                });
            }
            
            let query = `
                SELECT p.*, c.nombre as categoria_nombre
                FROM Productos p
                LEFT JOIN CategoriasProductos c ON p.id_categoria = c.id_categoria
                WHERE p.activo = 1
            `;
            
            const params = {};
            const conditions = [];
            
            if (q) {
                conditions.push(`(
                    p.nombre LIKE '%' + @query + '%'
                    OR p.descripcion LIKE '%' + @query + '%'
                    OR c.nombre LIKE '%' + @query + '%'
                    OR p.marca LIKE '%' + @query + '%'
                )`);
                params.query = q;
            }
            
            if (category) {
                conditions.push(`c.nombre LIKE '%' + @category + '%'`);
                params.category = category;
            }
            
            if (minPrice) {
                conditions.push(`p.precio >= @minPrice`);
                params.minPrice = parseFloat(minPrice);
            }
            
            if (maxPrice) {
                conditions.push(`p.precio <= @maxPrice`);
                params.maxPrice = parseFloat(maxPrice);
            }
            
            if (conditions.length > 0) {
                query += ' AND ' + conditions.join(' AND ');
            }
            
            // Ordenar
            switch (sortBy) {
                case 'price-asc':
                    query += ' ORDER BY p.precio ASC';
                    break;
                case 'price-desc':
                    query += ' ORDER BY p.precio DESC';
                    break;
                case 'name-asc':
                    query += ' ORDER BY p.nombre ASC';
                    break;
                case 'name-desc':
                    query += ' ORDER BY p.nombre DESC';
                    break;
                case 'discount':
                    query += ' ORDER BY p.descuento DESC, p.precio ASC';
                    break;
                default: // relevance
                    if (q) {
                        query += ` ORDER BY 
                            CASE WHEN p.nombre LIKE '%' + @query + '%' THEN 1 ELSE 2 END,
                            p.destacado DESC,
                            p.nombre`;
                    } else {
                        query += ' ORDER BY p.destacado DESC, p.nombre';
                    }
            }
            
            const result = await db.query(query, params);
            
            res.json({
                success: true,
                data: result.rows,
                total: result.rows.length
            });
            
        } catch (error) {
            console.error('Error buscando productos:', error);
            res.status(500).json({
                success: false,
                error: 'Error interno del servidor'
            });
        }
    }
};

module.exports = productController;