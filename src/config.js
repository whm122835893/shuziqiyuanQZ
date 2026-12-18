/**
 * 全局接口/图片地址配置（唯一来源）
 * ------------------------------------------------------------------
 * 复刻工程零原站依赖：所有默认值均为本地相对路径，断网可跑。
 * - API_BASE：数据接口根。用相对 /api，mock 拦截层靠 URL 里的 /api/ 特征
 *   识别并查本地数据返回，不发起真实网络请求（见 src/mock/request.js）。
 * - IMG_BASE：图片根。用 '/' 使 /uploads/... 拼成本地 public/uploads 下的文件。
 * - SITE_URL：本工程站内跳转根，置空即留在本地。
 */
const env = import.meta.env || {}

export const API_BASE = (env.VITE_API_BASE || '/api').replace(/\/$/, '')
export const IMG_BASE = (env.VITE_IMG_BASE || '').replace(/\/$/, '')
export const SITE_URL = (env.VITE_SITE_URL || '').replace(/\/$/, '')

/**
 * 图片地址拼接：相对 /uploads 路径拼本地 IMG_BASE，http(s) 绝对地址原样返回。
 * 与源码 ct().join 行为一致。
 */
export const imgUrl = (p) => {
  if (!p) return ''
  const s = String(p)
  if (/^https?:\/\//i.test(s) || s.startsWith('/img/') || s.startsWith('data:')) return s
  return IMG_BASE + (s.startsWith('/') ? s : '/' + s)
}

export default { API_BASE, IMG_BASE, SITE_URL, imgUrl }
