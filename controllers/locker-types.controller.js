import { pool } from '../db.js';

const columns = 'type_id, name, size, price';

export async function list(req, res) {
  const { rows } = await pool.query(`SELECT ${columns} FROM locker_types ORDER BY type_id`);
  res.json(rows);
}

export async function getById(req, res) {
  const { rows: [type] } = await pool.query(
    `SELECT ${columns} FROM locker_types WHERE type_id = $1`, [res.locals.id],
  );
  if (!type) return res.status(404).json({ error: 'Тип ячейки не найден' });
  res.json(type);
}

export async function create(req, res) {
  const { name, size, price } = req.body;
  const { rows: [type] } = await pool.query(
    `INSERT INTO locker_types (name, size, price) VALUES ($1, $2, $3)
     ON CONFLICT (name) DO NOTHING RETURNING ${columns}`, [name, size, price],
  );
  if (!type) return res.status(409).json({ error: 'Тип ячейки с таким названием уже существует' });
  res.location(`${req.baseUrl}/${type.type_id}`).status(201).json(type);
}

export async function update(req, res) {
  const { name, size, price } = req.body;
  try {
    const { rows: [type] } = await pool.query(
      `UPDATE locker_types SET name = $1, size = $2, price = $3
       WHERE type_id = $4 RETURNING ${columns}`, [name, size, price, res.locals.id],
    );
    if (!type) return res.status(404).json({ error: 'Тип ячейки не найден' });
    res.json(type);
  } catch (error) {
    if (error.code !== '23505') throw error;
    res.status(409).json({ error: 'Тип ячейки с таким названием уже существует' });
  }
}

export async function remove(req, res) {
  try {
    const { rowCount } = await pool.query('DELETE FROM locker_types WHERE type_id = $1', [res.locals.id]);
    if (!rowCount) return res.status(404).json({ error: 'Тип ячейки не найден' });
    res.status(204).end();
  } catch (error) {
    if (error.code !== '23503') throw error;
    res.status(409).json({ error: 'Этот тип используется ячейками' });
  }
}
