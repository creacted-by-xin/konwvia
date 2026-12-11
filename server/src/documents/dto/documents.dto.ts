import {z} from 'zod';

export const listDocumentsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    q: z.string().trim().optional(),
    status:z.enum(['pending', 'processing', 'ready', 'failed']).optional(),
    sortBy: z.enum([ 'fileSize', 'uploadeById']).default('uploadeById'),
    sortOrder: z.enum(['asc', 'desc']).default('desc')
})

export type listDocumentsQueryDto= z.infer<typeof listDocumentsQuerySchema>;