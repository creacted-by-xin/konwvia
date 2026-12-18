import { Button, Table, Space, Form, Tabs, Alert, Modal, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Input from "antd/es/input/Input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTabsStore } from "../../../store/useTabsStore";
import { AddModal } from "../../../components/Modal";
import type { KnowledgeBaseType } from "../../../types/domain";
import { ListKnowledgeBases, createKnowledgeBase, updateKnowledgeBase, removeKnowledgeBase } from "../../../api/knowledgeBases";
import { formatDateTime } from "../../../utils/formatDate";
import { MembersDrawer } from "../../../components/MembersDrawer";
import './index.css';

const items = [
    {
        key: '1',
        label: '公共知识库',
    },
    {
        key: '2',
        label: '个人知识库'
    }
];


function KnowledgeBaseList() {
    const navigate = useNavigate();
    const [form] = Form.useForm();
    const addTab = useTabsStore(s => s.addTab);
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const savedName = useTabsStore(state => state.querys.home?.name ?? '');
    const setDetailQuery = useTabsStore(state => state.setDetailQuery);
    const [modal, setModal] = useState<'新增' | '编辑'>()
    // 给我这个全局管家的遥控器
    // useQuery 只管自己那一份数据（比如列表）。
    // 新建成功后，列表那份缓存还是旧的。列表自己不知道「有人刚写过数据」。
    // 所以要在 mutation 成功后，对管家说：['knowledge-bases', 'list'] 这份过期了，请重新拉。」
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sortBy, setSortBy] = useState<'documentCount' | 'createdAt' | 'updatedAt'>('updatedAt');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [editingRecord, setEditingRecord] = useState<KnowledgeBaseType | null>()
    //查看用户是哪个知识库
    const [membersKb, setMembersKb]  = useState<KnowledgeBaseType | null>(null);
    const [openUsers, setOpenUsers] = useState<boolean>(false)

    // 	isFetching当前是否正在请求，包括重新获取
    // refetch	主动重新获取当前查询
    const { data, isFetching, error, refetch } = useQuery({
        // 数据的缓存标识
        // queryKey 里的关键词变了，TanStack Query 自己会请求
        queryKey: ['knowledge-bases', 'list', { page, pageSize, q: savedName, sortBy, sortOrder }],
        // TanStack Query 调用 queryFn 时，传入的是一个包含多项信息的对象，`signal` 只是其中一个属性。
        queryFn: ({ signal }) => ListKnowledgeBases(signal, { page, pageSize, q: savedName || undefined, sortBy, sortOrder }),
        retry: false,
        refetchOnWindowFocus: false
    });
    const tableData = data?.items ?? [];


    const createMutaiton = useMutation({
        mutationFn: createKnowledgeBase,
        // 成功后刷新列表
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ['knowledge-bases', 'list'],
            })
        }
    });

    const updateMutaiton = useMutation({
        mutationFn: ({ id, name, description }: { id: number; name: string; description: string }) =>
            updateKnowledgeBase(id, { name, description }),
        // 成功后刷新列表
        onSuccess: async (_date, variables) => {
            await queryClient.invalidateQueries({
                queryKey: ['knowledge-bases', 'list'],
            });
            await queryClient.invalidateQueries({
                queryKey: ['knowledge-bases', variables.id],
            });
        }
    });

    const removeMutaiton = useMutation({
        mutationFn: removeKnowledgeBase,
        // 成功后刷新列表
        onSuccess: async (_date, id) => {
            await queryClient.invalidateQueries({
                queryKey: ['knowledge-bases', 'list'],

            });
            // 这条知识库已经删了，直接把它的详情缓存清掉
            queryClient.removeQueries({
                queryKey: ['knowledge-bases', id],
            });

        }
    });

    async function handleModalSubmit(input: { name: string, description: string }) {
        if (modal === '编辑' && editingRecord) {
            return await updateMutaiton.mutateAsync({ id: editingRecord.id, ...input })
        };

        return await createMutaiton.mutateAsync(input)
    }


    // const filteredData = tableData?.filter(item =>
    //     item.name.includes(savedName)
    // );

    useEffect(() => {
        form.setFieldsValue({
            name: savedName,
        })
    }, [savedName, form])

    const columns: ColumnsType<KnowledgeBaseType> = [
        {
            title: '知识库ID',
            dataIndex: 'id',
            key: 'id',
        },
        {
            title: '知识库名称',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: '描述',
            dataIndex: 'description',
            key: 'description',
        },
        {
            title: '文档数',
            dataIndex: 'documentCount',
            key: 'documentCount',
            sorter: true,
            sortOrder: sortBy === 'documentCount' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null
        },
        {
            title: '创建人',
            dataIndex: 'createdBy',
            key: 'createdBy',
        },
        {
            title: '创建时间',
            dataIndex: 'createdAt',
            key: 'createdAt',
            // 把一个日期转换成时间戳数字。
            sorter: true,
            sortOrder: sortBy === 'createdAt' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
            // ender: (value, record, index) => 要显示的内容
            render: (value: string) => formatDateTime(value),
        },
        {
            title: '更新时间',
            dataIndex: 'updatedAt',
            key: 'updatedAt',
            sorter: true,
            sortOrder: sortBy === 'updatedAt' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
            // ender: (value, record, index) => 要显示的内容
            render: (value: string) => formatDateTime(value),
        },
        {
            title: '操作',
            key: 'action',
            render: (_, record) => {
                const canEditor = record.role === 'owner' || record.role === 'editor';
                const canDelete = record.role === 'owner';
                return (

                    <Space size="medium">
                        <a onClick={() => onClickEntry(record)}>进入</a>
                        {canEditor && <a onClick={() => {
                            setEditingRecord(record)
                            setModal('编辑');
                            setIsOpen(true);
                        }}>编辑</a>}
                        {canDelete && <a onClick={() => onClickDelete(record)}>删除</a>}
                        <a onClick={()=> onClickUsers(record)}>用户</a>
                    </Space>
                )
            },
        },
    ];

    function onClickUsers(record: KnowledgeBaseType) {
        setMembersKb(record);
        setOpenUsers(true)
    };

    function onClickDelete(record: KnowledgeBaseType) {
        Modal.confirm({
            title: '确认删除知识库',
            content: `确定要删除「${record.name}」吗？删除后关联文档和对话也将一并清除，不可恢复。`,
            okText: '确认删除',
            okType: 'danger', // 按钮变红，警示高危操作
            cancelText: '取消',
            centered: true,
            onOk: async () => {
                try {
                    await removeMutaiton.mutateAsync(record.id);
                    message.success('删除成功');
                } catch (error: unknown) {
                    message.error(
                        error instanceof Error ? error.message : '删除失败'
                    );
                }
            },
        });

    }

    function onClickEntry(record: KnowledgeBaseType) {
        const path = `/knowledge-bases/${record.id}`;
        addTab({
            key: path,
            label: `${record.name}-详情`,
            path,
            closable: true
        });
        navigate(path);
    }

    async function onFinish(values: { name?: string }) {
        const keyword = values.name?.trim() ?? '';
        if (keyword === savedName) { await refetch() }
        setPage(1);
        setDetailQuery('home', { name: keyword })

        // queryKey 里的关键词变了，TanStack Query 自己会请求。onFinish 和 onReset 里的 await refetch() 删掉即可
        // await refetch();
    };

    async function onReset() {
        form.resetFields();
        setDetailQuery("home", {});

        // queryKey 里的关键词变了，TanStack Query 自己会请求。onFinish 和 onReset 里的 await refetch() 删掉即可
        // await refetch();
    };

    function changeIsOpen(isOpen: boolean) {
        setIsOpen(isOpen)
        if (!isOpen) setEditingRecord(null);
    }

    return (
        <div className="KnowledgeBaseListPage">
            <MembersDrawer  openUsers={openUsers} onClose={() => setOpenUsers(false)} membersKb={membersKb}/>
            <h1 className="title">
                <Tabs defaultActiveKey="1" items={items} />
            </h1>
            <div className="toolbar">
                <div className="query">
                    <Form
                        form={form}
                        onFinish={onFinish}
                        style={{ maxWidth: 600 }}
                    >
                        <Space align="start">
                            <Form.Item name="name">
                                <Input placeholder="搜索知识库名称" />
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

                </div>
                <Button type="primary" onClick={() => { setEditingRecord(null); setModal('新增'); setIsOpen(true) }}>新增</Button>
                <AddModal editingRecord={editingRecord} modal={modal} isOpen={isOpen} changeIsOpen={changeIsOpen} mutateAsync={handleModalSubmit} isPending={createMutaiton.isPending || updateMutaiton.isPending} />
            </div>

            <div>
                {error !== null && (
                    <Alert
                        type="error"
                        title={error.message}
                        showIcon
                        action={
                            // React 点击按钮时，会把点击事件对象传给处理函数。
                            // 如果不用箭头函数的话，普通函数会把点击事件传给refetch函数
                            // onClick={refetch}          // 点击时调用，React 会传入事件
                            // onClick={() => refetch()}  // 点击时调用，由你决定传什么参数
                            // onClick={refetch()}        // ❌ 渲染时就执行，不是等点击
                            <Button size="small" onClick={() => {
                                refetch();
                            }} loading={isFetching}>重试</Button>
                        }
                    />
                )}
                <Table rowKey="id" loading={isFetching} columns={columns} dataSource={tableData}
                    pagination={{
                        current: page,
                        pageSize,
                        total: data?.total ?? 0,
                        showSizeChanger: true,
                        // pageSizeOptions: ['10', '20', '50', '100'],
                        locale: { items_per_page: '条/页' },
                        showTotal: (total) => `共 ${total} 条`,
                        // onChange: (nextPage, nextPageSize) => {
                        //     setPage(nextPage);
                        //     setPageSize(nextPageSize);
                        // },
                    }}
                    onChange={(pagination, _filters, sorter) => {
                        // 只排一列时，sorter 是一个对象，例如 { field: 'createdAt', order: 'descend' }。表格如果允许多列一起排，它会变成数组。
                        // 你现在只用一列，取数组的第一项是为了两种形状都能读。
                        const currentSorter = Array.isArray(sorter) ? sorter[0] : sorter;
                        const field = currentSorter?.field;
                        const order = currentSorter?.order;

                        const canceled = order !== 'ascend' && order !== 'descend';
                        const nextSortBy = canceled ? 'updatedAt' : field === 'documentCount' || field === 'createdAt' || field === 'updatedAt' ? field : sortBy;
                        const nextSortOrder = order === 'ascend' ? 'asc' : order === 'descend' ? 'desc' : 'desc';
                        const sortChanged = nextSortBy !== sortBy || nextSortOrder !== sortOrder;

                        setSortBy(nextSortBy)
                        setSortOrder(nextSortOrder)
                        setPage(sortChanged ? 1 : (pagination.current ?? 1))
                        setPageSize(pagination.pageSize ?? pageSize)
                    }}
                ></Table >
            </div>
        </div>
    )
}

export default KnowledgeBaseList;