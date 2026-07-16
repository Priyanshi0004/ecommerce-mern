import { z } from 'zod';

const nonEmpty = (label, max = 100) => z.string().trim().min(1, `${label} is required`).max(max);

export const createOrderSchema = z.object({
  shippingAddress: z.object({
    fullName: nonEmpty('Full name'),
    line1: nonEmpty('Address line 1'),
    line2: z.string().trim().max(100).default(''),
    city: nonEmpty('City'),
    state: nonEmpty('State'),
    postalCode: nonEmpty('Postal code', 20),
    country: nonEmpty('Country'),
  }),
});
