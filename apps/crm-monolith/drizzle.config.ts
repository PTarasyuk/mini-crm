import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  schema: [
    './src/directory/schema.ts',
    './src/deals/schema.ts',
    './src/activities/schema.ts',
    './src/auth/schema.ts',
  ],
  out: './migrations',
})
