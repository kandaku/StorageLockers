import { id, object, string } from './common.js';

export const customerInput = object({
  full_name: string(200, 'Иванов Иван Иванович'),
  phone: string(30, '+79991234567'),
  email: { ...string(254, 'ivan@example.com'), format: 'email' },
});

export const customer = object({ customer_id: id, ...customerInput.properties });
