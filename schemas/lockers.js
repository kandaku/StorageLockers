import { id, object, string } from './common.js';

export const lockerStatuses = ['available', 'occupied'];

export const lockerInput = object({
  number: string(30, 'A-01'),
  floor: { type: 'integer', minimum: -2147483648, maximum: 2147483647, example: 1 },
  type_id: id,
});

export const locker = object({
  locker_id: id,
  ...lockerInput.properties,
  status: { type: 'string', enum: lockerStatuses },
});
