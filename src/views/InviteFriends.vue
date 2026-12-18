<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { reactive, computed, ref, onMounted } from 'vue'
import { showToast } from 'vant'

/*
  源码页面：pages/invite/friends/index（name: InviteFriends，navigation「邀请」，scope data-v-2bcf4957，auth:true）
  入口：「我的」顶部导航「邀请好友」→ v.go({name:"InviteFriends"})
  组件：ao 主页面（Al 页面容器 bg rgba(251,251,251,1) 下拉刷新）+ 邀请码卡 + 统计卡 + 好友列表
        + 邀请人弹窗（m）+ 海报弹窗（u，bottom）
  接口：
    GET  /user/my_invite_info              → myInviteInfo（invite_my_info 我的邀请人 / all_member_count 总数）
    POST /user/ranking {page,list_rows:15,types:2} → 邀请名单 my_list + 统计 numberData{total_num,real_name_num,huifu_num}
    POST /user/bind_invite_user {inviter_code} → 绑定邀请码
    POST /index/getConfigV2 {key:"sharebg,h5_invite_url"} → 海报背景 + 邀请链接
  实测：本账号 inviter_code=65582、未绑定邀请人（invite_my_info=null）、名单空（统计全 0）
        h5_invite_url=本地相对邀请链接（mock 返回 /#/pages/invite/index）
  素材：全部本地化 public/img/invite/friends/（hero/code-card/link-icon/poster-icon/三个统计图标/弹窗图/海报背景）
*/
const API = API_BASE
const token = ref('')
const state = reactive({
  loading: true,
  myInviteInfo: null,
  numberData: {},
  list: [],
  inviterCode: '',
  binding: false,
  showInviter: false,
  showPoster: false,
  inviteUrl: '',
  posterBg: '/img/invite/friends/invite-sharebg.png',
  userinfo: null
})

const ensureToken = async () => {
  if (token.value) return token.value
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
    if (!state.myInviteInfo && r.data?.userinfo) state.userinfo = r.data.userinfo
  } catch { /* 登录失败由接口提示 */ }
  return token.value
}

