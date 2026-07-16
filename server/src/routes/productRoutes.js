import { Router } from 'express';
import { listProducts, getProductById, getCategories } from '../controllers/productController.js';
import { validate } from '../middleware/validate.js';
import { productQuerySchema } from '../validation/productSchemas.js';

const router = Router();

router.get('/', validate(productQuerySchema, 'query'), listProducts);
// Declared before '/:id' so "meta" is not parsed as an id.
router.get('/meta/categories', getCategories);
router.get('/:id', getProductById);

export default router;
