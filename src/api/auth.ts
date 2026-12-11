import { request } from "./request"

export interface AuthType {
    id: number,
    account: string,
    displayName: string,
    email?: string
}

// 注册新用户
export async function register(input: { account: string; displayName: string; password: string; email?: string }):Promise<AuthType> {
    return request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(input)
    })
};

// 登录
export async function login(input: {account: string, password: string}) :Promise<AuthType>{
    return request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(input)
    })
};

// 获取用户信息
export async function me(signal?: AbortSignal) :Promise<AuthType>{
    return request('/auth/me', {
        method: 'GET',
        signal
    })
};

// 退出登录
export async function logout() {
    return request('/auth/logout', {
        method: 'POST',
    })
};