const fmtTime = (v) => {
  if (!v) return ''
  const n = Number(v)
  const d = new Date(n < 1e12 ? n * 1000 : n)
  if (isNaN(d.getTime())) return ''
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
const friendTime = (it) => fmtTime(it.createtime) || fmtTime(it.share_success_time) || fmtTime(it.first_buy_time) || '--'
const yText = (it) => String(it.y_text ?? '')

// 我的邀请人
const myInviter = computed(() => state.myInviteInfo?.invite_my_info ?? null)
const inviterName = computed(() => {
  const v = myInviter.value
  return v ? String(v.nickname ?? v.name ?? v.mobile ?? v.username ?? '') : ''
})
const inviterMobile = computed(() => {
  const v = myInviter.value
  return v ? String(v.mobile ?? v.phone ?? v.account ?? '') : ''
})
const inviterTime = computed(() => {
  const v = myInviter.value
  return v && fmtTime(v.yao_time) || '--'
})
const inviteCode = computed(() => state.userinfo?.inviter_code || '--')
// 邀请链接：h5_invite_url?code=邀请码
const inviteLink = computed(() => {
  if (!state.inviteUrl || !inviteCode.value || inviteCode.value === '--') return ''
  return state.inviteUrl.includes('?')
    ? `${state.inviteUrl}&code=${inviteCode.value}`
    : `${state.inviteUrl}?code=${inviteCode.value}`
})

const loadMyInfo = async () => {
  const r = await fetch(`${API}/user/my_invite_info`, { headers: { token: token.value } }).then((x) => x.json())
  if (r.code === 1) {
    state.myInviteInfo = r.data || null
    if (Number.isFinite(Number(r.data?.all_member_count))) state.total = Number(r.data.all_member_count)
  }
}
const loadList = async () => {
  const r = await fetch(`${API}/user/ranking`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', token: token.value },
    body: JSON.stringify({ page: 1, list_rows: 15, types: 2 })
  }).then((x) => x.json())
  if (r.code === 1) {
    const d = r.data
    state.numberData = d?.data || {}
    const arr = d?.data?.my_list
    state.list = Array.isArray(arr) ? arr : []
  }
}
const loadConfig = async () => {
  try {
    const r = await fetch(`${API}/index/getConfigV2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'sharebg,h5_invite_url' })
    }).then((x) => x.json())
    const d = r.data || {}
    if (d.sharebg?.value) state.posterBg = `${IMG_BASE}${d.sharebg.value}`
    if (d.h5_invite_url?.value) state.inviteUrl = d.h5_invite_url.value
  } catch { /* 配置失败用本地兜底 */ }
}
const loadAll = async () => {
  state.loading = true
  try {
    await ensureToken()
    await Promise.all([loadMyInfo(), loadList(), loadConfig()])
  } finally { state.loading = false }
}
onMounted(loadAll)

const copyCode = async () => {
  const code = String(inviteCode.value)
  if (!code || code === '--') return showToast({ message: '邀请码暂不可用', icon: 'none' })
  try {
    await navigator.clipboard.writeText(code)
  } catch {
    const el = document.createElement('textarea'); el.value = code
    document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el)
  }
  showToast({ message: '已复制邀请码', icon: 'none' })
}
const copyLink = async () => {
  if (!inviteLink.value) return showToast({ message: '邀请链接暂不可用', icon: 'none' })
  try {
    await navigator.clipboard.writeText(inviteLink.value)
  } catch {
    const el = document.createElement('textarea'); el.value = inviteLink.value
    document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el)
  }
  showToast({ message: '已复制邀请链接', icon: 'none' })
}
const bindInviter = async () => {
  const code = state.inviterCode.trim()
  if (!code) return showToast({ message: '请输入邀请码', icon: 'none' })
  if (state.binding) return
  state.binding = true
  try {
    const r = await fetch(`${API}/user/bind_invite_user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ inviter_code: code })
    }).then((x) => x.json())
    showToast({ message: r.msg || '绑定成功', icon: 'none' })
    if (r.code === 1 || /成功/.test(r.msg || '')) {
      state.inviterCode = ''
      state.showInviter = false
      await loadMyInfo()
    }
  } catch {
    showToast({ message: '绑定失败', icon: 'none' })
  } finally { state.binding = false }
}
const openPoster = () => { state.showPoster = true }
const savePoster = () => showToast({ message: '长按海报图片保存', icon: 'none' })
</script>

