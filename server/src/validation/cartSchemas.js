import { z } from 'zod';

// The client sends a product id and a quantity. Never a price — if any route
// accepted a price from the body, the whole store would be free.
export const addItemSchema = z.object({
  productId: z.string().min(1, 'productId is required'),
  qty: z.coerce.number().int().min(1).max(99).default(1),
});

export const updateQtySchema = z.object({
  qty: z.coerce.number().int().min(1, 'qty must be at least 1').max(99),
});
