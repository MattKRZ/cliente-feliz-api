const { Router } = require('express');
const {
  crearPostulacion,
  obtenerPostulacion,
  actualizarEstado,
  agregarComentario,
  listarPostulacionesCandidato,
} = require('../controllers/postulacionesController');
const {
  reglasCrearPostulacion,
  reglasActualizarEstado,
  reglasAgregarComentario,
  reglasParamId,
  reglasParamCandidatoId,
} = require('../middlewares/validarPostulaciones');

const router = Router();

// Ver todas las postulaciones de un candidato — debe ir antes de /:id para evitar colisión
router.get('/candidato/:candidato_id', reglasParamCandidatoId, listarPostulacionesCandidato);

// Postular a una oferta (candidato)
router.post('/', reglasCrearPostulacion, crearPostulacion);

// Ver estado y comentarios de una postulación (candidato)
router.get('/:id', reglasParamId, obtenerPostulacion);

// Actualizar estado de una postulación (reclutador)
router.patch('/:id/estado', reglasActualizarEstado, actualizarEstado);

// Agregar comentario a una postulación (reclutador)
router.post('/:id/comentarios', reglasAgregarComentario, agregarComentario);

module.exports = router;
