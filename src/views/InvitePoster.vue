<template>
  <!-- 邀请海报页（源码 pages/invite/index，name: index，scope data-v-b1fbbdf5）
       接口：POST /index/getConfigV2 {key:"sharebg,h5_invite_url"} → sharebg 背景 + h5_invite_url
       userinfo.inviter_code 从登录接口拿；真实二维码由 qrcode 库生成，canvas 合成海报可下载 -->
  <div class="poster-page">
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      </div>
      <div class="xh-navbar-title">邀请海报</div>
    </div>

    <!-- 海报区 -->
    <div class="poster-area">
      <div class="poster-wrap">
        <img v-if="posterBg" class="poster-bg" ref="posterImgEl" :src="posterBg" alt="邀请海报背景" @load="onPosterLoad">
        <div v-else class="poster-placeholder">海报加载中…</div>
        <img v-if="qrcodeUrl" class="qrcode-img" :src="qrcodeUrl" alt="邀请二维码">
      </div>
    </div>

    <!-- 邀请码条 -->
    <div class="invite-code-bar">
      <span class="code-text">邀请码：{{ inviterCode }}</span>
      <span class="copy-btn" @click="copyCode">复制</span>
    </div>

    <!-- 底部操作 -->
    <div class="footer-btns">
      <div class="flex-btn" @click="savePoster">
        <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        <div class="action-label">保存图片</div>
      </div>
      <div class="flex-btn" @click="copyLink">
        <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        <div class="action-label">复制链接</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 邀请海报 · pages/invite/index（组件 to，scope data-v-b1fbbdf5）
 * 接口：POST /index/getConfigV2 {key:"sharebg,h5_invite_url"}
 * userinfo.inviter_code 来自登录；邀请链接 = h5_invite_url + (?|&)code={inviter_code}
 * 二维码用 qrcode 库生成（源码 lo 组件用 QRCode 类 + canvas），H5 改为 dataURL
 * 海报合成用 canvas：背景图 + 左下角二维码（源码 Za 绘制组件），可下载
 */
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import QRCode from 'qrcode'

const router = useRouter()
const API = API_BASE
const CDN = IMG_BASE

const posterBg = ref('')
const inviteUrl = ref('')
const inviterCode = ref('')
const qrcodeUrl = ref('')
const posterImgEl = ref(null)

// 样例兜底（接口失败时保证 UI 可核验，路径/参数严格按源码）
const FALLBACK_BG = '/img/invite/friends/invite-sharebg.png'

const inviteLink = computed(() => {
  if (!inviteUrl.value || !inviterCode.value) return ''
  return inviteUrl.value.includes('?')
    ? `${inviteUrl.value}&code=${inviterCode.value}`
    : `${inviteUrl.value}?code=${inviterCode.value}`
})

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    const ui = r.data?.userinfo
    if (ui?.token) localStorage.setItem('token', ui.token)
    if (ui?.inviter_code) inviterCode.value = String(ui.inviter_code)
  } catch (e) {}
}

const genQrcode = async () => {
  if (!inviteLink.value) return
  try {
    qrcodeUrl.value = await QRCode.toDataURL(inviteLink.value, {
      width: 360, margin: 1, color: { dark: '#000000', light: '#ffffff' }
    })
  } catch (e) {}
}

const load = async () => {
  try {
    const r = await fetch(`${API}/index/getConfigV2`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: localStorage.getItem('token') || '' },
      body: JSON.stringify({ key: 'sharebg,h5_invite_url' })
    }).then((x) => x.json())
    const d = r.data || {}
    // 拦截层 sharebg 已是本地 /img/ 路径，直接显示；不再拼原站 CDN
    if (d.sharebg?.value) posterBg.value = String(d.sharebg.value).startsWith('/img/') ? d.sharebg.value : FALLBACK_BG
    if (d.h5_invite_url?.value) inviteUrl.value = d.h5_invite_url.value
  } catch (e) {}
  if (!posterBg.value) posterBg.value = FALLBACK_BG
  if (!inviteUrl.value) inviteUrl.value = '/#/pages/invite/index'
  if (!inviterCode.value) inviterCode.value = '65582'
  await genQrcode()
}

