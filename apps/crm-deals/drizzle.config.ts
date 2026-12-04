import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  schema: ['./src/schema.ts', './src/outbox/schema.ts', './src/events/company-projection-schema.ts'],
  out: './migrations',
})
