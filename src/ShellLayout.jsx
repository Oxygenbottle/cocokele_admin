import React from 'react'
import { Layout, Menu, theme, Button, Space } from 'antd'
import { HomeOutlined, AppstoreOutlined, BarsOutlined, MenuOutlined, SettingOutlined, LogoutOutlined } from '@ant-design/icons'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearAuthTokens, getRefreshToken, logout as apiLogout } from './api'

const { Header, Sider, Content } = Layout

export default function ShellLayout() {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken()
  const location = useLocation()
  const navigate = useNavigate()
  const selectedKeys = React.useMemo(() => {
    const path = location.pathname
    if (path.startsWith('/home/category')) return ['/home/category']
    if (path.startsWith('/home/subclass') || path.startsWith('/home/recommendation')) return ['/home/category']
    if (path.startsWith('/forum')) return ['/forum']
    return [path]
  }, [location.pathname])

  const items = [
    { key: '/mini', icon: <SettingOutlined />, label: <Link to="/mini">系统设置</Link> },
    { key: '/menu', icon: <MenuOutlined />, label: <Link to="/menu">菜单管理</Link> },
    { key: '/tabbar', icon: <BarsOutlined />, label: <Link to="/tabbar">小程序菜单栏</Link> },
    { key: '/forum', icon: <AppstoreOutlined />, label: <Link to="/forum">论坛管理</Link> },
    {
      type: 'group',
      label: '首页',
      children: [
        { key: '/home/category', icon: <AppstoreOutlined />, label: <Link to="/home/category">首页一级分类</Link> },
        { key: '/home/menu', icon: <MenuOutlined />, label: <Link to="/home/menu">首页菜单</Link> },
        // SubClass 和 Recommendation 不再作为左侧菜单直达入口，通过“首页一级分类”进入子页面
      ],
    },
  ]

  const handleLogout = async () => {
    try {
      const rt = getRefreshToken()
      if (rt) {
        await apiLogout(rt)
      }
    } catch {
      // ignore
    } finally {
      clearAuthTokens()
      navigate('/login', { replace: true })
    }
  }

  return (
    <Layout className="app-shell-layout">
      <Sider breakpoint="lg" collapsedWidth="0">
        <div style={{ height: 48, margin: 16, color: '#fff', display: 'flex', alignItems: 'center' }}>
          <HomeOutlined style={{ marginRight: 8 }} /> Cocokele Admin
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={selectedKeys} items={items} />
      </Sider>
      <Layout>
        <Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 9,
            padding: '0 16px',
            background: colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 8,
          }}
        >
          <Space size={8}>
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>
              退出登录
            </Button>
          </Space>
        </Header>
        <Content style={{ margin: 0 }}>
          <div
            style={{
              padding: 24,
              minHeight: '100%',
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}