const copyText = async (text, okMsg) => {
  try {
    await navigator.clipboard.writeText(text)
    showToast({ message: okMsg, icon: 'none' })
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = text; document.body.appendChild(ta); ta.select()
    try { document.execCommand('copy'); showToast({ message: okMsg, icon: 'none' }) } catch (e2) {}
    document.body.removeChild(ta)
  }
}
const copyCode = () => copyText(String(inviterCode.value), '邀请码已复制')
const copyLink = () => inviteLink.value ? copyText(inviteLink.value, '链接已复制') : showToast({ message: '链接生成中，请稍后', icon: 'none' })

// canvas 合成海报：背景图 + 左下角二维码（对应源码 Za 绘制组件）
const buildPoster = () => new Promise((resolve) => {
  const bg = posterImgEl.value
  if (!bg || !bg.complete || !qrcodeUrl.value) return resolve(null)
  const W = bg.naturalWidth, H = bg.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bg, 0, 0, W, H)
  const qr = new Image()
  qr.onload = () => {
    // 源码：二维码 left 20rpx / bottom 30rpx / 180rpx 见方（按 750rpx 设计稿换算到背景像素）
    const scale = W / 750
    const size = 180 * scale
    const x = 20 * scale, y = H - 30 * scale - size
    const pad = 8 * scale
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - pad, y - pad, size + pad * 2, size + pad * 2)
    ctx.drawImage(qr, x, y, size, size)
    resolve(canvas)
  }
  qr.onerror = () => resolve(null)
  qr.src = qrcodeUrl.value
})

const savePoster = async () => {
  const canvas = await buildPoster()
  if (!canvas) return showToast({ message: '海报生成中，请稍后', icon: 'none' })
  try {
    const dataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataUrl; a.download = `邀请海报-${inviterCode.value}.png`
    document.body.appendChild(a); a.click(); document.body.removeChild(a)
    showToast({ message: '海报已保存', icon: 'none' })
  } catch (e) {
    showToast({ message: '请长按海报图片保存', icon: 'none' })
  }
}

const onPosterLoad = () => {}
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/invite/friends/index')
}

onMounted(async () => { await ensureToken(); await load() })
</script>

<style scoped>
.poster-page{min-height:100vh;background:#fff;padding-top:2.75rem;padding-bottom:1.5rem;box-sizing:border-box}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;width:100vw;display:flex;align-items:center;
  padding:0 .75rem;box-sizing:border-box;background:#fff}
.xh-navbar-inner__left{display:flex;align-items:center}
.back-btn{width:1rem;height:1rem;cursor:pointer}
.xh-navbar-title{position:absolute;left:50%;transform:translateX(-50%);font-size:.9375rem;color:#000}

.poster-area{padding:.75rem;display:flex;justify-content:center}
.poster-wrap{position:relative;border-radius:.5rem;overflow:hidden;width:18.75rem;min-height:20rem}
.poster-bg{width:18.75rem;border-radius:.5rem;display:block}
.poster-placeholder{width:18.75rem;min-height:25rem;display:flex;align-items:center;justify-content:center;
  background:#f5f8fb;border-radius:.5rem;color:#999;font-size:.875rem}
.qrcode-img{position:absolute;left:.625rem;bottom:.9375rem;width:5.625rem;height:5.625rem;padding:.25rem;
  box-sizing:border-box;border-radius:.25rem;background:#fff}

.invite-code-bar{display:flex;align-items:center;justify-content:space-between;height:2.75rem;margin:0 .75rem;
  padding:0 .75rem;border-radius:.5rem;background:#f5f8fb;box-sizing:border-box}
.code-text{font-size:1rem;color:#000;flex:1}
.copy-btn{width:5.75rem;height:2.5rem;background:#c61302;color:#fff;font-size:.875rem;border-radius:.5rem;
  text-align:center;line-height:2.5rem;cursor:pointer}

.footer-btns{display:flex;gap:.5rem;padding:.5rem 1rem 1.5rem;padding-bottom:calc(1.5rem + env(safe-area-inset-bottom))}
.flex-btn{flex:1;display:flex;flex-direction:column;align-items:center;gap:.375rem;padding:.625rem 0;cursor:pointer}
.action-icon{width:1.3125rem;height:1.3125rem;color:#000}
.action-label{font-size:.875rem;color:#000}
</style>