<template>
  <div class="invite-page">
    <!-- 邀请概览（hero + 邀请码卡 + 分享） -->
    <div class="invite-overview">
      <img class="invite-hero" src="/img/invite/friends/invite-friends-hero.png" alt="">
      <div class="hero-inviter-trigger" @click="state.showInviter = true"></div>
      <div class="hero-owner-value">{{ inviterMobile || inviterName || '绑定邀请人' }}</div>
      <div class="invite-tools">
        <div class="code-card">
          <img class="code-card__bg" src="/img/invite/friends/invite-code-card.png" alt="">
          <div class="code-card__value">{{ inviteCode }}</div>
          <div class="code-card__copy" @click="copyCode">复制邀请码</div>
        </div>
        <div class="share-actions">
          <div class="share-action" @click="copyLink">
            <img class="share-action__icon" src="/img/invite/friends/invite-link-icon.png" alt="">
            <div class="share-action__label">链接</div>
          </div>
          <div class="share-action" @click="openPoster">
            <img class="share-action__icon" src="/img/invite/friends/invite-poster-icon.png" alt="">
            <div class="share-action__label">海报</div>
          </div>
        </div>
      </div>
    </div>

    <div class="invite-list-title">邀请名单</div>
    <div class="invite-statistics">
      <div class="statistic-card">
        <div class="statistic-card__value">{{ state.numberData?.total_num ?? 0 }}</div>
        <img class="statistic-card__icon statistic-card__icon--register" src="/img/invite/friends/invite-register-icon.png" alt="">
        <div class="statistic-card__label">邀请注册</div>
      </div>
      <div class="statistic-card">
        <div class="statistic-card__value">{{ state.numberData?.real_name_num ?? 0 }}</div>
        <img class="statistic-card__icon statistic-card__icon--verified" src="/img/invite/friends/invite-verified-icon.png" alt="">
        <div class="statistic-card__label">已实名</div>
      </div>
      <div class="statistic-card">
        <div class="statistic-card__value">{{ state.numberData?.huifu_num ?? 0 }}</div>
        <img class="statistic-card__icon statistic-card__icon--wallet" src="/img/invite/friends/invite-wallet-icon.png" alt="">
        <div class="statistic-card__label">已开通钱包</div>
      </div>
    </div>

    <div class="invite-list">
      <div v-for="it in state.list" :key="it.id" class="friend-card">
        <img class="friend-card__avatar" :src="it.avatar?.trim() ? it.avatar : '/img/logo.png'" alt="">
        <div class="friend-card__info">
          <div class="friend-card__name">用户昵称({{ it.nickname }})</div>
          <div class="friend-card__time">{{ friendTime(it) }}</div>
        </div>
        <div class="friend-card__status">{{ yText(it) }}</div>
      </div>
    </div>
    <!-- 公共空态组件（源码 scope e4a1c61f）：empty + mt-200rpx + 172×206rpx 图 +「暂无数据」 -->
    <div v-if="!state.loading && state.list.length === 0" class="empty mt-200rpx">
      <img class="empty__image" src="/img/invite/friends/common-empty.png" alt="">
      <div class="empty__text">暂无数据</div>
    </div>

    <!-- 海报弹窗 -->
    <div v-if="state.showPoster" class="popup-mask" @click="state.showPoster = false">
      <div class="poster-popup" @click.stop>
        <div class="poster-popup__panel"></div>
        <div class="poster-popup__poster">
          <img class="poster-popup__image" :src="state.posterBg" alt="">
          <img v-if="inviteLink" class="poster-popup__qrcode" src="/img/invite/friends/invite-link-icon.png" alt="">
        </div>
        <div class="poster-popup__save" @click="savePoster">保存图片</div>
        <div class="poster-popup__close" @click="state.showPoster = false">
          <img src="/img/invite/friends/inviter-modal-close.png" alt="关闭">
        </div>
      </div>
    </div>

    <!-- 邀请人弹窗（绑定邀请码 / 我的邀请人） -->
    <div v-if="state.showInviter" class="popup-mask" @click="state.showInviter = false">
      <div class="inviter-modal" @click.stop>
        <div class="inviter-modal__header">
          <img class="inviter-modal__logo" src="/img/invite/friends/inviter-modal-logo.png" alt="">
          <div class="inviter-modal__title">{{ myInviter ? '我的邀请人' : '填写邀请码' }}</div>
          <img class="inviter-modal__mascot" src="/img/invite/friends/inviter-modal-mascot.png" alt="">
        </div>
        <div class="inviter-modal__body">
          <div v-if="myInviter" class="inviter-card">
            <div class="inviter-top">
              <img class="inviter-avatar" :src="myInviter.avatar ? myInviter.avatar : ''" alt="">
              <div class="inviter-text">
                <div class="inviter-name">{{ inviterName }}</div>
                <div v-if="inviterMobile" class="inviter-sub">{{ inviterMobile }}</div>
              </div>
            </div>
            <div class="inviter-time">邀请时间：{{ inviterTime }}</div>
          </div>
          <div v-else class="bind-form">
            <input v-model="state.inviterCode" class="bind-input" type="text" placeholder="请输入邀请码">
            <div class="bind-btn" @click="bindInviter">完成</div>
          </div>
        </div>
        <img class="inviter-modal__close" src="/img/invite/friends/inviter-modal-close.png" alt="关闭" @click="state.showInviter = false">
      </div>
    </div>
  </div>
</template>

