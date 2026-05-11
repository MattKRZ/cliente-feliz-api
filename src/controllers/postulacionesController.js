const pool = require('../config/database');

// CE3 & CE4 - Controladores de Postulaciones

// POST /api/v1/postulaciones — Postular a una oferta (perfil candidato)
const crearPostulacion = async (req, res) => {
  const { oferta_id, candidato_id } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Verificar que la oferta existe y está activa
    const [oferta] = await conn.query(
      'SELECT id, activa FROM ofertas_laborales WHERE id = ?',
      [oferta_id]
    );
    if (oferta.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Oferta laboral no encontrada' });
    }
    if (!oferta[0].activa) {
      await conn.rollback();
      return res.status(409).json({ success: false, mensaje: 'La oferta laboral no está activa' });
    }

    // Verificar que el candidato existe
    const [candidato] = await conn.query(
      'SELECT id FROM candidatos WHERE id = ?',
      [candidato_id]
    );
    if (candidato.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Candidato no encontrado' });
    }

    // Verificar que no exista una postulación previa
    const [existente] = await conn.query(
      'SELECT id FROM postulaciones WHERE oferta_id = ? AND candidato_id = ?',
      [oferta_id, candidato_id]
    );
    if (existente.length > 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, mensaje: 'El candidato ya postuló a esta oferta' });
    }

    const [resultado] = await conn.query(
      'INSERT INTO postulaciones (oferta_id, candidato_id, estado) VALUES (?, ?, ?)',
      [oferta_id, candidato_id, 'Postulando']
    );

    // Registrar en historial
    await conn.query(
      `INSERT INTO historial_estados (postulacion_id, estado_anterior, estado_nuevo, comentario)
       VALUES (?, NULL, 'Postulando', 'Postulación creada')`,
      [resultado.insertId]
    );

    const [nueva] = await conn.query(
      'SELECT * FROM postulaciones WHERE id = ?',
      [resultado.insertId]
    );

    await conn.commit();
    return res.status(201).json({
      success: true,
      mensaje: 'Postulación registrada exitosamente',
      datos: nueva[0],
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error al crear postulación:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// GET /api/v1/postulaciones/:id — Ver estado y comentarios de una postulación (perfil candidato)
const obtenerPostulacion = async (req, res) => {
  const { id } = req.params;
  try {
    const [postulacion] = await pool.query(
      `SELECT p.*, ol.titulo AS oferta_titulo, c.nombre AS candidato_nombre
       FROM postulaciones p
       INNER JOIN ofertas_laborales ol ON p.oferta_id = ol.id
       INNER JOIN candidatos c ON p.candidato_id = c.id
       WHERE p.id = ?`,
      [id]
    );
    if (postulacion.length === 0) {
      return res.status(404).json({ success: false, mensaje: 'Postulación no encontrada' });
    }

    const [historial] = await pool.query(
      `SELECT h.estado_anterior, h.estado_nuevo, h.comentario, h.creado_en,
              r.nombre AS reclutador_nombre
       FROM historial_estados h
       LEFT JOIN reclutadores r ON h.reclutador_id = r.id
       WHERE h.postulacion_id = ?
       ORDER BY h.creado_en ASC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      datos: {
        ...postulacion[0],
        historial,
      },
    });
  } catch (error) {
    console.error('Error al obtener postulación:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  }
};

// PATCH /api/v1/postulaciones/:id/estado — Actualizar estado de postulación (perfil reclutador)
const actualizarEstado = async (req, res) => {
  const { id } = req.params;
  const { estado, reclutador_id, comentario } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [postulacion] = await conn.query(
      'SELECT id, estado FROM postulaciones WHERE id = ?',
      [id]
    );
    if (postulacion.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Postulación no encontrada' });
    }

    const estadoAnterior = postulacion[0].estado;
    if (estadoAnterior === estado) {
      await conn.rollback();
      return res.status(409).json({ success: false, mensaje: 'La postulación ya tiene ese estado' });
    }

    const [reclutador] = await conn.query(
      'SELECT id FROM reclutadores WHERE id = ?',
      [reclutador_id]
    );
    if (reclutador.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Reclutador no encontrado' });
    }

    // Actualizar estado
    await conn.query('UPDATE postulaciones SET estado = ? WHERE id = ?', [estado, id]);

    // Registrar en historial
    await conn.query(
      `INSERT INTO historial_estados (postulacion_id, estado_anterior, estado_nuevo, comentario, reclutador_id)
       VALUES (?, ?, ?, ?, ?)`,
      [id, estadoAnterior, estado, comentario || null, reclutador_id]
    );

    const [actualizada] = await conn.query('SELECT * FROM postulaciones WHERE id = ?', [id]);

    await conn.commit();
    return res.status(200).json({
      success: true,
      mensaje: `Estado actualizado de "${estadoAnterior}" a "${estado}"`,
      datos: actualizada[0],
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error al actualizar estado:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// POST /api/v1/postulaciones/:id/comentarios — Agregar comentario (perfil reclutador)
const agregarComentario = async (req, res) => {
  const { id } = req.params;
  const { comentario, reclutador_id } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [postulacion] = await conn.query(
      'SELECT id, estado FROM postulaciones WHERE id = ?',
      [id]
    );
    if (postulacion.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Postulación no encontrada' });
    }

    const [reclutador] = await conn.query(
      'SELECT id FROM reclutadores WHERE id = ?',
      [reclutador_id]
    );
    if (reclutador.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Reclutador no encontrado' });
    }

    const estadoActual = postulacion[0].estado;
    await conn.query(
      `INSERT INTO historial_estados (postulacion_id, estado_anterior, estado_nuevo, comentario, reclutador_id)
       VALUES (?, ?, ?, ?, ?)`,
      [id, estadoActual, estadoActual, comentario, reclutador_id]
    );

    await conn.commit();
    return res.status(201).json({
      success: true,
      mensaje: 'Comentario registrado exitosamente',
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error al agregar comentario:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// GET /api/v1/candidatos/:candidato_id/postulaciones — Ver postulaciones de un candidato
const listarPostulacionesCandidato = async (req, res) => {
  const { candidato_id } = req.params;
  try {
    const [candidato] = await pool.query(
      'SELECT id FROM candidatos WHERE id = ?',
      [candidato_id]
    );
    if (candidato.length === 0) {
      return res.status(404).json({ success: false, mensaje: 'Candidato no encontrado' });
    }

    const [postulaciones] = await pool.query(
      `SELECT p.id, p.estado, p.creado_en, p.actualizado_en,
              ol.id AS oferta_id, ol.titulo AS oferta_titulo, ol.activa
       FROM postulaciones p
       INNER JOIN ofertas_laborales ol ON p.oferta_id = ol.id
       WHERE p.candidato_id = ?
       ORDER BY p.creado_en DESC`,
      [candidato_id]
    );

    return res.status(200).json({
      success: true,
      total: postulaciones.length,
      datos: postulaciones,
    });
  } catch (error) {
    console.error('Error al listar postulaciones del candidato:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  }
};

module.exports = {
  crearPostulacion,
  obtenerPostulacion,
  actualizarEstado,
  agregarComentario,
  listarPostulacionesCandidato,
};
