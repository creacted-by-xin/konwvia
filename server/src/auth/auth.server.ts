import { UnauthorizedException, ConflictException, Injectable } from "@nestjs/common";
import type { registerDto, loginDto } from "./dto/auth.dto.js";
import { PrismaService } from "../prisma/prisma.service.js";
import bcrypt from 'bcryptjs'
import { randomBytes } from "crypto";

// 告诉 Nest：这个类可以被「注入」到 Controller 里
@Injectable()
export class AuthServer {
    constructor(private readonly prisma: PrismaService) { }

    
    async register(dto: registerDto) {
        const { account, displayName, password, email } = dto;
        const exciting = await this.prisma.user.findUnique({ where: { account } });

        if (exciting) {
            // 状态码 409
            throw new ConflictException({ code: 'ACCOUNT_EXISTS', message: '账号已存在' });
        };

        const user = await this.prisma.user.create({
            data: {
                account,
                displayName,
                email,
                passwordHash: await bcrypt.hash(dto.password, 10)
            }
        });

        return { id: Number(user.id), account: user.account, displayName: user.displayName, email: user.email };
    }

    // 登录
    async login(dto: loginDto) {
        const { account, password } = dto;
        const user = await this.prisma.user.findUnique({ where: { account } });
        if (!user) {
            throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: '账号或密码错误' });
        };

        if (!await bcrypt.compare(password, user.passwordHash)) {
            // 状态码 401
            throw new UnauthorizedException({
                code: 'INVALID_CREDENTIALS',
                message: '账号或密码错误'
            });
        }

        const sessionId = randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 天后过期

        await this.prisma.session.create({
            data: {
                userId: user.id,
                id: sessionId,
                expiresAt
            }
        });
        return {
            sessionId,
            user: {
                id: Number(user.id),
                account: user.account,
                displayName: user.displayName,
                email: user.email,
            },
        };
    }

    // 根据 sessionId 获取用户信息
    async getUser(sessionId?: string) {
        if(!sessionId) {
            throw new UnauthorizedException({
                code: 'INVALID_SESSION',
                message: '未登录或登录已过期'
            });
        }
        const session = await this.prisma.session.findUnique({
            where: {
                id: sessionId
            },
            // Prisma 默认只查 sessions 表自己的 4 个字段，不会顺带查 users 表。必须在 findUnique 里加上 include: { user: true }，session.user 才会存在。
            include: { user: true }
        });
        
        // 如果把 session.expiresAt < new Date() 写在前面，JS 尝试读 null.expiresAt
        // 不是返回 false，而是直接抛出 TypeError: Cannot read properties of null 让接口 500 崩溃！
        if (!session || session?.expiresAt < new Date()) {
            throw new UnauthorizedException({
                code: 'INVALID_SESSION',
                message: '未登录或登录已过期'
            });
        };

        return { 
            id: Number(session.user.id), 
            account: session.user.account, 
            displayName: session.user.displayName, 
            email: session.user.email }
    }

    // 退出登录
    logout(sessionId: string) {
        // 退出登录应该具备幂等性（点 1 次和点 10 次结果一样，都是「已退出成功」），所以用 deleteMany
        // 如果你退出时只清了浏览器 Cookie、没删数据库 sessions 行，攻击者在自己电脑上把 f8a3c9... 填回 Cookie，后端一查数据库：「表里还有且没过期，放行！」——你的退出登录就形同虚设了！
        return this.prisma.session.deleteMany({
            where: {
                id: sessionId
            }
        });
    }
}