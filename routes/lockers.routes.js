import { Router } from 'express';
import * as controller from '../controllers/lockers.controller.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { lockerInput } from '../schemas/lockers.js';

export const lockersRouter = Router();
const validateInput = validateBody(lockerInput);

lockersRouter.get('/', controller.list);
lockersRouter.get('/:id', validateId, controller.getById);
lockersRouter.post('/', validateInput, controller.create);
lockersRouter.put('/:id', validateId, validateInput, controller.update);
lockersRouter.delete('/:id', validateId, controller.remove);
