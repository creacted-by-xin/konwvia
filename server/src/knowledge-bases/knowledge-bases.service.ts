import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { listKnowledgeBasesQueryDto } from './dto/knowledge-base.dto.js';
import type { listMemberDto, addMemberDto, updateMemberDto } from './dto/member.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';



// 告诉 Nest：这个类可以被「注入」到 Controller 里
@Injectable()
export class KnowledgeBasesService {
    constructor(private readonly prisma: PrismaService) { }

    // 给单条资源用的(单条鉴权 vs 列表过滤)
    // 默认不放行，设置白名单放行
    // 前面写白名单条件满足就 return，最后一行兜底直接 throw ForbiddenException
    private async assertAccess(kbId: number, userId: number, action: 'read' | 'edit' | 'delete' | 'manageMembers') {
        // 以 knowledgeBase 为主表，顺带只查当前用户的那一条 membership
        const kb = await this.prisma.knowledgeBase.findUnique({
            where: { id: BigInt(kbId) },
            include: {
                memberships: {
                    where: { userId: BigInt(userId) },
                    select: { role: true }
                }
            }
        }
        );

        // 知识库根本不存在 → 抛 404
        if (!kb) {
            throw new NotFoundException({
                code: 'KB_NOT_FOUND',
                message: '知识库不存在'
            })
        };

        // 安全取出当前用户的角色（非成员时为 undefined）
        const role = kb.memberships[0]?.role;

        // 特殊情况，私有知识库 且 不是成员 → 也抛 404（隐藏存在性）
        if (kb.visibility === 'private' && !role) {
            throw new NotFoundException({
                code: 'KB_NOT_FOUND',
                message: '知识库不存在'
            })
        }

        // 放行情况1：role为:owner
        if (role === 'owner') {
            return
        };

        // 放行情况2：role为:viewer
        if (role === 'viewer' && action === 'read') {
            return
        };

        // 放行情况3：role为:editor
        if (role === 'editor' && (action === 'read' || action === 'edit')) {
            return
        };

        // 放行情况4：role为空，查看public
        if (action === 'read' && kb.visibility === 'public') {
            return
        };

        // 默认不放行
        throw new ForbiddenException({
            code: 'FORBIDDEN',
            message: '没有权限'
        })
    }

