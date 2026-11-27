import { pool } from '../db.js';
import { parseId } from '../middleware/validate.js';
import { lockerStatuses } from '../schemas/lockers.js';

const columns = 'locker_id, number, floor, type_id, status';

export async function list(req, res) {
  const { type_id, status } = req.query;
  const typeId = parseId(type_id);
  if (type_id !== undefined && typeId === null) {
    return res.status(400).json({ error: 'Параметр type_id должен быть положительным целым числом' });
  }
  if (status !== undefined && !lockerStatuses.includes(status)) {
    return res.status(400).json({ error: `Допустимые статусы: ${lockerStatuses.join(', ')}` });
  }

  const { rows } = await pool.query(
    `SELECT ${columns} FROM lockers
     WHERE ($1::integer IS NULL OR type_id = $1) AND ($2::text IS NULL OR status = $2)
     ORDER BY locker_id`, [typeId, status ?? null],
  );
  res.json(rows);
}

export async function getById(req, res) {
  const { rows: [locker] } = await pool.query(
    `SELECT ${columns} FROM lockers WHERE locker_id = $1`, [res.locals.id],
  );
  if (!locker) return res.status(404).json({ error: 'Ячейка не найдена' });
  res.json(locker);
}

export async function create(req, res) {
  const { number, floor, type_id } = req.body;
  try {
    const { rows: [locker] } = await pool.query(
      `INSERT INTO lockers (number, floor, type_id) VALUES ($1, $2, $3)
       ON CONFLICT (floor, number) DO NOTHING RETURNING ${columns}`, [number, floor, type_id],
    );
    if (!locker) return res.status(409).json({ error: 'На этом этаже уже есть ячейка с таким номером' });
    res.location(`${req.baseUrl}/${locker.locker_id}`).status(201).json(locker);
  } catch (error) {
    if (error.code !== '23503') throw error;
    res.status(409).json({ error: 'Указанный тип ячейки не существует' });
  }
}

export async function update(req, res) {
  const { number, floor, type_id } = req.body;
  try {
    const { rows: [locker] } = await pool.query(
      `UPDATE lockers SET number = $1, floor = $2, type_id = $3
       WHERE locker_id = $4 RETURNING ${columns}`, [number, floor, type_id, res.locals.id],
    );
    if (!locker) return res.status(404).json({ error: 'Ячейка не найдена' });
    res.json(locker);
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({ error: 'Указанный тип ячейки не существует' });
    }
    if (error.code !== '23505') throw error;
    res.status(409).json({ error: 'На этом этаже уже есть ячейка с таким номером' });
  }
}

export async function remove(req, res) {
  try {
    const { rowCount } = await pool.query('DELETE FROM lockers WHERE locker_id = $1', [res.locals.id]);
    if (!rowCount) return res.status(404).json({ error: 'Ячейка не найдена' });
    res.status(204).end();
  } catch (error) {
    if (error.code !== '23503') throw error;
    res.status(409).json({ error: 'У ячейки есть история аренды' });
  }
}
