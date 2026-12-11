const API_BASE = 'http://localhost:3000';

// 创建一个异步请求
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    //若断网/CORS，这里直接抛，后面都不跑
    const response = await fetch(`${API_BASE}${path}`, {
        ...init,
        headers: {
            'Content-Type': 'application/json',
            ...init.headers,
        },
        credentials: 'include', // 跨域请求自动携带 Cookie，并保存后端返回的 Set-Cookie
    });

    //response.ok 是浏览器 Fetch API 里 Response 对象上的一个布尔值。
    // 含义：这次 HTTP 响应的状态码是否在 200–299（成功）之间。
    if (!response.ok) {
        // response.json()把响应体当 JSON 解析，返回 Promise
        // .catch(() => null)解析失败时不要让整段 request 崩掉，改成得到 null
        const body = await response.json().catch(() => null);

        // 校验管道默认（未写 exceptionFactory 时）message 可能是数组（校验多个字段时）。
        // 1）文案：数组就拼起来；否则用字符串 message；再没有就兜底
        const message = Array.isArray(body?.message)
            ? body.message.join(';')
            : body?.message ?? '知识库服务请求失败';

        // 2）稳定 code：必须是 string 才认
        const code = typeof body?.code === 'string' ? body.code : undefined;

        // 3）Error 上挂 code（TS 用交叉类型允许这个字段）
        // 创建一个标准的 Error 实例,告诉 TS——变量 error 既是 Error，又可以有 error.code
        // 合在一起的效果
        // message = '知识库ID99999不存在'
        // code = 'KB_NOT_FOUND'
        const error = new Error(message) as Error & { code?: string };
        if (code) {
            error.code = code;
        }

        // 4）NotFound：HTTP 404 或业务 code 都算
        // 改错误类别标记，给现有 Boundary 用。
        if (response.status === 404 || code === 'KB_NOT_FOUND') {
            error.name = 'NotFoundError';
        }

        if (response.status === 401 || code === 'INVALID_SESSION') {
            error.name = 'UnauthorizedError';
        }

        throw error;
    }

    //   把成功响应体解析成对象/数组。
    return response.json() as Promise<T>;
};
