import React from 'react'
import { Card, Form, Input, Button, Typography } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { loginWithPassword, setAuthTokens } from '../api'

export default function Login() {
  const [loading, setLoading] = React.useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const from = location.state?.from?.pathname || '/'

  const onFinish = async (values) => {
    const { username, password } = values
    setLoading(true)
    try {
      const data = await loginWithPassword(username, password)
      if (data?.accessToken) {
        setAuthTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken })
        navigate(from, { replace: true })
      }
    } catch {
      // 错误提示已在拦截器里处理
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(1200px 600px at 0% 0%, #e6f4ff 0%, rgba(230,244,255,0) 70%), radial-gradient(1000px 500px at 100% 100%, #f0f5ff 0%, rgba(240,245,255,0) 70%), linear-gradient(180deg, #ffffff, #f7f9fc)',
        padding: 24,
      }}
    >
      <Card
        style={{
          width: 420,
          backdropFilter: 'saturate(180%) blur(8px)',
          boxShadow: '0 8px 30px rgba(0,0,0,0.06)',
          borderRadius: 16,
        }}
        styles={{ body: { padding: 28 } }}
      >
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <Typography.Title level={2} style={{ marginBottom: 4 }}>Cocokele Admin</Typography.Title>
          <Typography.Text type="secondary">登录到管理后台</Typography.Text>
        </div>
        <Form layout="vertical" onFinish={onFinish} initialValues={{ username: '', password: '' }}>
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}> 
            <Input size="large" autoFocus placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}> 
            <Input.Password size="large" placeholder="请输入密码" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={loading}>
              登录
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}