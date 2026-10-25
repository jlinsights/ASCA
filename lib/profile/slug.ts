import { z } from 'zod'
const RESERVED = new Set(['admin', 'api', 'new', 'edit', 'me', 'profile', 'sign-in', 'sign-up'])
export const artistSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine(
    value => !RESERVED.has(value) && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value)
  )
