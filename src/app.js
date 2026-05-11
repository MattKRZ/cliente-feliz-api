require('dotenv').config();
const express = require('express');
const routes = require('./routes');

const app = express();

// Parsear JSON en el cuerpo de las peticiones
app.use(express.json());

// Ruta base de la API (versionada)
app.use('/api/v1', routes);

// Ruta de health check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, mensaje: 'API Cliente Feliz operativa', version: '1.0.0' });
});

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({ success: false, mensaje: 'Ruta no encontrada' });
});

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err.message);
  res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;

// Solo escucha el servidor si el archivo se ejecuta directamente (no en tests)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log(`API disponible en http://localhost:${PORT}/api/v1`);
  });
}

module.exports = app;
