import { id, object } from './common.js';

export const rentalStatuses = ['active', 'completed', 'cancelled'];
const dateTime = { type: 'string', format: 'date-time' };

export const rentalInput = object({
  customer_id: id,
  locker_id: id,
  ends_at: { ...dateTime, description: 'Плановая дата окончания с часовым поясом.' },
});

export const rental = object({
  rental_id: id,
  starts_at: dateTime,
  ends_at: dateTime,
  total_cost: { type: 'string', example: '300.00', description: 'Итоговая стоимость в рублях.' },
  status: { type: 'string', enum: rentalStatuses },
  customer_id: id,
  locker_id: id,
});

export const rentalCreated = object({
  ...rental.properties,
  access_code: { type: 'string', pattern: '^[0-9]{6}$', example: '038216' },
});
