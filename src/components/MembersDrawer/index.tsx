import { Drawer, Tag, Table, Select, Space, Button, Form, Input, Popconfirm, message } from "antd";
import type { KnowledgeBaseType, KnowledgeBaseMemberType, KnowledgeBaseRole } from "../../types/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getKnowledgeBaseMembers, addKnowledgeBaseMembers, updateKnowledgeBaseMembers, removeKnowledgeBaseMembers } from "../../api/knowledgeBases";


interface MembersDrawerType {
    openUsers: boolean,
    onClose: () => void,
    // 注意要加 | null，因为初始值是 null！
    membersKb: KnowledgeBaseType | null,
}

export function MembersDrawer({ openUsers, onClose, membersKb }: MembersDrawerType) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [query, setQuery] = useState('');
    const [form] = Form.useForm();
    const queryClient = useQueryClient()

    const columns = [
        {
            title: '账号',
            dataIndex: 'account',
            key: 'account',
        },
        {
            title: '用户名',
            dataIndex: 'displayName',
            key: 'displayName',
        },
        {
            title: '角色',
            dataIndex: 'role',
            key: 'role',
            render: (role: KnowledgeBaseRole, record: KnowledgeBaseMemberType) => {
                const isOwner = membersKb?.role === 'owner'

                return (
                    isOwner ? <Select value={role}
                        options={
                            [
                                { value: 'owner', label: '管理' },
                                { value: 'editor', label: '编辑' },
                            ]} />
                        : <Tag>{role}</Tag>
                )
            }
        },
        {
            title: '操作',
            key: 'action',
            render: (role: KnowledgeBaseRole, record: KnowledgeBaseMemberType) => {
                const isOwner = membersKb?.role === 'owner'

                return (isOwner ? [{
                    title: '操作',
                    key: 'action',
                    render: (_: unknown, record: KnowledgeBaseMemberType) => (
                        <Popconfirm title="确认移除该成员？" onConfirm={() => {onClickDelete(record)}}>
                            <a>移除</a>
                        </Popconfirm>
                    ),
                }] : [])
            }
        },
    ];

    const removeMutaiton = useMutation({
        mutationFn: (kbId: number, memberUserId: number)=> removeKnowledgeBaseMembers(kbId, memberUserId),
                // 成功后刷新列表
                onSuccess: async () => {
                    await queryClient.invalidateQueries({
                        queryKey: ['knowledge-bases', 'list'],
                    })
                }
    })

    function onClickDelete(record: KnowledgeBaseMemberType) {
        async () => {
                try {
                    await removeMutaiton.mutateAsync( membersKb!.id, record.userId);
                    message.success('删除成功');
                } catch (error: unknown) {
                    message.error(
                        error instanceof Error ? error.message : '删除失败'
                    );
                }
            }

    }



    const { data, isFetching, error, refetch } = useQuery({
        queryKey: ['knowledge-bases', membersKb?.id, 'members', { page, pageSize, query }],
        queryFn: ({ signal }) => getKnowledgeBaseMembers(signal, { page, pageSize, q: query }, membersKb!.id),
        // 抽屉打开（open 为 true）并且已选中知识库（membersKb 不为 null）时，才允许发请求
        enabled: openUsers && !!membersKb
    });

    const tableData = data?.items;

    async function onReset() {
        form.resetFields();
        setQuery('')
    };

    async function onFinish(values: { name?: string }) {
        const keyword = values.name?.trim() ?? '';
        setPage(1);
        setQuery(keyword)

        // queryKey 里的关键词变了，TanStack Query 自己会请求。onFinish 和 onReset 里的 await refetch() 删掉即可
        // await refetch();
    };

    return <Drawer
        title={`${membersKb?.name ?? ''} - 成员管理`}
        open={openUsers}
        onClose={onClose}
        width={500}
    >
        <Form
            form={form}
            onFinish={onFinish}
            style={{ maxWidth: 600 }}
        >
            <Space align="start">
                <Form.Item name="name">
                    <Input placeholder="搜索用户名称" />
                </Form.Item>

                <Form.Item >
                    <Space>
                        <Button type="primary" htmlType="submit" loading={isFetching}>
                            查询
                        </Button>
                        <Button htmlType="button" onClick={onReset} loading={isFetching}>
                            重置
                        </Button>
                    </Space>
                </Form.Item>
            </Space>
        </Form>
        <Table rowKey='userId' loading={isFetching} columns={columns} dataSource={tableData}
        ></Table >
    </Drawer >

}