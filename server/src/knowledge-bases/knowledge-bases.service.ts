import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { listKnowledgeBasesQueryDto } from './dto/create-knowledge-base.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';


// 告诉 Nest：这个类可以被「注入」到 Controller 里
@Injectable()
export class KnowledgeBasesService {
    constructor(private readonly prisma: PrismaService) { }

    // 内存数据库：先用数组顶替真正的 PostgreSQL；private 表示只有这个 Service 能直接改它
    private readonly items = [
        {
            id: 1,
            name: '2John Brown',
            description: '2New York No. 1 Lake Park',
            documentCount: 32,
            createdBy: '小王',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: 2,
            name: '2Jim Green',
            description: '2New York No. 1 Lake Park',
            documentCount: 30,
            createdBy: '小红',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }
    ];

    // 查询所有
    async findAll(query: listKnowledgeBasesQueryDto) {
        const { page, pageSize, q, sortBy, sortOrder } = query;
        const keyword = q?.toLowerCase();

        // where 条件：如果有 keyword，
        // 就用它去过滤 name 或 description；否则就是空对象，表示不过滤
        const where = keyword
            ? {
                OR: [
                    { name: { contains: keyword, mode: 'insensitive' as const } },
                    { description: { contains: keyword, mode: 'insensitive' as const } }
                ]
            }
            : {};

        // { documents: sortOrder } 对不上生成出来的类型。
        // documents 是一对多，一份知识库下面有很多文档，
        // 单写 "desc" 没有说明要按这些文档的哪一项来排。
        const orderBy = sortBy === 'documentCount'
            ? { documents: { _count: sortOrder } }
            : { [sortBy]: sortOrder };

        const [rows, total] = await Promise.all([
            this.prisma.knowledgeBase.findMany({
                where,
                orderBy,
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: {
                    owner: { select: { displayName: true } },
                    _count: { select: { documents: true } }
                }
            }),
            this.prisma.knowledgeBase.count({ where })
        ])

        const items = rows.map(row => ({
            id: Number(row.id),
            name: row.name,
            description: row.description ?? "",
            documentCount: row._count.documents,
            createdBy: row.owner.displayName,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        }))

        // 把数组交给调用方（Controller）
        return { items, total, page, pageSize };
    }

    // 新增一条
    async create(data: { name: string, description?: string }) {
        const name = data.name.trim();
        if (!name) {
            throw new BadRequestException({
                code: 'VALIDATION_ERROR',
                message: '知识库名称不能为空'
            })
        }
        const description = data.description?.trim();
        const ownerId = 7n; // 假设当前登录用户的 ID 是 7


        const created = await this.prisma.$transaction(async (tx) => {
            const knowledgeBase = await tx.knowledgeBase.create({
                // data 只描述要插入的字段。
                data: {
                    name,
                    description: description ?? null,
                    visibility: 'private',
                    ownerId,
                    updatedById: ownerId,
                    memberships: {
                        create: {
                            userId: ownerId,
                            role: 'owner'
                        }
                    }
                },
                // include 是 create 的另一个参数
                include: {
                    owner: { select: { displayName: true } }
                }
            })

            return knowledgeBase;
        });

        return {
            id: Number(created.id),
            name: created.name,
            description: created.description ?? "",
            documentCount: 0,
            createdBy: created.owner.displayName,
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
        };
    };

    // 查询一条
    async findOne(id: number) {
        const row = await this.prisma.knowledgeBase.findUnique({
            where: { id: BigInt(id) },
            include: {
                owner: { select: { displayName: true } },
                _count: { select: { documents: true } }
            }
        });

        if (!row) {
            throw new NotFoundException({
                code: 'KB_NOT_FOUND',
                message: `知识库ID${id}不存在`
            })
        }

        return {
            id: Number(row.id),
            name: row.name,
            description: row.description ?? "",
            documentCount: row._count.documents,
            createdBy: row.owner.displayName,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        };
    }

    // 编辑
    async update(id: number, data: { name?: string, description?: string }) {
        const { name, description } = data;

        const existing = await this.prisma.knowledgeBase.findUnique({
            where: { id: BigInt(id) },
        });

        if (!existing) {
            throw new NotFoundException({
                code: 'KB_NOT_FOUND',
                message: `知识库ID${id}不存在`
            })
        }

        const row = await this.prisma.knowledgeBase.update({
            where: { id: BigInt(id) },
            data: {
                name: name ?? undefined,
                description: description ?? null,
                updatedById: 7n,
            },
            include: {
                owner: { select: { displayName: true } },
                _count: { select: { documents: true } }
            }
        });

        return {
            id: Number(row.id),
            name: row.name,
            description: row.description ?? "",
            documentCount: row._count.documents,
            createdBy: row.owner.displayName,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        };
    }

    // 删除
    async remove(id: number) {


        
            const row = await this.prisma.knowledgeBase.findUnique({
                where: { id: BigInt(id) },
                include: {
                    owner: { select: { displayName: true } },
                    _count: { select: { documents: true } }
                }
            });

            if (!row) {
                throw new NotFoundException({
                    code: 'KB_NOT_FOUND',
                    message: `知识库ID${id}不存在`
                })
            }

            await this.prisma.$transaction(async (tx) => {
                await tx.message.deleteMany({
                    where: { conversation: { knowledgeBaseId: BigInt(id) } }
                });
                await tx.conversation.deleteMany({
                    where: { knowledgeBaseId: BigInt(id) }
                });
                await tx.document.deleteMany({
                    where: { knowledgeBaseId: BigInt(id) }
                });
                await tx.membership.deleteMany({
                    where: { knowledgeBaseId: BigInt(id) }
                });
                await tx.knowledgeBase.delete({
                    where: { id: BigInt(id) }
                });
            })

            return {
                id: Number(row.id),
                name: row.name,
                description: row.description ?? "",
                documentCount: row._count.documents,
                createdBy: row.owner.displayName,
                createdAt: row.createdAt.toISOString(),
                updatedAt: row.updatedAt.toISOString(),
            };
        
    }
}