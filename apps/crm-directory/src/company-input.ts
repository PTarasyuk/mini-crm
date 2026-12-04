import { z } from 'zod'

const optionalText = z.string().trim().nullable().optional()
export const createCompanyInput = z.object({
  name: z.string().trim().min(1),
  taxId: optionalText,
  city: optionalText,
}).strict()
export const updateCompanyInput = createCompanyInput.partial()
  .refine(value => Object.keys(value).length > 0, 'Provide a field to update')

export type CreateCompany = z.infer<typeof createCompanyInput>
export type UpdateCompany = z.infer<typeof updateCompanyInput>

export function normalizeTaxId(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed.replace(/[a-z]/g, char => char.toUpperCase()) : null
}
