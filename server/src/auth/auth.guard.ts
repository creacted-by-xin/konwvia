import { CanActivate ,ExecutionContext, Injectable } from "@nestjs/common";
import { AuthServer } from "./auth.server.js";
// 不写这行，extends Request 继承的是全局 fetch 的 Request（没有 .cookies）
import type { Request } from 'express';
import { SESSION_COOKIE_NAME } from "./auth.controller.js";

export interface CurrentUser {
    id: number;
    account: string;
    displayName: string;
    email: string | null;
}

// extends Request = 继承 Express 原生 Request 类型的全部属性（cookies、body、params 等），
// 扩展 Express 的 Request 类型，给它加上可选的 user 属性，方便后面 Controller 带类型提示地读取 
export interface AuthenticatedRequest extends Request {
    user?: CurrentUser;
}


@Injectable()
// 凡是想当 NestJS 守卫（Guard）的类，必须有一个叫 canActivate(context) 的方法，并且返回 boolean（或 Promise<boolean>）。
// implements CanActivate 强制 TS 检查我们写了 canActivate 方法
// extends（继承）：把父类型现有的属性全拿过来，再扩展新的（如 AuthenticatedRequest extends Request）。
// implements（实现）：签合同，承诺「我会把接口里规定的方法全都自己实现出来」。
export class AuthGuard implements CanActivate  {
    // 告诉 Nest：「建 AuthGuard 时把 AuthServer 实例传进来」
    // 在类上自动声明一个私有只读属性 this.authServer
    constructor(private readonly authServer: AuthServer) { };

    // 返回 true 表示放行；抛出异常（如 401）或返回 false 表示拦截
    async canActivate(context: ExecutionContext): Promise<boolean> {
        // 1. 从通用执行上下文切到 HTTP 视角，拿到 Express 的 req 对象
        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

        // 2. 从 cookie-parser 解析好的 req.cookies 里取出 knowvia_sid
        const raw = req.cookies?.[SESSION_COOKIE_NAME];
        // 运行时类型窄化：确认它是字符串，否则当成 undefined（未带 Cookie）
        const sessionId = typeof raw === 'string' ? raw : undefined;

        // 3. 复用 AuthServer.getUser 校验 session 是否存在且未过期
        //    如果无效，getUser 会直接抛出 401 UnauthorizedException，请求立刻被拦下，不会进入 Controller
        const user = await this.authServer.getUser(sessionId);

        // 4. 校验通过！把查出来的当前用户信息挂到 req.user 上，供后面的 Controller 直接使用
        req.user = user;

        // 5. 返回 true，放行进入 Controller
        return true;
    }
}