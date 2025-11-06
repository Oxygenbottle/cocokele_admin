import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import ShellLayout from './ShellLayout'
import MenuAdmin from './pages/MenuAdmin'
import TabbarAdmin from './pages/TabbarAdmin'
import HomeCategory from './pages/HomeCategory'
import HomeCategoryDetail from './pages/HomeCategoryDetail'
import HomeMenu from './pages/HomeMenu'
import HomeSubClass from './pages/HomeSubClass'
import HomeRecommendation from './pages/HomeRecommendation'
import Login from './pages/Login'
import { isAuthenticated } from './api'
import ForumAdmin from './pages/ForumAdmin'

function RequireAuth({ children }) {
  const authed = isAuthenticated()
  const location = useLocation()
  if (!authed) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><ShellLayout /></RequireAuth>}>
        <Route index element={<MenuAdmin />} />
        <Route path="/mini" element={<div>系统设置（根据实际接口补充）</div>} />
        <Route path="/menu" element={<MenuAdmin />} />
        <Route path="/tabbar" element={<TabbarAdmin />} />
        <Route path="/home/category" element={<HomeCategory />} />
        <Route path="/home/category/:id" element={<HomeCategoryDetail />} />
        <Route path="/home/menu" element={<HomeMenu />} />
        <Route path="/home/subclass" element={<HomeSubClass />} />
        <Route path="/home/recommendation" element={<HomeRecommendation />} />
        <Route path="/forum" element={<ForumAdmin />} />
      </Route>
    </Routes>
  )
}