    // 查询所有
    async findAll(query: listKnowledgeBasesQueryDto, userId: number) {
        const { page, pageSize, q, sortBy, sortOrder } = query;
        const keyword = q?.trim();


        // accessWhere是一定存在的，queryWhere不一定存在
        // 或者 → { OR: [ 条件1, 条件2 ] }
        // 并且 → { AND: [ 条件A, 条件B ] }
        // 一对多表里包含某条记录 → { 关联字段名: { some: { 字段: 值 } } }
        const accessWhere = {
            OR: [
                { visibility: 'public' },
                { memberships: { some: { userId: BigInt(userId) } } }
            ]
        };

        const where = keyword
            ? {
                AND: [
                    accessWhere,
                    { name: { contains: keyword, mode: 'insensitive' as const } }
                ]
            }
            : accessWhere;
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
                    _count: { select: { documents: true } },
                    memberships: {
                        where: { userId: BigInt(userId) },
                        select: { role: true }
                    }
                }
            }),
            this.prisma.knowledgeBase.count({ where })
        ])

        const items = rows.map(row => ({
            id: Number(row.id),
            name: row.name,
            description: row.description ?? "",
            documentCount: row._count.documents,
            visibility: row.visibility,
            role: row.memberships[0]?.role ?? null,
            createdBy: row.owner.displayName,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        }))

        // 把数组交给调用方（Controller）
        return { items, total, page, pageSize };
    }

    // 新增一条
    async create(data: { name: string, description?: string }, userId: number) {
        const name = data.name.trim();
        if (!name) {
            throw new BadRequestException({
                code: 'VALIDATION_ERROR',
                message: '知识库名称不能为空'
            })
        }
        const description = data.description?.trim();
        const ownerId = BigInt(userId); // 假设当前登录用户的 ID 是 7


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
                    owner: { select: { displayName: true } },
                    memberships: {
                        where: { userId: BigInt(userId) },
                        select: { role: true }
                    }
                }
            })

            return knowledgeBase;
        });

        return {
            id: Number(created.id),
            name: created.name,
            description: created.description ?? "",
            documentCount: 0,
            visibility: created.visibility,
            role: created.memberships[0]?.role ?? null,
            createdBy: created.owner.displayName,
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
        };
    };

    // 查询一条
    async findOne(id: number, userId: number) {
        await this.assertAccess(id, userId, 'read');
        const row = await this.prisma.knowledgeBase.findUnique({
            where: { id: BigInt(id) },
            include: {
                owner: { select: { displayName: true } },
                _count: { select: { documents: true } },
                memberships: {
                    where: { userId: BigInt(userId) },
                    select: { role: true }
                }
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
            visibility: row.visibility,
            role: row.memberships[0]?.role ?? null,
            createdBy: row.owner.displayName,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        };
    }

    // 编辑
    async update(id: number, data: { name?: string, description?: string }, userId: number) {
        await this.assertAccess(id, userId, 'edit');
        const { name, description } = data;

        const row = await this.prisma.knowledgeBase.update({
            where: { id: BigInt(id) },
            data: {
                name: name ?? undefined,
                description: description ?? null,
                updatedById: BigInt(userId),
            },
            include: {
                owner: { select: { displayName: true } },
                _count: { select: { documents: true } },
                memberships: {
                    where: { userId: BigInt(userId) },
                    select: { role: true }
                }
            }
        });

        return {
            id: Number(row.id),
            name: row.name,
            description: row.description ?? "",
            documentCount: row._count.documents,
            visibility: row.visibility,
            role: row.memberships[0]?.role ?? null,
            createdBy: row.owner.displayName,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        };
    }

    // 删除
    async remove(id: number, userId: number) {
        await this.assertAccess(id, userId, 'delete');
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

    };

    async listMembers(query: listMemberDto, kbId: number, userId: number) {
        await this.assertAccess(kbId, userId, 'read');
        const { page, pageSize, q } = query;
        const keyword = q?.trim();


        const where = keyword
            ? {
                knowledgeBaseId: BigInt(kbId),
                user:                                                                                                                                              { displayName: { contains: keyword, mode: 'insensitive' as const } }
                                                                                                                                                                                                                            
            }
            : { knowledgeBaseId: BigInt(kbId) };

        const [rows, total] = await Promise.all([
            this.prisma.membership.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: { user: { select: { id: true, account: true, displayName: true } } },
                orderBy: { createdAt: 'asc' }
            }),
            this.prisma.membership.count({
                where: { knowledgeBaseId: BigInt(kbId) }
            })
        ])

        const items = rows.map(row => ({
            userId: Number(row.userId),
            knowledgeBaseId: Number(row.knowledgeBaseId),
            account: row.user.account,
            displayName: row.user.displayName,
            role: row.role,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        }));

        return { items, total, page, pageSize }
    };

    async addMember(kbId: number, userId: number, data: addMemberDto) {
        await this.assertAccess(kbId, userId, 'manageMembers');

        const targetUser = await this.prisma.user.findUnique({
            where: {
                account: data.account
            },
        })

        if (!targetUser) {
            throw new NotFoundException({
                code: 'USER_NOT_FOUND',
                message: '用户不存在'
            })
        }

        const existing = await this.prisma.membership.findUnique({
            where: {
                userId_knowledgeBaseId: {
                    userId: targetUser?.id,
                    knowledgeBaseId: BigInt(kbId)
                }
            }
        });

        if (existing) {
            throw new ConflictException({
                code: 'MEMBER_ALREADY_EXISTS',
                message: '该用户已是知识库成员'
            })
        };

        const create = await this.prisma.membership.create({
            data: {
                userId: targetUser?.id,
                knowledgeBaseId: BigInt(kbId),
                role: data.role,
            },
            include: {
                user: { select: { account: true, displayName: true } }
            }
        });

        return {
            userId: Number(create.userId),
            knowledgeBaseId: Number(create.knowledgeBaseId),
            account: create.user.account,
            displayName: create.user.displayName,
            role: create.role,
            createdAt: create.createdAt.toISOString(),
            updatedAt: create.updatedAt.toISOString(),
        }
    }

    async updateMemberRole(kbId: number, userId: number, memberUserId: number, data: updateMemberDto) {
        await this.assertAccess(kbId, userId, 'manageMembers');

        const existing = await this.prisma.membership.findUnique({
            where: {
                userId_knowledgeBaseId: {
                    userId: BigInt(memberUserId),
                    knowledgeBaseId: BigInt(kbId)
                }
            }
        });

        if (!existing) {
            throw new NotFoundException({
                code: 'MEMBER_NOT_FOUND',
                message: '用户不存在'
            })
        };

        if (existing.role === 'owner' && data.role !== 'owner') {
            const count = await this.prisma.membership.count({
                where: {
                    knowledgeBaseId: BigInt(kbId),
                    role: 'owner'
                }

            });

            if (count <= 1) {
                throw new BadRequestException({
                    code: 'LAST_OWNER_REQUIRED',
                    message: '至少保留一名所有者'
                })
            }
        }

        const update = await this.prisma.membership.update({
            where: {
                userId_knowledgeBaseId: {
                    userId: BigInt(memberUserId),
                    knowledgeBaseId: BigInt(kbId)
                }
            },
            data: {
                role: data.role,
            },
            include: {
                user: { select: { displayName: true, account: true } }
            }
        });

        return {
            userId: Number(update.userId),
            knowledgeBaseId: Number(update.knowledgeBaseId),
            account: update.user.account,
            displayName: update.user.displayName,
            role: update.role,
            updatedAt: update.updatedAt.toISOString(),
        }
    };

    async removeMember(kbId: number, userId: number, memberUserId: number) {
        await this.assertAccess(kbId, userId, 'manageMembers');

        const targetUser = await this.prisma.user.findUnique({
            where: {
                id: memberUserId
            },
        })

        if (!targetUser) {
            throw new NotFoundException({
                code: 'USER_NOT_FOUND',
                message: '用户不存在'
            })
        };

        const existing = await this.prisma.membership.findUnique({
            where: {
                userId_knowledgeBaseId: {
                    userId: targetUser?.id,
                    knowledgeBaseId: BigInt(kbId)
                }
            },
            include: {
                user: { select: { account: true } }
            }
        });

        if (!existing) {
            throw new NotFoundException({
                code: 'MEMBER_NOT_FOUND',
                message: '该成员不存在'
            })
        };

        if (existing.role === 'owner') {
            const count = await this.prisma.membership.count({
                where: {
                    knowledgeBaseId: BigInt(kbId),
                    role: 'owner'
                }

            });

            if (count <= 1) {
                throw new BadRequestException({
                    code: 'LAST_OWNER_REQUIRED',
                    message: '至少保留一名owner所有者'
                })
            }
        }

        const data = await this.prisma.membership.delete({
            where: {
                userId_knowledgeBaseId: {
                    userId: targetUser?.id,
                    knowledgeBaseId: BigInt(kbId)
                }
            },
            include: {
                user: { select: { displayName: true, account: true } }
            }
        });

        return {
            userId: Number(data.userId),
            knowledgeBaseId: Number(data.knowledgeBaseId),
            account: data.user.account,
            displayName: data.user.displayName,
            role: data.role,
            createdAt: data.createdAt.toISOString(),
            updatedAt: data.updatedAt.toISOString(),
            remove: true
        }
    }

}