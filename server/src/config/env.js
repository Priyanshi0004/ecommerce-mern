import { z } from 'zod';

// Validated at boot so a missing/blank var fails here with a readable message,
// rather than surfacing later as a 30s hang or a JWT signed with `undefined`.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5050),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  console.error('\nInvalid environment configuration:\n' + lines.join('\n'));
  console.error('\nCopy server/.env.example to server/.env and fill it in.\n');
  process.exit(1);
}

// Warn loudly if the Atlas URI has no database path segment. Without one, Mongo
// silently uses a database literally named "test" — you seed, see "success",
// and then find nothing where you expect it.
const uri = parsed.data.MONGO_URI;
if (/mongodb(\+srv)?:\/\/[^/]+(\/?(\?|$))/.test(uri)) {
  console.warn(
    '\nWarning: MONGO_URI has no database name. Mongo will default to a database called "test".\n' +
      'Add /ecommerce before the "?" — e.g. ...mongodb.net/ecommerce?retryWrites=true&w=majority\n'
  );
}

export const config = Object.freeze(parsed.data);
export const isProd = config.NODE_ENV === 'production';
