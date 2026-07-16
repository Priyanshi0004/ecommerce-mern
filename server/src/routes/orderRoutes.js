import { Router } from 'express';
import { createOrder, listMyOrders, getOrderById } from '../controllers/orderController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema } from '../validation/orderSchemas.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createOrderSchema), createOrder);
router.get('/', listMyOrders);
router.get('/:id', getOrderById);

export default router;
