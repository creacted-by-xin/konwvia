import { Alert, Button, Form, Select, Space, Table, Modal, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import Input from "antd/es/input/Input";
import { UploadModal } from "../../../components/Modal";
import { useTabsStore } from "../../../store/useTabsStore";
import type { DocumentType } from "../../../types/domain";
import { getKnowledgeBase } from "../../../api/knowledgeBases";
import { listDocuments, removeDocument } from "../../../api/documents";
import { formatDateTime } from "../../../utils/formatDate";
import './index.css'

const statusLabels: Record<DocumentType["status"], string> = {
    pending: '待处理',
    processing: '解析中',
    ready: '已完成',
    failed: '失败',
};

interface DetailQueryForm {
    name?: string;
    docStatus?: DocumentType["status"];
};

function KnowledgeBaseDetail() {
    const navigate = useNavigate();
    const [form] = Form.useForm<DetailQueryForm>();

    const addTab = useTabsStore(s => s.addTab);
    // 根据URL里的id自动补一个tab
    const { knowledgeBaseId: id } = useParams();
    const tabKey = `/knowledge-bases/${id}`
    const savedName = useTabsStore(state => state.querys[tabKey]?.name ?? '');
    const savedStatus = useTabsStore(state => state.querys[tabKey]?.docStatus);
    const setDetailQuery = useTabsStore(state => state.setDetailQuery);
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sortBy, setSortBy] = useState<'fileSize' | 'uploadeById'>('uploadeById');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    // 给我这个全局管家的遥控器
    // useQuery 只管自己那一份数据（比如列表）。
    // 新建成功后，列表那份缓存还是旧的。列表自己不知道「有人刚写过数据」。
    // 所以要在 mutation 成功后，对管家说：['knowledge-bases', 'list'] 这份过期了，请重新拉。」
    const queryClient = useQueryClient();


    const { data: currentKnowledgeBase } = useQuery({
        queryKey: ['knowledge-bases', id],
        queryFn: ({ signal }) => getKnowledgeBase(Number(id), signal),
        enabled: Boolean(id),
        retry: false,
        refetchOnWindowFocus: false,
    });

    // 当前知识库下的文档列表
    const {
        data,
        isFetching,
        error,
        refetch: documentsRefetch,
    } = useQuery({
        queryKey: ['knowledge-bases', id, 'documents', { page, pageSize, q: savedName, status: savedStatus, sortBy, sortOrder }],
        queryFn: ({ signal }) => listDocuments(signal, Number(id), { page, pageSize, q: savedName, status: savedStatus, sortBy, sortOrder }),
        enabled: Boolean(id),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const tableData = data?.items ?? [];

    // 删除
    const removeMutation = useMutation({
        mutationFn: (dcId: number)=> removeDocument(Number(id), dcId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ['knowledge-bases', id],
            })
        }
    })


    const readyCount = tableData.filter(item => item.status === 'ready').length;
    const processingCount = tableData.filter(item => item.status === 'processing').length;
    const failedCount = tableData.filter(item => item.status === 'failed').length;

    // 刷新后，新建该路由的tab标签
    useEffect(() => {
        if (!id) return;
        if (!currentKnowledgeBase) return;
        const path = `/knowledge-bases/${id}`;

        addTab({
            key: path,
            label: `${currentKnowledgeBase.name}-详情`,
            path: path,
            closable: true
        })
    }, [id, addTab, currentKnowledgeBase])

    useEffect(() => {
        form.setFieldsValue({
            name: savedName,
            docStatus: savedStatus,
        })
    }, [tabKey, savedName, savedStatus, form])

    // 列名
    const columns: ColumnsType<DocumentType> = [
        {
            title: '文档名称',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: '类型',
            dataIndex: 'fileType',
            key: 'fileType',
        },
        {
            title: '大小',
            dataIndex: 'fileSize',
            key: 'fileSize',
            sorter: true,
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            render: (status: DocumentType["status"]) => statusLabels[status] ?? status
        },
        {
            title: '上传人',
            dataIndex: 'uploadedBy',
            key: 'uploadedBy',
        },
        {
            title: '上传时间',
            dataIndex: 'uploadedAt',
            key: 'uploadedAt',
            sorter: true,
            render: (value: string) => formatDateTime(value),
        },
        {
            title: '操作',
            key: 'action',
            render: (_, record) => (
                <Space size="medium">
                    <a>下载</a>
                    <a onClick={() => onClickDelete(record)}>删除</a>
                </Space>
            ),
        },
    ];

    async function onFinish(values: DetailQueryForm) {
        setDetailQuery(tabKey, {
            name: values.name?.trim() ?? "",
            docStatus: values.docStatus,
        });

        await documentsRefetch();
    };

    function onClickDelete(record: DocumentType) {
        Modal.confirm({
            title: '确认删除知识库',
            content: `确定要删除「${record.name}」吗？删除后关联文档和对话也将一并清除，不可恢复。`,
            okText: '确认删除',
            okType: 'danger', // 按钮变红，警示高危操作
            cancelText: '取消',
            centered: true,
            onOk: async () => {
                try {
                    await removeMutation.mutateAsync(record.id);
                    message.success('删除成功');
                } catch (error: unknown) {
                    message.error(
                        error instanceof Error ? error.message : '删除失败'
                    );
                }
            },
        });

    }

    async function onReset() {
        if (!id) return;
        form.resetFields();
        setDetailQuery(tabKey, {});
        await documentsRefetch();
    };

    function entryChat() {
        if (!id) return;

        if (!currentKnowledgeBase) return;
        const path = `/knowledge-bases/${id}/chat`;

        addTab({
            key: path,
            label: `${currentKnowledgeBase.name}-对话`,
            path,
            closable: true
        });
        navigate(path);
    }

    function changeIsOpen(isOpen: boolean) {
        setIsOpen(isOpen)
    }

    return (<div>
        <div className="KnowledgeBaseDetailPage">
            <h1 className="title">{currentKnowledgeBase?.name || '未知'}知识库</h1>
            <div className="desc">{currentKnowledgeBase?.description || ''}</div>
            <div className="toolbar">
                <Space size='medium' >
                    <Button className="upload" onClick={() => setIsOpen(true)}>上传文档</Button>
                    <UploadModal isOpen={isOpen} changeIsOpen={changeIsOpen} />
                    <Button className="upload ask" onClick={entryChat}>开始问答</Button>
                </Space>
                <Form
                    className="query"
                    form={form}
                    onFinish={onFinish}
                    style={{ maxWidth: 600 }}
                >
                    <Form.Item className='formItem' name="name">
                        <Input placeholder="文档名称" value={savedName}/>
                    </Form.Item>
                    <Form.Item className='formItem' name="docStatus">
                        <Select placeholder="状态"
                            style={{ width: 140 }}
                            value={savedStatus}
                            options={[
                                { label: '待处理', value: 'pending' },
                                { label: '解析中', value: 'processing' },
                                { label: '已完成', value: 'ready' },
                                { label: '失败', value: 'failed' },
                            ]} />
                    </Form.Item>

                    <Form.Item className='formItem'>
                        <Space align="center">
                            <Button type="primary" htmlType="submit" loading={isFetching}>
                                查询
                            </Button>
                            <Button htmlType="button" onClick={onReset} loading={isFetching}>
                                重置
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
                <div className="countList">
                    <div className="countItem">
                        <div>总文档</div>
                        <div className="count">{tableData.length}</div>
                    </div>
                    <div className="countItem">
                        <div>可问答</div>
                        <div className="count" style={{ color: readyCount > 0 ? 'green' : undefined }}>
                            {readyCount}
                        </div>
                    </div>
                    <div className="countItem">
                        <div>解析中</div>
                        <div className="count" style={{ color: processingCount > 0 ? 'orange' : undefined }}>
                            {processingCount}
                        </div>
                    </div>
                    <div className="countItem">
                        <div>失败</div>
                        <div className="count" style={{ color: failedCount > 0 ? 'red' : undefined }}>
                            {failedCount}
                        </div>
                    </div>
                </div>

            </div>

            <div>
                {error !== null && (
                    <Alert
                        type="error"
                        title={error.message}
                        showIcon
                        action={
                            <Button
                                size="small"
                                onClick={() => {
                                    void documentsRefetch();
                                }}
                                loading={isFetching}
                            >
                                重试
                            </Button>
                        }
                    />
                )}
                <Table
                    rowKey="id"
                    loading={isFetching}
                    columns={columns}
                    dataSource={tableData}
                    showSorterTooltip={false}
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
                        const nextSortBy = canceled ? 'uploadeById' :  field === 'fileSize' || field === 'uploadeById' ? field : sortBy;
                        const nextSortOrder = order === 'ascend' ? 'asc' : order === 'descend' ? 'desc' : 'desc';
                        const sortChanged = nextSortBy !== sortBy || nextSortOrder !== sortOrder;

                        setSortBy(nextSortBy)
                        setSortOrder(nextSortOrder)
                        setPage(sortChanged ? 1 : (pagination.current ?? 1))
                        setPageSize(pagination.pageSize ?? pageSize)
                    }}
                />
            </div>
        </div>
    </div>)
};

export default KnowledgeBaseDetail;
