import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test', 'qa'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),

  // Database
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string(),
  DB_NAME: Env.schema.string(),

  // Auth
  JWT_SECRET: Env.schema.string(),
  JWT_EXPIRY: Env.schema.string.optional(),
  API_KEY_SECRET: Env.schema.string(),
  BCRYPT_ROUNDS: Env.schema.number.optional(),

  // CORS
  FRONTEND_URL: Env.schema.string({ format: 'url' }),

  // Storage
  UPLOAD_PATH: Env.schema.string.optional(),
  MAX_FILE_SIZE_MB: Env.schema.number.optional(),
  AZURE_STORAGE_ACCOUNT_NAME: Env.schema.string.optional(),
  AZURE_STORAGE_ACCOUNT_KEY: Env.schema.string.optional(),
  AZURE_STORAGE_CONTAINER_UPLOADS: Env.schema.string.optional(),

  // Rate Limiting
  RATE_LIMIT_GENERAL: Env.schema.number.optional(),
  RATE_LIMIT_AUTH: Env.schema.number.optional(),
  RATE_LIMIT_WINDOW_MS: Env.schema.number.optional(),

  // Logging
  LOG_LEVEL: Env.schema.string.optional(),
})
