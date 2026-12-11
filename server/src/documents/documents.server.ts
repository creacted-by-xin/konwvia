import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { listDocumentsQueryDto } from "./dto/documents.dto.js";

@Injectable()
export class DocumentsServer {
    constructor(private readonly prisma: PrismaService) { };

    async findAll(kbId: number, query: listDocumentsQueryDto) {
        const { page, pageSize, q, status, sortBy, sortOrder } = query;
        const keyword = q?.trim();


        const where = {
            // 必须永远带上 knowledgeBaseId: BigInt(kbId)
            // （不能因为没搜词就变成 {}，否则会把别的知识库的文档也查出来）。
            knowledgeBaseId: BigInt(kbId),
            //  contains: keyword：模糊匹配，包含关键词就行（对应 SQL 的 LIKE '%关键词%'）。
            //  mode: 'insensitive'：忽略大小写（搜 faq 也能搜出 FAQ）
            // as const：告诉 TypeScript 这是固定字面量 'insensitive'，不是普通的 string，否则 TS 会嫌类型太宽泛报错。
            ...(keyword ? { fileName: { contains: keyword, mode: 'insensitive' as const } } : {}),
            ...(status ? { status } : {})
        }

        const orderBy = [
            sortBy === 'fileSize'
                ? { size: sortOrder }
                : { createdAt: sortOrder },
        ];

        const [rows, total] = await Promise.all([
            this.prisma.document.findMany({
                where,
                orderBy,
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: {
                    knowledgeBase: { select: { name: true } },
                    createdBy: { select: { displayName: true } },
                }
            }),
            this.prisma.document.count({ where })
        ]
        );

        const items = rows.map(row => ({
            id: Number(row.id),
            knowledgeBaseId: Number(row.knowledgeBaseId),
            knowledgeBase: row.knowledgeBase,
            name: row.fileName,
            fileType: row.type,
            fileSize: Number(row.size),
            status: row.status,
            uploadeById: Number(row.createdById),
            uploadedBy: row.createdBy.displayName,
            uploadedAt: row.createdAt.toISOString(),
        }));

        return { items, total, page, pageSize };
    };

    // 删除
    async remove(dcId: number) {
        const row = await this.prisma.document.findUnique({
            where: { id: dcId }
        })

        if (!row) {
            throw new NotFoundException({
                code: 'DC_NOT_FOUND',
                message: `文档${dcId}不存在`
            })
        };

        await this.prisma.document.delete({
            where: { id: dcId }
        });

        return {
            id: Number(row.id),
            knowledgeBaseId: Number(row.knowledgeBaseId),
            name: row.fileName,
            fileType: row.type,
            fileSize: Number(row.size),
            status: row.status,
            uploadeById: Number(row.createdById),
            uploadedAt: row.createdAt.toISOString()
        }
    }
}