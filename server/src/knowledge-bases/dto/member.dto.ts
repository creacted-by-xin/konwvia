import {z} from 'zod';

// 查询
// 单挑比较清爽的写法
export const memberRoleSchema = z.enum(['owner', 'editor', 'viewer']);
export type memberRoleDto = z.infer<typeof memberRoleSchema>

// 列表
export const listMemberSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    q: z.string().trim().optional().optional(),
});
export type listMemberDto = z.infer<typeof listMemberSchema>

// 增加
export const addMemberSchema = z.object({
    account: z.string().trim().min(1, '账号不能未空'),
    role: memberRoleSchema.default( 'viewer')
});
export type addMemberDto = z.infer<typeof addMemberSchema>

// 更新
export const updateMemberSchema = z.object({
    role: memberRoleSchema
});
export type updateMemberDto = z.infer<typeof updateMemberSchema>


