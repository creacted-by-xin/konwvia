// import { delay } from "./knowledgeBases";
import { request } from './request';
import type { DocumentType } from '../types/domain';

interface DocumentsListResult {
    items: DocumentType[],
    total: number,
    page: number,
    pageSize: number
}
// 查询所有某知识库文档列表
export async function listDocuments(signal: AbortSignal,kbId: number,
     query: { page: number, pageSize: number, q?: string, status?: string, sortBy: 'fileSize' | 'uploadeById'  , sortOrder: 'asc' | 'desc'
     } ): Promise<DocumentsListResult>{
    
    const params = new URLSearchParams({
        page: String(query.page),
        pageSize: String(query.pageSize),
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
    });
    if (query.q) params.set('q', query.q);
    if (query.status) params.set('status', query.status);

    return request(`/knowledge-bases/${kbId}/documents?${params.toString()}`, { signal });
}

// 删除文档
export async function removeDocument( query:{page: number, pageSize: number, q?: string}, kbId: number, dcId: number): Promise<DocumentsListResult>{

    return request(`/knowledge-bases/${kbId}/documents/${dcId}`,{
        method: 'DELETE'
    });
}
