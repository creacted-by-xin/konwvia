import type { KnowledgeBaseType, KnowledgeBaseRole, KnowledgeBaseMemberType } from '../types/domain';
// import { mockKnowledgeBases } from '../mocks/knowledgeBases';
import { request } from './request';

interface CreateKnowledgeBaseInput {
    name: string,
    description: string
}

interface knowledgeBaseListResult {
    items: KnowledgeBaseType[],
    total: number,
    page: number,
    pageSize: number
}

interface KnowledgeBaseMembersResult {
    items: KnowledgeBaseMemberType[],
    total: number,
    page: number,
    pageSize: number
}

// 新增知识库
export async function createKnowledgeBase(input: CreateKnowledgeBaseInput): Promise<KnowledgeBaseType> {
    return request('/knowledge-bases', {
        method: 'POST',
        body: JSON.stringify(input),
    })
}

// 更新知识库
export async function updateKnowledgeBase(id: number, input: { name?: string, description?: string }): Promise<KnowledgeBaseType> {
    return request(`/knowledge-bases/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
    })
};

// 删除知识库
export async function removeKnowledgeBase(id: number): Promise<KnowledgeBaseType> {
    return request(`/knowledge-bases/${id}`, {
        method: 'DELETE',
    })
}

// // 模拟等待，并处理取消（定义一个“可以取消的等待函数”）
// // ms时间、signal用来接收取消通知、Promise等待完成后不提供数据，只通知完成
// export function delay(ms: number, signal: AbortSignal): Promise<void> {
//     // Promise<void>：返回一个 Promise，成功时不提供数据，只表示等待完成。
//     // 时间到了 → resolve() → 等待成功
//     // 被取消了 → reject(...) → 等待失败
//     return new Promise<void>((resolve, reject) => {
//         // 创建一个表示“取消”的错误，并让 Promise 进入失败状态。
//         // "请求已取消" 是错误信息。"AbortError" 是错误名称。
//         if (signal.aborted) {
//             reject(new DOMException("请求已取消", "AbortError"));
//             // 退出当前 Promise 的回调，不再创建计时器或注册监听。
//             // 注意：reject() 本身不会停止后续代码执行，因此需要 return。
//             return;
//         };

//         // 定义函数：监听到取消要做什么
//         function onAbort() {
//             // 清除ms时间的取消等待定时器
//             // 清除监听取消的监听器
//             clearTimeout(timer);
//             signal.removeEventListener('abort', onAbort);

//             reject(new DOMException("请求已取消", "AbortError"))
//         };

//         // once: true 表示监听最多触发一次，触发后自动移除。
//         signal.addEventListener('abort', onAbort, { once: true })

//         const timer = setTimeout(() => {
//             // 时间到，去除监听,返回promise成功结果
//             signal.removeEventListener('abort', onAbort);
//             resolve()
//         }, ms)
//     })
// }


// 查询全部知识库
export async function ListKnowledgeBases(signal: AbortSignal,
    query: { page: number, pageSize: number, q?: string, sortBy: 'documentCount' | 'createdAt' | 'updatedAt', sortOrder: 'asc' | 'desc' })
    : Promise<knowledgeBaseListResult> {
    const params = new URLSearchParams({
        page: String(query.page),
        pageSize: String(query.pageSize),
        sortBy: query.sortBy,
        sortOrder: query.sortOrder
    })
    // page、pageSize、sortBy、sortOrder 每次请求都有值，所以直接放进构造函数。q 是可选的：没有搜索词时，URL 里就不该出现这个参数。
    if (query.q) params.set('q', query.q);

    return request(`/knowledge-bases?${params.toString()}`, { signal });
}

// 单条详情，按 id 取某一个知识库
export async function getKnowledgeBase(
    id: number,
    signal: AbortSignal
): Promise<KnowledgeBaseType> {
    return request(`/knowledge-bases/${id}`, { signal })
}

// 查询知识库成员
export async function getKnowledgeBaseMembers(signal: AbortSignal,
    query: { page: number, pageSize: number, q?: string },  kbId: number,)
    : Promise<KnowledgeBaseMembersResult> {
        const params = new URLSearchParams({
        page: String(query.page),
        pageSize: String(query.pageSize),

    })
    // page、pageSize每次请求都有值，所以直接放进构造函数。q 是可选的：没有搜索词时，URL 里就不该出现这个参数。
    if (query.q) params.set('q', query.q);

    return request(`/knowledge-bases/${kbId}/members?${params.toString()}`, { signal })
}

// 增加知识库成员
export async function addKnowledgeBaseMembers(kbId: number, data: { account: string, role: KnowledgeBaseRole })
    : Promise<KnowledgeBaseMemberType>{
    return request(`/knowledge-bases/${kbId}/members`, {
        method: 'POST',
        body: JSON.stringify(data),
    })
}

// 更新知识库成员
export async function updateKnowledgeBaseMembers(kbId: number, memberUserId: number, target: KnowledgeBaseRole)
    : Promise<KnowledgeBaseMemberType> {
    return request(`/knowledge-bases/${kbId}/members/${memberUserId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: target }),
    })
}

// 删除知识库成员
export async function removeKnowledgeBaseMembers(kbId: number, memberUserId: number)
    : Promise<KnowledgeBaseMemberType> {
    return request(`/knowledge-bases/${kbId}/members/${memberUserId}`, {
        method: 'DELETE',
    })
}
