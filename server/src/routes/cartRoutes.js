import { Router } from 'express';
import { getCart, addItem, updateQty, removeItem, clearCart } from '../controllers/cartController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { addItemSchema, updateQtySchema } from '../validation/cartSchemas.js';

const router = Router();

router.use(requireAuth); // every cart route is scoped to the authenticated user

router.get('/', getCart);
router.delete('/', clearCart);
router.post('/items', validate(addItemSchema), addItem);
router.patch('/items/:productId', validate(updateQtySchema), updateQty);
router.delete('/items/:productId', removeItem);

export default router;
