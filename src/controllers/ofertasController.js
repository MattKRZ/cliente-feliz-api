const pool = require('../config/database');

// CE3 & CE4 - Controladores de Ofertas Laborales

// POST /api/v1/ofertas — Crear nueva oferta laboral (perfil reclutador)
const crearOferta = async (req, res) => {
  const { titulo, descripcion, requisitos, salario_min, salario_max, reclutador_id } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Verificar que el reclutador existe
    const [reclutador] = await conn.query(
      'SELECT id FROM reclutadores WHERE id = ?',
      [reclutador_id]
    );
    if (reclutador.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Reclutador no encontrado' });
    }

    const [resultado] = await conn.query(
      `INSERT INTO ofertas_laborales (titulo, descripcion, requisitos, salario_min, salario_max, reclutador_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [titulo, descripcion, requisitos || null, salario_min || null, salario_max || null, reclutador_id]
    );

    const [nuevaOferta] = await conn.query(
      'SELECT * FROM ofertas_laborales WHERE id = ?',
      [resultado.insertId]
    );

    await conn.commit();
    return res.status(201).json({
      success: true,
      mensaje: 'Oferta laboral creada exitosamente',
      datos: nuevaOferta[0],
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error al crear oferta:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// GET /api/v1/ofertas — Listar todas las ofertas activas (perfil candidato)
const listarOfertas = async (req, res) => {
  try {
    const [ofertas] = await pool.query(
      `SELECT ol.*, r.nombre AS reclutador_nombre
       FROM ofertas_laborales ol
       INNER JOIN reclutadores r ON ol.reclutador_id = r.id
       WHERE ol.activa = 1
       ORDER BY ol.creado_en DESC`
    );
    return res.status(200).json({
      success: true,
      total: ofertas.length,
      datos: ofertas,
    });
  } catch (error) {
    console.error('Error al listar ofertas:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  }
};

// GET /api/v1/ofertas/:id — Obtener oferta por ID
const obtenerOferta = async (req, res) => {
  const { id } = req.params;
  try {
    const [oferta] = await pool.query(
      `SELECT ol.*, r.nombre AS reclutador_nombre
       FROM ofertas_laborales ol
       INNER JOIN reclutadores r ON ol.reclutador_id = r.id
       WHERE ol.id = ?`,
      [id]
    );
    if (oferta.length === 0) {
      return res.status(404).json({ success: false, mensaje: 'Oferta no encontrada' });
    }
    return res.status(200).json({ success: true, datos: oferta[0] });
  } catch (error) {
    console.error('Error al obtener oferta:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  }
};

// PUT /api/v1/ofertas/:id — Editar oferta laboral (perfil reclutador)
const actualizarOferta = async (req, res) => {
  const { id } = req.params;
  const { titulo, descripcion, requisitos, salario_min, salario_max } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [oferta] = await conn.query(
      'SELECT id FROM ofertas_laborales WHERE id = ?',
      [id]
    );
    if (oferta.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Oferta no encontrada' });
    }

    // Solo actualiza los campos enviados en el body
    const campos = [];
    const valores = [];
    if (titulo !== undefined)      { campos.push('titulo = ?');      valores.push(titulo); }
    if (descripcion !== undefined) { campos.push('descripcion = ?'); valores.push(descripcion); }
    if (requisitos !== undefined)  { campos.push('requisitos = ?');  valores.push(requisitos); }
    if (salario_min !== undefined) { campos.push('salario_min = ?'); valores.push(salario_min); }
    if (salario_max !== undefined) { campos.push('salario_max = ?'); valores.push(salario_max); }

    if (campos.length === 0) {
      await conn.rollback();
      return res.status(400).json({ success: false, mensaje: 'No se enviaron campos para actualizar' });
    }

    valores.push(id);
    await conn.query(`UPDATE ofertas_laborales SET ${campos.join(', ')} WHERE id = ?`, valores);

    const [actualizada] = await conn.query('SELECT * FROM ofertas_laborales WHERE id = ?', [id]);

    await conn.commit();
    return res.status(200).json({
      success: true,
      mensaje: 'Oferta actualizada exitosamente',
      datos: actualizada[0],
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error al actualizar oferta:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// PATCH /api/v1/ofertas/:id/desactivar — Desactivar oferta (soft delete, perfil reclutador)
const desactivarOferta = async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [oferta] = await conn.query(
      'SELECT id, activa FROM ofertas_laborales WHERE id = ?',
      [id]
    );
    if (oferta.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, mensaje: 'Oferta no encontrada' });
    }
    if (!oferta[0].activa) {
      await conn.rollback();
      return res.status(409).json({ success: false, mensaje: 'La oferta ya se encuentra inactiva' });
    }

    await conn.query('UPDATE ofertas_laborales SET activa = 0 WHERE id = ?', [id]);

    await conn.commit();
    return res.status(200).json({
      success: true,
      mensaje: 'Oferta desactivada exitosamente',
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error al desactivar oferta:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// GET /api/v1/ofertas/:id/postulantes — Ver postulantes de una oferta (perfil reclutador)
const listarPostulantesDeOferta = async (req, res) => {
  const { id } = req.params;
  try {
    const [oferta] = await pool.query(
      'SELECT id FROM ofertas_laborales WHERE id = ?',
      [id]
    );
    if (oferta.length === 0) {
      return res.status(404).json({ success: false, mensaje: 'Oferta no encontrada' });
    }

    const [postulantes] = await pool.query(
      `SELECT p.id AS postulacion_id, p.estado, p.creado_en, p.actualizado_en,
              c.id AS candidato_id, c.nombre AS candidato_nombre, c.email AS candidato_email, c.telefono
       FROM postulaciones p
       INNER JOIN candidatos c ON p.candidato_id = c.id
       WHERE p.oferta_id = ?
       ORDER BY p.creado_en DESC`,
      [id]
    );
    return res.status(200).json({
      success: true,
      total: postulantes.length,
      datos: postulantes,
    });
  } catch (error) {
    console.error('Error al listar postulantes:', error.message);
    return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
  }
};

module.exports = {
  crearOferta,
  listarOfertas,
  obtenerOferta,
  actualizarOferta,
  desactivarOferta,
  listarPostulantesDeOferta,
};
