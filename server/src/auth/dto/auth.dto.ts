import { z } from 'zod';

export const registerSchema = z.object({
    account: z.string().trim().min(1).max(30),
    displayName: z.string().trim().min(1, '昵称不能为空').max(10, '昵称不能超过 10 个字符'),
    password: z.string().trim().min(6, '密码至少 6 个字符').max(20, '密码不能超过 20 个字符'),
    email: z.string().trim().email('邮箱格式不正确').optional(),
});

export type registerDto = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
    account: z.string().trim().min(1).max(30),
    password: z.string().trim().min(6, '密码至少 6 个字符'),
});

export type loginDto = z.infer<typeof loginSchema>;

