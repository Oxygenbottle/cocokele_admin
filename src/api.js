// Axios instance and Admin API definitions
import axios from 'axios'
import { message } from 'antd'

// In dev, keep baseURL empty and call path starting with /api to hit Vite proxy.
// In prod, set VITE_API_BASE_URL to like https://oxygen.cool so /api/... => https://oxygen.cool/api/...
const baseURL = import.meta.env.VITE_API_BASE_URL || ''

// --- Auth token storage helpers ---
const ACCESS_TOKEN_KEY = 'ck_admin_access_token'
const REFRESH_TOKEN_KEY = 'ck_admin_refresh_token'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY) || ''
}
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY) || ''
}
export function setAuthTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
}
export function clearAuthTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}
export function isAuthenticated() {
  return !!getAccessToken()
}

export const http = axios.create({
  baseURL,
  timeout: 20000,
})

// Attach Authorization header
http.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let pendingQueue = []
function processQueue(error, token = null) {
  pendingQueue.forEach(({ resolve, reject, originalRequest }) => {
    if (error) {
      reject(error)
    } else if (token) {
      originalRequest.headers.Authorization = `Bearer ${token}`
      resolve(http(originalRequest))
    }
  })
  pendingQueue = []
}

http.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const originalRequest = err.config || {}
    const status = err?.response?.status
    const msg = err?.response?.data?.message || err?.response?.data?.error || err.message || 'Request Error'

    // 对非 401 错误直接提示
    if (status !== 401) {
      message.error(msg)
      return Promise.reject(err)
    }

    // 对 /api/auth/* 请求不做刷新尝试
    const url = originalRequest?.url || ''
    if (url.includes('/api/auth/')) {
      return Promise.reject(err)
    }

    // 401 尝试使用刷新令牌换新
    const refreshToken = getRefreshToken()
    if (!refreshToken || originalRequest._retry) {
      // 无刷新令牌或刷新失败，清空并跳转登录
      clearAuthTokens()
      message.error('登录状态已失效，请重新登录')
      return Promise.reject(err)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject, originalRequest })
      })
    }

    originalRequest._retry = true
    isRefreshing = true
    try {
      const data = await http.post('/api/auth/refresh', { refreshToken })
      const newAccess = data?.accessToken
      const newRefresh = data?.refreshToken
      if (newAccess) {
        setAuthTokens({ accessToken: newAccess, refreshToken: newRefresh })
        processQueue(null, newAccess)
        // 重试当前请求
        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${newAccess}`
        return http(originalRequest)
      }
      clearAuthTokens()
      return Promise.reject(err)
    } catch (e) {
      clearAuthTokens()
      processQueue(e, null)
      return Promise.reject(e)
    } finally {
      isRefreshing = false
    }
  }
)

// ---------------- Auth APIs ----------------
export const loginWithPassword = (username, password) =>
  http.post('/api/auth/login/password', { username, password })

export const refreshAccessToken = (refreshToken) =>
  http.post('/api/auth/refresh', { refreshToken })

export const logout = (refreshToken) =>
  http.post('/api/auth/logout', { refreshToken })

// ---------------- Admin - Menu ----------------
export const getMenus = (params) => http.get('/api/admin/menu', { params })
export const createMenu = (data) => http.post('/api/admin/menu', data)
export const updateMenu = (id, data) => http.put(`/api/admin/menu/${id}`, data)
export const deleteMenu = (id) => http.delete(`/api/admin/menu/${id}`)

// ---------------- Admin - Tabbar ----------------
export const getTabbars = (params) => http.get('/api/admin/tabbar', { params })
export const createTabbar = (data) => http.post('/api/admin/tabbar', data)
export const updateTabbar = (id, data) => http.put(`/api/admin/tabbar/${id}`, data)
export const deleteTabbar = (id) => http.delete(`/api/admin/tabbar/${id}`)

// ---------------- Admin - Home Init Mock ----------------
export const homeInitMock = () => http.post('/api/admin/home/init-mock')

// ---------------- Admin - Home Category ----------------
export const getHomeCategories = (params) => http.get('/api/admin/home/categories', { params })
export const createHomeCategory = (data) => http.post('/api/admin/home/categories', data)
export const updateHomeCategory = (id, data) => http.put(`/api/admin/home/categories/${id}`, data)
export const deleteHomeCategory = (id) => http.delete(`/api/admin/home/categories/${id}`)

// ---------------- Admin - Home Menu ----------------
export const getHomeMenus = () => http.get('/api/admin/home/menus')
export const getHomeMenusByCategory = (categoryId) =>
  http.get(`/api/admin/home/categories/${categoryId}/menus`)

// ---------------- Admin - Home SubClass ----------------
export const getHomeSubClasses = () => http.get('/api/admin/home/subclasses')
export const getHomeSubClassesByCategory = (categoryId) =>
  http.get(`/api/admin/home/categories/${categoryId}/subclasses`)
export const createHomeSubClass = (data) => http.post('/api/admin/home/subclasses', data)
export const updateHomeSubClass = (id, data) => http.put(`/api/admin/home/subclasses/${id}`, data)
export const deleteHomeSubClass = (id) => http.delete(`/api/admin/home/subclasses/${id}`)

// ---------------- Admin - Home Recommendation ----------------
export const getHomeRecommendations = () => http.get('/api/admin/home/recommendations')
export const getHomeRecommendationsByCategory = (categoryId) =>
  http.get(`/api/admin/home/categories/${categoryId}/recommendations`)
// 新增：Admin - Home Recommendation 增删改
export const createHomeRecommendation = (data) => http.post('/api/admin/home/recommendations', data)
export const updateHomeRecommendation = (id, data) => http.put(`/api/admin/home/recommendations/${id}`, data)
export const deleteHomeRecommendation = (id) => http.delete(`/api/admin/home/recommendations/${id}`)

// ---------------- Admin - Forum Posts ----------------
export const getAdminPosts = (params) => http.get('/api/admin/posts', { params })
export const getAdminPostsByCategory = (categoryId, subClassId) =>
  http.get(`/api/admin/posts/categories/${categoryId}`, { params: subClassId ? { subClassId } : {} })
export const createAdminPost = (data) => http.post('/api/admin/posts', data)
export const updateAdminPost = (id, data) => http.put(`/api/admin/posts/${id}`, data)
export const deleteAdminPost = (id) => http.delete(`/api/admin/posts/${id}`)