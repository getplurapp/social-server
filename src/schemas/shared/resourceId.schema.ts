import { z } from 'zod'
import { objectIdSchema } from '.'

export const resourceIdSchema = z.object({
  id: objectIdSchema,
})

export type ResourceIdRequest = z.infer<typeof resourceIdSchema>