<style scoped>
.invite-page{min-height:100vh;padding-bottom:2rem;box-sizing:border-box;background:rgba(251,251,251,1)}
/* 邀请概览 */
.invite-overview{position:relative;padding:12.5rem 1.125rem 0;box-sizing:border-box}
.invite-hero{position:absolute;z-index:0;top:0;left:0;width:23.4375rem;height:15.95206rem}
.hero-owner-value{position:absolute;z-index:2;top:10.625rem;left:5.4375rem;width:4.625rem;height:1.125rem;padding-left:.15625rem;box-sizing:border-box;background:#0c45ed;font-family:regular,sans-serif;font-weight:400;font-size:.625rem;line-height:.875rem;color:#fff;white-space:nowrap;overflow:hidden}
.hero-inviter-trigger{position:absolute;z-index:3;top:10.3125rem;left:1.25rem;width:10.25rem;height:1.5rem;cursor:pointer}
.invite-tools{position:relative;z-index:1;display:flex;align-items:flex-start;height:7.6875rem}
.code-card{position:relative;width:11.5625rem;height:7.6875rem;flex:0 0 11.5625rem;overflow:hidden}
.code-card__bg{position:absolute;top:0;right:0;bottom:0;left:0;width:11.5625rem;height:7.6875rem}
.code-card__value{position:absolute;top:2.28125rem;left:.75rem;width:7.625rem;height:2.875rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.875rem;line-height:2.625rem;color:#fff;white-space:nowrap;overflow:hidden}
.code-card__copy{position:absolute;top:5.5rem;left:.75rem;width:4.625rem;height:1.25rem;box-sizing:border-box;border:.0625rem solid rgb(255,255,255);border-radius:.625rem;font-family:regular,sans-serif;font-weight:400;font-size:.625rem;line-height:1.125rem;text-align:center;color:#fff;cursor:pointer}
.share-actions{display:flex;align-items:flex-start;column-gap:1.1875rem;margin-top:3.875rem;margin-left:.9375rem}
.share-action{width:3.6875rem;flex:0 0 3.6875rem;text-align:center;cursor:pointer}
.share-action__icon{display:block;width:3.6875rem;height:3.75rem}
.share-action__label{margin-top:-.3125rem;font-family:regular,sans-serif;font-weight:400;font-size:.625rem;line-height:1.1875rem;color:#333}
/* 邀请名单标题 */
.invite-list-title{width:6rem;height:1.9375rem;margin-top:.47438rem;margin-left:1.125rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.25rem;line-height:1.75rem;color:#000;white-space:nowrap}
/* 统计卡 */
.invite-statistics{display:grid;grid-template-columns:repeat(3,6.625rem);column-gap:.6875rem;margin-top:.46313rem;margin-left:1.125rem}
.statistic-card{position:relative;width:6.625rem;height:4.5rem;box-sizing:border-box;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden}
.statistic-card__value{position:absolute;top:.65625rem;left:.625rem;height:1.9375rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.25rem;line-height:1.75rem;color:#000}
.statistic-card__icon{position:absolute;top:1.3125rem}
.statistic-card__icon--register{left:4.3125rem;width:1.8125rem;height:1.875rem}
.statistic-card__icon--verified{left:4.4375rem;width:1.6875rem;height:1.9375rem}
.statistic-card__icon--wallet{top:1.375rem;left:4.4375rem;width:1.6875rem;height:1.8125rem}
.statistic-card__label{position:absolute;top:3rem;left:.625rem;height:.875rem;font-family:regular,sans-serif;font-weight:400;font-size:.625rem;line-height:.875rem;color:rgba(14,14,15,.5);white-space:nowrap}
/* 好友列表 */
.invite-list{padding:.8125rem 1.125rem .75rem}
.friend-card{position:relative;display:flex;width:21.1875rem;height:4.5rem;margin-bottom:.625rem;box-sizing:border-box;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden}
.friend-card__avatar{width:2.75rem;height:2.75rem;margin-top:.875rem;margin-left:.875rem;border-radius:50%;flex:0 0 2.75rem;object-fit:cover}
.friend-card__info{width:10rem;margin-top:1.125rem;margin-left:.4375rem;overflow:hidden}
.friend-card__name{font-family:semibold,sans-serif;font-weight:600;font-size:.875rem;line-height:1.1875rem;color:#333;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.friend-card__time{margin-top:.0625rem;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(14,14,15,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.friend-card__status{position:absolute;top:0;right:0;width:4.875rem;height:1.125rem;border-radius:0 .4375rem;background:#184aef;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;text-align:center;color:#fff;white-space:nowrap;overflow:hidden}
/* 公共空态（源码 scope e4a1c61f）：empty mt-200rpx + 172×206rpx 图 + 暂无数据 */
.empty{display:flex;flex-direction:column;align-items:center}
.mt-200rpx{margin-top:6.25rem}
.empty__image{width:5.375rem;height:6.4375rem}
.empty__text{margin-top:.5rem;color:rgba(14,14,15,.4);font-size:.75rem}
/* 弹窗遮罩 */
.popup-mask{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
/* 海报弹窗 */
.poster-popup{position:relative;width:23.4375rem;height:35.375rem}
.poster-popup__panel{position:absolute;top:19.375rem;left:0;z-index:1;width:23.4375rem;height:16rem;background:#fff;box-shadow:0 .3125rem .625rem .0625rem rgba(0,0,0,.05);border-radius:1.25rem 1.25rem 0 0}
.poster-popup__poster{position:absolute;top:0;left:1.0625rem;z-index:2;width:21.375rem;height:34.125rem;border-radius:1rem;overflow:hidden;transform:scale(.9);transform-origin:top center}
.poster-popup__image{display:block;width:21.375rem;height:34.125rem;object-fit:cover}
.poster-popup__qrcode{position:absolute;left:1.96875rem;bottom:1.96875rem;width:6.5625rem;height:6.5625rem;background:#fff;padding:.375rem;box-sizing:border-box}
.poster-popup__save{position:absolute;top:31.4375rem;left:2.09375rem;z-index:3;width:19.25rem;height:2.9375rem!important;border-radius:.6875rem!important;font-family:semibold,sans-serif;font-weight:600!important;font-size:.9375rem!important;line-height:2.9375rem!important;text-align:center;color:#fff;background-image:url(/img/buttons/primary-action-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;cursor:pointer}
.poster-popup__close{position:absolute;top:-2.5rem;right:.5rem;z-index:4;display:flex;align-items:center;justify-content:flex-end;width:2.75rem;height:2.5rem;padding-right:.25rem;box-sizing:border-box;cursor:pointer}
.poster-popup__close img{display:block;width:1.75rem;height:1.75rem}
/* 邀请人弹窗 */
.inviter-modal{position:relative;width:21.4375rem;height:19.5625rem}
.inviter-modal__header{position:absolute;top:0;left:0;z-index:1;width:21.4375rem;height:6.375rem;background:#004cff;border-radius:.625rem .625rem 0 0;overflow:hidden}
.inviter-modal__logo{position:absolute;top:1.08817rem;left:1.375rem;width:8.81249rem;height:.8699rem}
.inviter-modal__title{position:absolute;top:2.16187rem;left:1.375rem;width:7.125rem;height:2.25rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.5rem;line-height:2.125rem;color:#fff;white-space:nowrap}
.inviter-modal__mascot{position:absolute;top:.3125rem;left:16.375rem;width:4rem;height:4.125rem}
.inviter-modal__body{position:absolute;top:4.9375rem;left:0;z-index:2;width:21.4375rem;height:10.375rem;background:#fff;box-shadow:0 .3125rem .625rem .0625rem rgba(0,0,0,.05);border-radius:.5rem;overflow:hidden}
.inviter-modal__close{position:absolute;top:17.0625rem;left:9.5rem;z-index:3;width:2.5rem;height:2.5rem;cursor:pointer}
.bind-input{position:absolute;top:1.4375rem;left:1.5625rem;width:18.3125rem;height:3rem;box-sizing:border-box;padding:0 .6875rem;border:2rpx solid rgba(243,243,243,1);border-radius:.5rem;background:rgba(255,255,255,1);color:rgba(30,38,48,1);font-size:.875rem;outline:none}
.bind-btn{position:absolute;top:5.625rem;left:1.25rem;width:18.9375rem;height:3.375rem!important;border-radius:0!important;font-family:semibold,sans-serif;font-weight:600!important;font-size:1rem!important;line-height:3.375rem!important;text-align:center;color:#fff;background-image:url(/img/auth/carrier-login-button.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;cursor:pointer}
.inviter-card{padding:1.875rem 1.5625rem 0;box-sizing:border-box;text-align:left}
.inviter-top{display:flex;align-items:center}
.inviter-avatar{width:3.375rem;height:3.375rem;border-radius:3.375rem;background:#f2f2f2;flex-shrink:0;object-fit:cover}
.inviter-text{margin-left:.5rem;font-family:regular,sans-serif}
.inviter-name{font-family:regular,sans-serif;font-weight:400;font-size:.875rem;line-height:1.25rem;color:#2b2b2b}
.inviter-sub{margin-top:.1875rem;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(43,43,43,.7)}
.inviter-time{margin-top:1rem;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(43,43,43,.8)}
</style>
