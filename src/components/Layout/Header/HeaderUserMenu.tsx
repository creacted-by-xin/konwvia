import { Button, Space, Tag, message } from 'antd';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from "react-router-dom";
import { useTabsStore } from '../../../store/useTabsStore';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { logout, me } from '../../../api/auth'

export default function HeaderUserMenu() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const resetTabs = useTabsStore(state => state.resetTabs);

    const { data: user } = useQuery({
        queryKey: ['auth', 'me'],
        queryFn: ({ signal }) => me(signal),// 实际发请求的函数，传入取消信号
        retry: false // 401 是正常未登录状态，不要重试，立刻跳登录页
    })

    // 退出时同时清理登录态和页面标签，避免下一次登录继续停留在旧页面。
    // 退出登录必须是 async，因为要等后端把数据库 session 删掉、把 Cookie 清掉
    async function handleLogOut() {
        try {
            await logout()
        } catch {
            // 就算网络抖动或会话本来就过期了，前端依然要继续清理本地状态并跳登录页
            message.warning('退出请求异常，已清理本地登录态');
        } finally {
            queryClient.clear(); // 2. 清空所有 TanStack Query 缓存，防止换号登录看到上个用户的数据
            resetTabs();
            navigate("/login", { replace: true }); // 跳到登录页，replace 防止浏览器后退直接回到受保护页面。
        }
    };


    return (
        <div className='logOut'>
            <div className='useInfo'>
                <Space>
                    <span className="menu-avatar">
                        <UserOutlined />
                    </span>
                    <div>
                        <div className="menu-name">{user?.displayName}</div>
                        <span className="user-name">{user?.email}</span>
                        <Tag color="processing">{user?.account}</Tag>
                    </div>
                </Space>
            </div>

            {/* block 让退出按钮占满弹层宽度，点击区域更明确。 */}
            <Button icon={<LogoutOutlined />} onClick={handleLogOut} danger block>
                退出登录
            </Button>
        </div>
    )
}
