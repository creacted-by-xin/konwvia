import { Body, Controller, Get, Post, HttpCode, Res, Req } from '@nestjs/common';
import type { Response, Request } from 'express';
import { AuthServer } from "./auth.server.js";
import { registerSchema, loginSchema } from "./dto/auth.dto.js";
import type { registerDto, loginDto } from "./dto/auth.dto.js";

const SESSTION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 天的毫秒数
export const SESSION_COOKIE_NAME = 'knowvia_sid'

@Controller('auth')
export class AuthController {
    constructor(private readonly authServer: AuthServer) { }

    @Post('register')
    // 用registerSchema 做运行时校验，不通过直接400；通过后以registerDto类型传入
    register(@Body({ schema: registerSchema }) body: registerDto) {
        return this.authServer.register(body);
    }

    @Post('login')
    @HttpCode(200)
    async login(
        @Body({ schema: loginSchema }) body: loginDto,
        //拿到 Express的 res 对象用来种Cookie
        // passthrough:true 表示仍允许Nest 自动把下面 return的值转成JSON 返回
        @Res({ passthrough: true }) res: Response
    ) {
        // //调用 Service 校验账号密码并在数据库创建session，解构出 sessionId 和安全的用户信息 user
        const { sessionId, user } = await this.authServer.login(body);
        // 种Cookie,cookie的名字叫 knowvia_sid(session id)，值是 sessionId，其他选项如下：
        res.cookie(SESSION_COOKIE_NAME, sessionId, {
            httpOnly: true, // 不能被 JS 访问，禁止通过document.cookie读取，防止 XSS 攻击窃取 Cookie
            sameSite: 'lax', // 跨站post请求不会自动携带cookie，防止 CSRF 攻击
            secure: process.env.NODE_ENV === 'production', // 仅在 HTTPS 连接时发送 Cookie，上线后改成 true
            path: '/', //访问本域名下的所有路径都携带 Cookie
            maxAge: SESSTION_TTL_MS // Cookie 的最大存活时间
        });

        return user;
    }

    @Get('me')
    getUser(@Req() req: Request) {
        const sessionId = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined
        return this.authServer.getUser(sessionId);
    }

    @Post('logout')
    @HttpCode(200)
    async logout(@Req() req: Request,
        @Res({ passthrough: true }) res: Response
    ) {
        const sessionId = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined
        if(sessionId) {
            await this.authServer.logout(sessionId);
        }

        res.clearCookie(SESSION_COOKIE_NAME, {
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            sameSite: 'lax'
        })

        return  { ok: true };
    }
}