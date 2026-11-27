import { Router } from 'express';
import * as controller from '../controllers/locker-types.controller.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { lockerTypeInput } from '../schemas/locker-types.js';

export const lockerTypesRouter = Router();
const validateInput = validateBody(lockerTypeInput);

lockerTypesRouter.get('/', controller.list);
lockerTypesRouter.get('/:id', validateId, controller.getById);
lockerTypesRouter.post('/', validateInput, controller.create);
lockerTypesRouter.put('/:id', validateId, validateInput, controller.update);
lockerTypesRouter.delete('/:id', validateId, controller.remove);
