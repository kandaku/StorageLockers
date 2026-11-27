import { id, object, string } from './common.js';

export const lockerTypeInput = object({
  name: string(100, 'Малый бокс'),
  size: { ...id, example: 30 },
  price: {
    type: 'string',
    pattern: '^(0|[1-9][0-9]{0,7})([.][0-9]{1,2})?$',
    example: '150.00',
    description: 'Цена за час в рублях, десятичная строка.',
  },
});

export const lockerType = object({ type_id: id, ...lockerTypeInput.properties });
