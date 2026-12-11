import { useNavigate } from "react-router-dom";
import loginBackground from '../../assets/login-bg.png';
import { Form, Input, Button } from 'antd';
import { login, register } from "../../api/auth";
import { message } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import './index.css';
import { useState } from "react";

interface FieldType {
    account: string;
    displayName: string;
    password: string;
    password2: string;
    remember?: boolean;
    email?: string;
}

function Login() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [form] = Form.useForm<FieldType>();
    const [isRegister, setIsRegister] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    async function onFinish(values: FieldType) {
        try {
            setSubmitting(true)
            if (isRegister) {
                setSubmitting(true)
                await register({ account: values.account, displayName: values.displayName, password: values.password2, email: values.email});
                message.success('注册成功，请登录');
                setIsRegister(false);
                form.resetFields();
            } else {
                const user = await login({ account: values.account, password: values.password })
                if (user) {
                    // 把刚拿到的用户信息直接写入 TanStack Query 缓存，跳去首页时 AuthGuard 直接放行
                    queryClient.setQueryData(['auth', 'me'], user);
                    message.success(`欢迎回来，${user.displayName}`);
                    navigate("/", { replace: true });
                }
            }

        } catch (err) {
            const meg = err instanceof Error ? err.message : '操作失败，请稍后重试';
            message.error(meg)
        } finally {
            setSubmitting(false)
        }
    };

    const onFinishFailed = (errorInfo: unknown) => {
        console.log('Failed:', errorInfo);
    };

    return (
        <div
            className="login-page"
            style={{ backgroundImage: `url(${loginBackground})` }}
        >
            <div className="login-panel">
                <div className="login-header">
                    <h1>{isRegister ? '创建账号' : '欢迎回来'}</h1>
                    <p>{isRegister ? '注册 Knowvia，开始管理你的知识库' : '登录 Knowvia，继续管理你的知识库'}</p>
                </div>

                <Form
                    className="login-form"
                    name="login"
                    layout="vertical"
                    initialValues={{ remember: true }}
                    onFinish={onFinish}
                    onFinishFailed={onFinishFailed}
                    autoComplete="off"
                    form={form}
                >
                    {
                        isRegister ?
                            (<><Form.Item<FieldType>
                                label="账号"
                                name="account"
                                rules={[{ required: true, message: '请输入账号!' }
                                ]}
                            >
                                <Input placeholder="请输入账号" />
                            </Form.Item>
                                <Form.Item<FieldType>
                                    label="用户名"
                                    name="displayName"
                                    rules={[{ required: true, message: '请输入用户名!' }
                                    ]}
                                >
                                    <Input placeholder="请输入用户名" />
                                </Form.Item>
                                <Form.Item<FieldType>
                                    label="密码"
                                    name="password"
                                    rules={[{ required: true, message: '请输入密码!' },
                                    { min: 6, message: '密码至少 6 个字符' },
                                    ]}
                                >
                                    <Input.Password placeholder="请输入密码" />
                                </Form.Item>
                                <Form.Item<FieldType>
                                    label="确认密码"
                                    name="password2"
                                    dependencies={['password']} // 只要上面的「密码」被修改，自动重新校验「确认密码」
                                    rules={[{ required: true, message: '请确认密码!' },
                                    ({ getFieldValue }) => ({
                                        validator(_, value) {
                                            // 没填时交给上面的 required 提示；填了且和 password 一致就放行
                                            if (!value || getFieldValue('password') === value) {
                                                return Promise.resolve();
                                            }
                                            // 不一致就 reject，这句话会自动以红字显示在「确认密码」框正下方
                                            return Promise.reject(new Error('两次输入的密码不一致'));
                                        },
                                    }),
                                    ]}
                                >
                                    <Input.Password placeholder="请确认密码" />
                                </Form.Item>
                                <Form.Item<FieldType>
                                    label="邮箱"
                                    name="email"
                                    rules={[{ type: 'email', message: '邮箱格式不正确' }]}
                                >
                                    <Input placeholder="请输入邮箱" />
                                </Form.Item>
                            </>)
                            :
                            (<><Form.Item<FieldType>
                                label="账号"
                                name="account"
                                rules={[{ required: true, message: '请输入账号!' }
                                ]}
                            >
                                <Input placeholder="请输入账号" />
                            </Form.Item>


                                <Form.Item<FieldType>
                                    label="密码"
                                    name="password"
                                    rules={[{ required: true, message: '请输入密码!' },
                                    { min: 6, message: '密码至少 6 个字符' },
                                    ]}
                                >
                                    <Input.Password placeholder="请输入密码" />
                                </Form.Item></>)
                    }
                    <Form.Item>
                        <Button loading={submitting} className="login-submit" type="primary" htmlType="submit" block>
                            {isRegister ? '注册' : '登录'}
                        </Button>
                    </Form.Item>
                    {/* text-align: center 是写在「块级父容器」上，用来让它里面的行内子元素（文字、按钮、图片）居中的；它不能让自己居中！ */}
                    <div style={{textAlign: 'center'}}>
                        <Button type='link' style={{ textAlign: 'center', fontSize: '12px' }}
                            onClick={() => { form.resetFields(); setIsRegister(prev => (!prev)); }}>
                            {isRegister ? '已有账号？去登录' : '没有账号？去注册'}
                        </Button>
                    </div>
                </Form>
            </div>
        </div>
    )
}

export default Login;
