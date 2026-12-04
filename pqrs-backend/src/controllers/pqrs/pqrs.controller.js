// src/controllers/pqrs/pqrs.controller.js
const { Op } = require('sequelize');
const {
  sequelize, Pqrs, PqrsType, PqrsStatus, User,
} = require('../../models');
const { ok, fail } = require('../../utils/response');

/* ============================================================
 * Constantes / helpers
 * ============================================================ */

const STATUS_RADICADA = 1;
const STATUS_EN_PROCESO = 2;
const ESTADOS_FINALES = [3, 4, 5]; // Resuelta, Cerrada, Rechazada
const STAFF_ROLE_IDS = [1, 3]; // 1 = admin, 3 = manager: ven todos los PQRS

function isPrivileged(req) {
  return STAFF_ROLE_IDS.includes(req.permissionContext?.role_id);
}

function isDuplicateTrackingError(err) {
  return (
    err?.name === 'SequelizeUniqueConstraintError'
    || err?.original?.code === 'ER_DUP_ENTRY'
    || err?.parent?.errno === 1062
  );
}

/**
 * Genera el siguiente radicado PQRS-YYYY-NNNNN de forma segura.
 * Se ejecuta DENTRO de la transacción de creación. El índice UNIQUE
 * de `tracking_number` + reintento con nuevo correlativo evita colisiones
 * aunque dos peticiones concurrentes calculen el mismo número.
 */
async function nextTrackingNumber(prefix, transaction) {
  const [rows] = await sequelize.query(
    `SELECT MAX(CAST(SUBSTRING(tracking_number, 11, 5) AS UNSIGNED)) AS last_number
       FROM pqrs
      WHERE tracking_number LIKE :prefix`,
    { replacements: { prefix: `${prefix}%` }, transaction }
  );
  const last = Number(rows[0]?.last_number) || 0;
  return `${prefix}${String(last + 1).padStart(5, '0')}`;
}

/** Include estándar para respuestas. */
function pqrsInclude() {
  return [
    { model: PqrsType, as: 'type', attributes: ['id', 'name'] },
    { model: PqrsStatus, as: 'status', attributes: ['id', 'name', 'color'] },
    { model: User, as: 'creator', attributes: ['id', 'username', 'email'] },
    { model: User, as: 'assignee', attributes: ['id', 'username', 'email'], required: false },
  ];
}

/** Formato de respuesta. */
function formatPqrs(p) {
  const json = p.toJSON();
  return {
    id: json.id,
    tracking_number: json.tracking_number,
    user_id: json.user_id,
    pqrs_type_id: json.pqrs_type_id,
    pqrs_status_id: json.pqrs_status_id,
    assigned_to: json.assigned_to,
    subject: json.subject,
    description: json.description,
    created_at: json.created_at,
    updated_at: json.updated_at,
    type: json.type,
    status: json.status,
    creator: json.creator,
    assignee: json.assignee || null,
  };
}

/* ============================================================
 * GET /pqrs (Listar)
 * ============================================================ */
async function list(req, res, next) {
  try {
    const {
      page, limit, pqrs_status_id, pqrs_type_id, assigned_to, q, sort, order,
    } = req.query;

    const conditions = [];
    if (pqrs_status_id) conditions.push({ pqrs_status_id });
    if (pqrs_type_id) conditions.push({ pqrs_type_id });
    if (assigned_to) conditions.push({ assigned_to });
    if (q) {
      conditions.push({
        [Op.or]: [
          { tracking_number: { [Op.like]: `%${q}%` } },
          { subject: { [Op.like]: `%${q}%` } },
          { description: { [Op.like]: `%${q}%` } },
        ],
      });
    }

    // Visibilidad: admin y manager ven todo; los demás solo lo propio o lo asignado.
    // Se agrega como condición independiente para no sobrescribir la búsqueda `q`
    // ni los filtros explícitos (Op.and).
    if (!isPrivileged(req)) {
      conditions.push({
        [Op.or]: [
          { user_id: req.auth.user_id },
          { assigned_to: req.auth.user_id },
        ],
      });
    }

    const where = conditions.length ? { [Op.and]: conditions } : {};
    const offset = (page - 1) * limit;

    const { count, rows } = await Pqrs.findAndCountAll({
      where,
      include: pqrsInclude(),
      order: [[sort, order]],
      limit,
      offset,
      distinct: true, // necesario por los JOIN de include
    });

    return ok(res, {
      pqrs: rows.map(formatPqrs),
      pagination: {
        total: count,
        page,
        limit,
        pages: Math.ceil(count / limit),
      },
    }, 'Listado de PQRS');
  } catch (err) { return next(err); }
}

/* ============================================================
 * GET /pqrs/:id
 * ============================================================ */
