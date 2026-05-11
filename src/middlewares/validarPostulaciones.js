const { body, param, validationResult } = require('express-validator');

const ESTADOS_VALIDOS = [
  'Postulando',
  'Revisando',
  'Entrevista Psicológica',
  'Entrevista Personal',
  'Seleccionado',
  'Descartado',
];

const manejarErroresValidacion = (req, res, next) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({
      success: false,
      mensaje: 'Datos de entrada inválidos',
      errores: errores.array().map((e) => ({ campo: e.path, mensaje: e.msg })),
    });
  }
  next();
};

const reglasCrearPostulacion = [
  body('oferta_id')
    .notEmpty().withMessage('El oferta_id es obligatorio')
    .isInt({ min: 1 }).withMessage('El oferta_id debe ser un entero positivo'),
  body('candidato_id')
    .notEmpty().withMessage('El candidato_id es obligatorio')
    .isInt({ min: 1 }).withMessage('El candidato_id debe ser un entero positivo'),
  manejarErroresValidacion,
];

const reglasActualizarEstado = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
  body('estado')
    .notEmpty().withMessage('El estado es obligatorio')
    .isIn(ESTADOS_VALIDOS).withMessage(`Estado inválido. Valores permitidos: ${ESTADOS_VALIDOS.join(', ')}`),
  body('reclutador_id')
    .notEmpty().withMessage('El reclutador_id es obligatorio')
    .isInt({ min: 1 }).withMessage('El reclutador_id debe ser un entero positivo'),
  body('comentario')
    .optional()
    .isLength({ max: 1000 }).withMessage('El comentario no puede superar 1000 caracteres'),
  manejarErroresValidacion,
];

const reglasAgregarComentario = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
  body('comentario')
    .notEmpty().withMessage('El comentario es obligatorio')
    .isLength({ max: 1000 }).withMessage('El comentario no puede superar 1000 caracteres'),
  body('reclutador_id')
    .notEmpty().withMessage('El reclutador_id es obligatorio')
    .isInt({ min: 1 }).withMessage('El reclutador_id debe ser un entero positivo'),
  manejarErroresValidacion,
];

const reglasParamId = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
  manejarErroresValidacion,
];

const reglasParamCandidatoId = [
  param('candidato_id').isInt({ min: 1 }).withMessage('El candidato_id debe ser un entero positivo'),
  manejarErroresValidacion,
];

module.exports = {
  reglasCrearPostulacion,
  reglasActualizarEstado,
  reglasAgregarComentario,
  reglasParamId,
  reglasParamCandidatoId,
  ESTADOS_VALIDOS,
};
