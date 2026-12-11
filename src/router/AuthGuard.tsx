import { Spin } from "antd";
import { Navigate, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { me } from '../api/auth'

function AuthGuard() {
    const {data, isError, isPending } = useQuery({
        queryKey: ['auth', 'me'],
        queryFn: ({signal})=> me(signal),// 实际发请求的函数，传入取消信号
        retry: false // 401 是正常未登录状态，不要重试，立刻跳登录页
    })

    if(isPending) {
       return  <Spin />
    }

    if (isError || !data) {
        return  <Navigate to="/login" replace />;
    }

    return <Outlet/>
};

export default AuthGuard;