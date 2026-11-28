const app = require('./app');
// Importar la inicialización correspondiente según el momento:
const { inicializarDB } = require('./config/jsonDb');
const db = require('./config/sqliteDb'); // Solo con require ya crea la tabla
const { initDB } = require('./config/mysqlDb');

const PORT = process.env.PORT || 3000;

const start = async () => {
    try {
        await inicializarDB(); // Crea data/productos.json si no existe
        await initDB(); // Crea la tabla productos en MySQL si no existe
        app.listen(PORT, () => console.log(`🚀 Servidor en http://localhost:${PORT}`));
    } catch (error) {
        console.error('❌ Error al iniciar:', error.message);
        process.exit(1);
    }
};

start();