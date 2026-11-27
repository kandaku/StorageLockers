import { randomInt } from 'node:crypto';
import { pool, withTransaction } from '../db.js';
import { parseId } from '../middleware/validate.js';
import { rentalStatuses } from '../schemas/rentals.js';

const columns = 'rental_id, starts_at, ends_at, total_cost, status, customer_id, locker_id';

export async function list(req, res) {
  const { locker_id, customer_id, status } = req.query;
  const lockerId = parseId(locker_id);
  const customerId = parseId(customer_id);
  if (locker_id !== undefined && lockerId === null) {
    return res.status(400).json({ error: 'Параметр locker_id должен быть положительным целым числом' });
  }
  if (customer_id !== undefined && customerId === null) {
    return res.status(400).json({ error: 'Параметр customer_id должен быть положительным целым числом' });
  }
  if (status !== undefined && !rentalStatuses.includes(status)) {
    return res.status(400).json({ error: `Допустимые статусы: ${rentalStatuses.join(', ')}` });
  }

  const { rows } = await pool.query(
    `SELECT ${columns} FROM rentals
     WHERE ($1::integer IS NULL OR locker_id = $1)
       AND ($2::integer IS NULL OR customer_id = $2)
       AND ($3::text IS NULL OR status = $3)
     ORDER BY rental_id DESC`, [lockerId, customerId, status ?? null],
  );
  res.json(rows);
}

export async function getById(req, res) {
  const { rows: [rental] } = await pool.query(
    `SELECT ${columns} FROM rentals WHERE rental_id = $1`, [res.locals.id],
  );
  if (!rental) return res.status(404).json({ error: 'Аренда не найдена' });
  res.json(rental);
}

export async function create(req, res) {
  const { locker_id, customer_id, ends_at } = req.body;
  const end = new Date(ends_at);
  if (!Number.isFinite(end.getTime())) {
    return res.status(400).json({ error: 'Некорректная дата окончания' });
  }

  const { status, body } = await withTransaction(async (client) => {
    const { rows: [locker] } = await client.query(
      `SELECT l.status, t.price
       FROM lockers l JOIN locker_types t USING (type_id)
       WHERE l.locker_id = $1 FOR UPDATE OF l`, [locker_id],
    );
    if (!locker) return { status: 404, body: { error: 'Ячейка не найдена' } };
    if (locker.status !== 'available') return { status: 409, body: { error: 'Ячейка занята' } };

    const { rowCount } = await client.query(
      'SELECT customer_id FROM customers WHERE customer_id = $1 FOR KEY SHARE', [customer_id],
    );
    if (!rowCount) return { status: 404, body: { error: 'Клиент не найден' } };

    const start = new Date();
    if (end <= start) {
      return { status: 400, body: { error: 'Дата окончания должна быть позже начала аренды' } };
    }

    const hours = Math.ceil((end - start) / 3600000);
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const { rows: [rental] } = await client.query(
      `INSERT INTO rentals (starts_at, ends_at, total_cost, access_code, customer_id, locker_id)
       VALUES ($1, $2, $3::numeric * $4::numeric, $5, $6, $7)
       RETURNING ${columns}, access_code`,
      [start, end, hours, locker.price, code, customer_id, locker_id],
    );
    await client.query("UPDATE lockers SET status = 'occupied' WHERE locker_id = $1", [locker_id]);
    return { status: 201, body: rental };
  });

  if (status === 201) {
    res.set('Cache-Control', 'no-store');
    res.location(`${req.baseUrl}/${body.rental_id}`);
  }
  res.status(status).json(body);
}

async function close(res, rentalStatus) {
  const id = res.locals.id;
  const { status, body } = await withTransaction(async (client) => {
    // Оформление и закрытие сначала блокируют ячейку.
    const { rows: [locker] } = await client.query(
      `SELECT l.locker_id FROM lockers l JOIN rentals r USING (locker_id)
       WHERE r.rental_id = $1 FOR UPDATE OF l`, [id],
    );
    if (!locker) return { status: 404, body: { error: 'Аренда не найдена' } };

    const { rows: [rental] } = await client.query(
      `UPDATE rentals SET status = $2 WHERE rental_id = $1 AND status = 'active'
       RETURNING ${columns}`, [id, rentalStatus],
    );
    if (!rental) return { status: 409, body: { error: 'Аренда уже закрыта' } };

    await client.query("UPDATE lockers SET status = 'available' WHERE locker_id = $1", [locker.locker_id]);
    return { status: 200, body: rental };
  });
  res.status(status).json(body);
}

export async function complete(req, res) {
  await close(res, 'completed');
}

export async function cancel(req, res) {
  await close(res, 'cancelled');
}
