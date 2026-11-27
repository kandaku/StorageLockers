import { Router } from 'express';
import * as controller from '../controllers/rentals.controller.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { rentalInput } from '../schemas/rentals.js';

export const rentalsRouter = Router();

rentalsRouter.get('/', controller.list);
rentalsRouter.get('/:id', validateId, controller.getById);
rentalsRouter.post('/', validateBody(rentalInput), controller.create);
rentalsRouter.post('/:id/complete', validateId, controller.complete);
rentalsRouter.post('/:id/cancel', validateId, controller.cancel);
