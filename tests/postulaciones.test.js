/**
 * CE8 - Pruebas unitarias e integración: Postulaciones
 * Casos de uso que cubren los 5 métodos del controlador de postulaciones.
 */

const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');

const OFERTA_ID_VALIDO = 2; // Oferta semilla activa (id=2 del database.sql)
const CANDIDATO_ID_VALIDO = 3; // Valentina Rojas (sin postulaciones previas)
const RECLUTADOR_ID_VALIDO = 2;

let postulacionId;

// ──────────────────────────────────────────────
// CE1 - Crear postulación (POST /api/v1/postulaciones)
// ──────────────────────────────────────────────
describe('POST /api/v1/postulaciones — Crear postulación', () => {
  test('CU-01: Debe crear una postulación válida y retornar 201', async () => {
    const res = await request(app).post('/api/v1/postulaciones').send({
      oferta_id: OFERTA_ID_VALIDO,
      candidato_id: CANDIDATO_ID_VALIDO,
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.datos).toHaveProperty('id');
    expect(res.body.datos.estado).toBe('Postulando');
    postulacionId = res.body.datos.id;
  });

  test('CU-02: Debe retornar 409 si el candidato ya postuló a la misma oferta', async () => {
    const res = await request(app).post('/api/v1/postulaciones').send({
      oferta_id: OFERTA_ID_VALIDO,
      candidato_id: CANDIDATO_ID_VALIDO,
    });
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('CU-03: Debe retornar 400 si falta el campo oferta_id', async () => {
    const res = await request(app).post('/api/v1/postulaciones').send({
      candidato_id: CANDIDATO_ID_VALIDO,
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errores).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo: 'oferta_id' })])
    );
  });

  test('CU-04: Debe retornar 404 si la oferta no existe', async () => {
    const res = await request(app).post('/api/v1/postulaciones').send({
      oferta_id: 99999,
      candidato_id: CANDIDATO_ID_VALIDO,
    });
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE2 - Obtener postulación (GET /api/v1/postulaciones/:id)
// ──────────────────────────────────────────────
describe('GET /api/v1/postulaciones/:id — Obtener postulación con historial', () => {
  test('CU-05: Debe retornar 200 con la postulación y su historial', async () => {
    const res = await request(app).get(`/api/v1/postulaciones/${postulacionId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.datos).toHaveProperty('id', postulacionId);
    expect(Array.isArray(res.body.datos.historial)).toBe(true);
  });

  test('CU-06: Debe retornar 404 si la postulación no existe', async () => {
    const res = await request(app).get('/api/v1/postulaciones/99999');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE3 - Actualizar estado (PATCH /api/v1/postulaciones/:id/estado)
// ──────────────────────────────────────────────
describe('PATCH /api/v1/postulaciones/:id/estado — Actualizar estado', () => {
  test('CU-07: Debe actualizar el estado a "Revisando" y retornar 200', async () => {
    const res = await request(app)
      .patch(`/api/v1/postulaciones/${postulacionId}/estado`)
      .send({ estado: 'Revisando', reclutador_id: RECLUTADOR_ID_VALIDO, comentario: 'Perfil interesante' });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.datos.estado).toBe('Revisando');
  });

  test('CU-08: Debe retornar 409 si el estado enviado es igual al actual', async () => {
    const res = await request(app)
      .patch(`/api/v1/postulaciones/${postulacionId}/estado`)
      .send({ estado: 'Revisando', reclutador_id: RECLUTADOR_ID_VALIDO });
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('CU-09: Debe retornar 400 si el estado enviado no es un valor válido', async () => {
    const res = await request(app)
      .patch(`/api/v1/postulaciones/${postulacionId}/estado`)
      .send({ estado: 'EstadoInexistente', reclutador_id: RECLUTADOR_ID_VALIDO });
    expect(res.statusCode).toBe(400);
    expect(res.body.errores).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo: 'estado' })])
    );
  });
});

// ──────────────────────────────────────────────
// CE4 - Agregar comentario (POST /api/v1/postulaciones/:id/comentarios)
// ──────────────────────────────────────────────
describe('POST /api/v1/postulaciones/:id/comentarios — Agregar comentario', () => {
  test('CU-10: Debe agregar un comentario a una postulación existente y retornar 201', async () => {
    const res = await request(app)
      .post(`/api/v1/postulaciones/${postulacionId}/comentarios`)
      .send({ comentario: 'Candidato citado para entrevista el lunes', reclutador_id: RECLUTADOR_ID_VALIDO });
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
  });

  test('CU-11: Debe retornar 400 si el comentario está vacío', async () => {
    const res = await request(app)
      .post(`/api/v1/postulaciones/${postulacionId}/comentarios`)
      .send({ comentario: '', reclutador_id: RECLUTADOR_ID_VALIDO });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('CU-12: Debe retornar 404 si la postulación no existe', async () => {
    const res = await request(app)
      .post('/api/v1/postulaciones/99999/comentarios')
      .send({ comentario: 'Comentario huérfano', reclutador_id: RECLUTADOR_ID_VALIDO });
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ──────────────────────────────────────────────
// CE5 - Listar postulaciones de un candidato
//       (GET /api/v1/postulaciones/candidato/:candidato_id)
// ──────────────────────────────────────────────
describe('GET /api/v1/postulaciones/candidato/:candidato_id — Postulaciones del candidato', () => {
  test('CU-13: Debe retornar 200 y las postulaciones del candidato', async () => {
    const res = await request(app).get(`/api/v1/postulaciones/candidato/${CANDIDATO_ID_VALIDO}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.datos)).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  test('CU-14: Debe retornar 404 si el candidato no existe', async () => {
    const res = await request(app).get('/api/v1/postulaciones/candidato/99999');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

afterAll(async () => {
  await pool.end();
});
