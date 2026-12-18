/**
 * 登录态工具（对齐原站 be.getInstance().getCurrentToken() / user.logout() / on()）
 * ------------------------------------------------------------------
 * - 登录态存 localStorage.token（与现有 Login/Register/Setting 一致）
 * - isLogin()  是否已登录
 * - setUser()/getUser() 登录用户信息（昵称/手机号/头像）读写
 * - clearLogin() 退出登录：清 token + 用户信息
 * - goLogin(router, opts) 跳登录页（等价原站 on()：reLaunch 到 Login，防重复）
 * - ensureLogin(router) 供页面操作按钮调用：未登录→跳登录并返回 false
 */
import { useRouter } from 'vue-router'

export const TOKEN_KEY = 'token'
export const USER_KEY = 'userinfo'

export const isLogin = () => {
  try { return !!String(localStorage.getItem(TOKEN_KEY) || '').trim() } catch { return false }
}

/** 保存登录成功返回的 userinfo（token/nickname/mobile/avatar/id 等） */
export const setUser = (userinfo) => {
  try {
    if (!userinfo) return
    localStorage.setItem(USER_KEY, JSON.stringify(userinfo))
    if (userinfo.token) localStorage.setItem(TOKEN_KEY, userinfo.token)
  } catch {}
}

export const getUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null') } catch { return null }
}

export const clearLogin = () => {
  try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY) } catch {}
}

let navigating = false
export const goLogin = (router, { replace = true, query } = {}) => {
  if (!router) router = useRouter()
  if (navigating) return
  // 已在登录页则不重复跳
  const cur = router.currentRoute?.value?.path
  if (cur === '/pages/auth/login/index') return
  navigating = true
  try {
    const to = { path: '/pages/auth/login/index' }
    if (query) to.query = query
    if (replace) router.replace(to)
    else router.push(to)
  } finally {
    setTimeout(() => { navigating = false }, 300)
  }
}

/** 供页面内"需登录才能操作"的按钮调用；已登录返回 true，未登录跳登录页返回 false */
export const ensureLogin = (router) => {
  if (isLogin()) return true
  goLogin(router)
  return false
}

export default { isLogin, setUser, getUser, clearLogin, goLogin, ensureLogin, TOKEN_KEY, USER_KEY }
