const { Router } = require('express');
const {
  crearOferta,
  listarOfertas,
  obtenerOferta,
  actualizarOferta,
  desactivarOferta,
  listarPostulantesDeOferta,
} = require('../controllers/ofertasController');
const {
  reglasCrearOferta,
  reglasActualizarOferta,
  reglasParamId,
} = require('../middlewares/validarOfertas');

const router = Router();

// Listar todas las ofertas activas (candidato)
router.get('/', listarOfertas);

// Obtener una oferta específica por ID
router.get('/:id', reglasParamId, obtenerOferta);

// Ver lista de postulantes de una oferta (reclutador)
router.get('/:id/postulantes', reglasParamId, listarPostulantesDeOferta);

// Crear nueva oferta laboral (reclutador)
router.post('/', reglasCrearOferta, crearOferta);

// Editar oferta existente (reclutador)
router.put('/:id', reglasActualizarOferta, actualizarOferta);

// Desactivar oferta (soft delete, reclutador)
router.patch('/:id/desactivar', reglasParamId, desactivarOferta);

module.exports = router;
