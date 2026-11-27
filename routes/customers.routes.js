import { Router } from 'express';
import * as controller from '../controllers/customers.controller.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { customerInput } from '../schemas/customers.js';

export const customersRouter = Router();
const validateInput = validateBody(customerInput);

customersRouter.get('/', controller.list);
customersRouter.get('/:id', validateId, controller.getById);
customersRouter.post('/', validateInput, controller.create);
customersRouter.put('/:id', validateId, validateInput, controller.update);
customersRouter.delete('/:id', validateId, controller.remove);
