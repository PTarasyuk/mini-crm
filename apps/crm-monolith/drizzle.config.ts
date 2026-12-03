import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  schema: [
    './src/directory/schema.ts',
    './src/deals/schema.ts',
  ],
  out: './migrations',
})
