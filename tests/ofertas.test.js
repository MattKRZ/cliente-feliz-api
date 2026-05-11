/**
 * CE8 - Pruebas unitarias e integración: Ofertas Laborales
 * Casos de uso que cubren los 6 métodos del controlador de ofertas.
 */

const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');

// IDs semilla insertados en database.sql (ajustar si la BD tiene otros valores)
const RECLUTADOR_ID_VALIDO = 1;
const OFERTA_ID_VALIDO = 1;

// ──────────────────────────────────────────────
// CE1 - Crear oferta laboral (POST /api/v1/ofertas)
// ──────────────────────────────────────────────
describe('POST /api/v1/ofertas — Crear oferta laboral', () => {
  test('CU-01: Debe crear una oferta con datos válidos y retornar 201', async () => {
    const body = {
      titulo: 'Agente de Ventas',
      descripcion: 'Venta telefónica de productos financieros',
      requisitos: 'Experiencia mínima 1 año en ventas',
      salario_min: 500000,
      salario_max: 800000,
      reclutador_id: RECLUTADOR_ID_VALIDO,
    };
    const res = await request(app).post('/api/v1/ofertas').send(body);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.datos).toHaveProperty('id');
    expect(res.body.datos.titulo).toBe(body.titulo);
    expect(res.body.datos.activa).toBe(1);
  });

  test('CU-02: Debe retornar 400 si falta el campo "titulo"', async () => {
    const body = { descripcion: 'Sin titulo', reclutador_id: RECLUTADOR_ID_VALIDO };
    const res = await request(app).post('/api/v1/ofertas').send(body);
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errores).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo: 'titulo' })])
    );
  });

  test('CU-03: Debe retornar 404 si el reclutador_id no existe', async () => {
    const body = { titulo: 'Oferta X', descripcion: 'Desc', reclutador_id: 99999 };
    const res = await request(app).post('/api/v1/ofertas').send(body);
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE2 - Listar ofertas activas (GET /api/v1/ofertas)
// ──────────────────────────────────────────────
describe('GET /api/v1/ofertas — Listar ofertas activas', () => {
  test('CU-04: Debe retornar 200 y un arreglo de ofertas activas', async () => {
    const res = await request(app).get('/api/v1/ofertas');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.datos)).toBe(true);
    // Todas las ofertas retornadas deben estar activas
    res.body.datos.forEach((oferta) => {
      expect(oferta.activa).toBe(1);
    });
  });
});

// ──────────────────────────────────────────────
// CE3 - Obtener oferta por ID (GET /api/v1/ofertas/:id)
// ──────────────────────────────────────────────
describe('GET /api/v1/ofertas/:id — Obtener oferta por ID', () => {
  test('CU-05: Debe retornar 200 con la oferta existente', async () => {
    const res = await request(app).get(`/api/v1/ofertas/${OFERTA_ID_VALIDO}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.datos).toHaveProperty('id', OFERTA_ID_VALIDO);
  });

  test('CU-06: Debe retornar 404 si la oferta no existe', async () => {
    const res = await request(app).get('/api/v1/ofertas/99999');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('CU-07: Debe retornar 400 si el ID no es un entero positivo', async () => {
    const res = await request(app).get('/api/v1/ofertas/abc');
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE4 - Actualizar oferta (PUT /api/v1/ofertas/:id)
// ──────────────────────────────────────────────
describe('PUT /api/v1/ofertas/:id — Actualizar oferta', () => {
  test('CU-08: Debe actualizar el título de una oferta y retornar 200', async () => {
    const res = await request(app)
      .put(`/api/v1/ofertas/${OFERTA_ID_VALIDO}`)
      .send({ titulo: 'Ejecutivo Senior de Atención al Cliente' });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.datos.titulo).toBe('Ejecutivo Senior de Atención al Cliente');
  });

  test('CU-09: Debe retornar 400 si no se envía ningún campo para actualizar', async () => {
    const res = await request(app)
      .put(`/api/v1/ofertas/${OFERTA_ID_VALIDO}`)
      .send({});
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('CU-10: Debe retornar 404 si la oferta a actualizar no existe', async () => {
    const res = await request(app)
      .put('/api/v1/ofertas/99999')
      .send({ titulo: 'Oferta fantasma' });
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE5 - Desactivar oferta (PATCH /api/v1/ofertas/:id/desactivar)
// ──────────────────────────────────────────────
describe('PATCH /api/v1/ofertas/:id/desactivar — Desactivar oferta', () => {
  test('CU-11: Debe desactivar una oferta activa y retornar 200', async () => {
    // Primero crear una oferta para desactivarla sin afectar la semilla
    const crearRes = await request(app).post('/api/v1/ofertas').send({
      titulo: 'Oferta a desactivar',
      descripcion: 'Prueba de desactivación',
      reclutador_id: RECLUTADOR_ID_VALIDO,
    });
    const id = crearRes.body.datos.id;

    const res = await request(app).patch(`/api/v1/ofertas/${id}/desactivar`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('CU-12: Debe retornar 409 si la oferta ya está inactiva', async () => {
    // Desactivar la misma oferta dos veces
    const crearRes = await request(app).post('/api/v1/ofertas').send({
      titulo: 'Oferta a desactivar bis',
      descripcion: 'Prueba doble desactivación',
      reclutador_id: RECLUTADOR_ID_VALIDO,
    });
    const id = crearRes.body.datos.id;
    await request(app).patch(`/api/v1/ofertas/${id}/desactivar`);
    const res = await request(app).patch(`/api/v1/ofertas/${id}/desactivar`);
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE6 - Listar postulantes de oferta (GET /api/v1/ofertas/:id/postulantes)
// ──────────────────────────────────────────────
describe('GET /api/v1/ofertas/:id/postulantes — Listar postulantes', () => {
  test('CU-13: Debe retornar 200 y la lista de postulantes de una oferta válida', async () => {
    const res = await request(app).get(`/api/v1/ofertas/${OFERTA_ID_VALIDO}/postulantes`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.datos)).toBe(true);
  });

  test('CU-14: Debe retornar 404 si la oferta no existe', async () => {
    const res = await request(app).get('/api/v1/ofertas/99999/postulantes');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// Cerrar el pool al terminar los tests
afterAll(async () => {
  await pool.end();
});
