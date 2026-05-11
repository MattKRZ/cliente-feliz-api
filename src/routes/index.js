const { Router } = require('express');
const ofertasRoutes = require('./ofertasRoutes');
const postulacionesRoutes = require('./postulacionesRoutes');

const router = Router();

// Rutas de ofertas laborales
router.use('/ofertas', ofertasRoutes);

// Rutas de postulaciones
router.use('/postulaciones', postulacionesRoutes);

module.exports = router;
