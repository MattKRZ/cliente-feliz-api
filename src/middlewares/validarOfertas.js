const { body, param, validationResult } = require('express-validator');

// Retorna los errores de validación como respuesta JSON 400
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

const reglasCrearOferta = [
  body('titulo')
    .notEmpty().withMessage('El título es obligatorio')
    .isLength({ max: 200 }).withMessage('El título no puede superar 200 caracteres'),
  body('descripcion')
    .notEmpty().withMessage('La descripción es obligatoria'),
  body('reclutador_id')
    .notEmpty().withMessage('El reclutador_id es obligatorio')
    .isInt({ min: 1 }).withMessage('El reclutador_id debe ser un entero positivo'),
  body('salario_min')
    .optional()
    .isFloat({ min: 0 }).withMessage('salario_min debe ser un número positivo'),
  body('salario_max')
    .optional()
    .isFloat({ min: 0 }).withMessage('salario_max debe ser un número positivo'),
  manejarErroresValidacion,
];

const reglasActualizarOferta = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
  body('titulo')
    .optional()
    .isLength({ min: 1, max: 200 }).withMessage('El título no puede estar vacío ni superar 200 caracteres'),
  body('descripcion')
    .optional()
    .isLength({ min: 1 }).withMessage('La descripción no puede estar vacía'),
  body('salario_min')
    .optional()
    .isFloat({ min: 0 }).withMessage('salario_min debe ser un número positivo'),
  body('salario_max')
    .optional()
    .isFloat({ min: 0 }).withMessage('salario_max debe ser un número positivo'),
  manejarErroresValidacion,
];

const reglasParamId = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
  manejarErroresValidacion,
];

module.exports = {
  reglasCrearOferta,
  reglasActualizarOferta,
  reglasParamId,
};