async function getOne(req, res, next) {
  try {
    const id = Number(req.params.id);
    const pqrs = await Pqrs.findByPk(id, { include: pqrsInclude() });
    if (!pqrs) return fail(res, 'PQRS no encontrado', 404);

    if (!isPrivileged(req)
      && pqrs.user_id !== req.auth.user_id
      && pqrs.assigned_to !== req.auth.user_id) {
      return fail(res, 'No tienes permiso para ver este PQRS', 403);
    }

    return ok(res, { pqrs: formatPqrs(pqrs) }, 'Detalle PQRS');
  } catch (err) { return next(err); }
}

/* ============================================================
 * POST /pqrs (Crear/Radicar)
 * ============================================================ */
async function create(req, res, next) {
  const prefix = `PQRS-${new Date().getFullYear()}-`;
  const MAX_RETRIES = 5;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const t = await sequelize.transaction();
    try {
      const { pqrs_type_id, subject, description } = req.body;
      const { user_id } = req.auth;

      const type = await PqrsType.findByPk(pqrs_type_id, { transaction: t });
      if (!type) {
        await t.rollback();
        return fail(res, 'Tipo de PQRS no válido', 400);
      }

      const tracking_number = await nextTrackingNumber(prefix, t);

      const pqrs = await Pqrs.create({
        tracking_number,
        user_id,
        pqrs_type_id,
        pqrs_status_id: STATUS_RADICADA,
        subject,
        description,
      }, { transaction: t });

      await t.commit();

      const full = await Pqrs.findByPk(pqrs.id, { include: pqrsInclude() });
      return ok(res, { pqrs: formatPqrs(full) }, 'PQRS radicada correctamente', 201);
    } catch (err) {
      if (t.finished) {
        // ya se hizo commit/rollback dentro del try
      } else {
        await t.rollback();
      }
      if (isDuplicateTrackingError(err) && attempt < MAX_RETRIES) continue;
      if (isDuplicateTrackingError(err)) {
        return fail(res, 'No se pudo generar un radicado único, intente nuevamente', 409);
      }
      return next(err);
    }
  }
  return fail(res, 'No se pudo generar un radicado único, intente nuevamente', 409);
}

/* ============================================================
 * PATCH /pqrs/:id/status
 * ============================================================ */
async function changeStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { pqrs_status_id } = req.body;
    const pqrs = await Pqrs.findByPk(id);
    if (!pqrs) return fail(res, 'PQRS no encontrado', 404);

    const newStatus = await PqrsStatus.findByPk(pqrs_status_id);
    if (!newStatus) return fail(res, 'Estado no válido', 400);

    if (ESTADOS_FINALES.includes(pqrs.pqrs_status_id)
      && pqrs_status_id === STATUS_RADICADA) {
      return fail(res, 'No se puede volver al estado "Radicada"', 409);
    }

    await pqrs.update({ pqrs_status_id });

    const full = await Pqrs.findByPk(id, { include: pqrsInclude() });
    return ok(res, { pqrs: formatPqrs(full) }, `Estado actualizado a "${newStatus.name}"`);
  } catch (err) { return next(err); }
}

/* ============================================================
 * PATCH /pqrs/:id/assign
 * ============================================================ */
async function assign(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { assigned_to } = req.body;

    const assignee = await User.findByPk(assigned_to);
    if (!assignee) return fail(res, 'El usuario a asignar no existe', 400);

    const pqrs = await Pqrs.findByPk(id);
    if (!pqrs) return fail(res, 'PQRS no encontrado', 404);

    const updateData = { assigned_to };
    if (!ESTADOS_FINALES.includes(pqrs.pqrs_status_id)) {
      updateData.pqrs_status_id = STATUS_EN_PROCESO;
    }

    await pqrs.update(updateData);
    const full = await Pqrs.findByPk(id, { include: pqrsInclude() });
    return ok(res, { pqrs: formatPqrs(full) }, 'PQRS asignado correctamente');
  } catch (err) { return next(err); }
}

/* ============================================================
 * DELETE /pqrs/:id
 * ============================================================ */
async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    const pqrs = await Pqrs.findByPk(id);
    if (!pqrs) return fail(res, 'PQRS no encontrado', 404);

    const admin = isPrivileged(req);
    const creator = pqrs.user_id === req.auth.user_id;

    if (!admin && !creator) {
      return fail(res, 'No tienes permiso para eliminar este PQRS', 403);
    }
    if (!admin && creator && pqrs.pqrs_status_id !== STATUS_RADICADA) {
      return fail(res, 'Solo puedes eliminar PQRS en estado "Radicada"', 409);
    }

    await pqrs.destroy(); // ON DELETE CASCADE elimina sus responses
    return ok(res, null, 'PQRS eliminado');
  } catch (err) { return next(err); }
}

module.exports = { list, getOne, create, changeStatus, assign, remove };
