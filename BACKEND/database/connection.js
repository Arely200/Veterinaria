const sql = require('mssql');
const config = require('../config');

let pool;

// Conectar a la base de datos
async function connect() {
    try {
        if (pool) {
            return pool;
        }
        
        pool = await sql.connect(config.database);
        console.log('✅ Conectado a SQL Server');
        
        // Verificar conexión
        await pool.request().query('SELECT 1');
        
        return pool;
    } catch (error) {
        console.error('❌ Error de conexión a SQL Server:', error.message);
        throw error;
    }
}

// Obtener conexión
async function getConnection() {
    try {
        return await connect();
    } catch (error) {
        console.error('Error obteniendo conexión:', error);
        throw error;
    }
}

// Ejecutar consulta
async function query(sqlQuery, params = {}) {
    const connection = await getConnection();
    const request = connection.request();
    
    // Agregar parámetros
    Object.keys(params).forEach(key => {
        request.input(key, params[key]);
    });
    
    try {
        const result = await request.query(sqlQuery);
        return result;
    } catch (error) {
        console.error('Error en consulta SQL:', error.message);
        console.error('Consulta:', sqlQuery);
        console.error('Parámetros:', params);
        throw error;
    }
}

// Ejecutar procedimiento almacenado
async function execute(procedureName, params = {}) {
    const connection = await getConnection();
    const request = connection.request();
    
    // Agregar parámetros
    Object.keys(params).forEach(key => {
        request.input(key, params[key]);
    });
    
    try {
        const result = await request.execute(procedureName);
        return result;
    } catch (error) {
        console.error('Error ejecutando procedimiento:', error.message);
        console.error('Procedimiento:', procedureName);
        console.error('Parámetros:', params);
        throw error;
    }
}

// Transacción
async function transaction(callback) {
    const connection = await getConnection();
    const transaction = new sql.Transaction(connection);
    
    try {
        await transaction.begin();
        
        const result = await callback(transaction);
        
        await transaction.commit();
        return result;
    } catch (error) {
        await transaction.rollback();
        console.error('Error en transacción:', error);
        throw error;
    }
}

// Cerrar conexión
async function close() {
    try {
        if (pool) {
            await pool.close();
            console.log('🔌 Conexión a SQL Server cerrada');
            pool = null;
        }
    } catch (error) {
        console.error('Error cerrando conexión:', error);
    }
}

// Salud de la base de datos
async function healthCheck() {
    try {
        const result = await query('SELECT 1 as status');
        return {
            healthy: true,
            message: 'Base de datos conectada correctamente',
            timestamp: new Date().toISOString()
        };
    } catch (error) {
        return {
            healthy: false,
            message: error.message,
            timestamp: new Date().toISOString()
        };
    }
}

// Métodos de ayuda
function mapResult(result) {
    return {
        rows: result.recordset,
        rowCount: result.rowsAffected[0],
        insertId: result.recordset && result.recordset[0] ? 
                  result.recordset[0].id || null : null
    };
}

module.exports = {
    connect,
    getConnection,
    query,
    execute,
    transaction,
    close,
    healthCheck,
    mapResult,
    sql // Exportar sql para tipos de datos
};