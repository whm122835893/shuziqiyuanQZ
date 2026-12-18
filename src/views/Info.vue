<script setup>
import { API_BASE } from '../config'
import { reactive, computed, ref, onMounted } from 'vue'
import { showToast } from 'vant'
import { useRouter } from 'vue-router'

/*
  源码页面：pages/setting/info/index（name: Info，scope data-v-223cc6b0，auth:true）
  入口：侧栏「账户设置 > 个人信息」route={name:"Info"}
  组件：uo 主页面（Al 容器 title「个人信息」bg-color #FFFFFF）+ 5 行 card
        + 修改昵称弹窗 I（w-modal，输入框 Rl height44 max-length6）
  接口：
    GET  /user/getUserInfo        → userInfo（nickname / mobile / nft_url / qq / wechat）
    POST /user/profile {nickname} → 修改昵称（tl.auth.updateUserInfo）
  源码 computed：
    n = "/static/logo.png"（头像固定）
    c = nft_url 脱敏：长度<=10 原样，否则 slice(0,6)+"****"+slice(-4)
    d = mobile.replace(/^(\d{3})\d{4}(\d{4})$/,"$1****$2")
    s = 点钱包地址 → uni.setClipboardData(nft_url)
    社交信息行：qq && wechat 都有值才显示「已设置」，点击跳 socialInfo
  实测：nickname="vqG9a5gmYQe6RX"、mobile="17587881293"、nft_url="0xe8fa83...96c6aa1c"、qq/wechat=null
  素材：/static/icon/arrow-right.png（32×32）、/static/logo.png（头像）
*/
const API = API_BASE
const router = useRouter()
const token = ref('')
const state = reactive({
  loading: true,
  userInfo: null,
  showNicknamePopup: false,
  nickname: ''
})

// 脱敏（源码 1:1）
const maskMobile = computed(() => {
  const m = state.userInfo?.mobile || ''
  return m.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
})
const maskWallet = computed(() => {
  const l = state.userInfo?.nft_url || ''
  if (!l) return ''
  return l.length <= 10 ? l : l.slice(0, 6) + '****' + l.slice(-4)
})
const socialSet = computed(() => {
  const u = state.userInfo
  return !!(u?.qq && u?.wechat)
})

async function loginAndLoad() {
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
    await loadUserInfo()
  } catch (e) {
    state.loading = false
  }
}

async function loadUserInfo() {
  try {
    const r = await fetch(`${API}/user/getUserInfo`, { headers: { token: token.value } }).then((x) => x.json())
    state.userInfo = r.data || {}
  } catch (e) {
    showToast({ message: '获取信息失败', icon: 'none' })
  } finally {
    state.loading = false
  }
}

// 打开修改昵称弹窗（源码 o：带入当前 nickname）
const openNickname = () => {
  state.nickname = state.userInfo?.nickname || ''
  state.showNicknamePopup = true
}

// 提交昵称（源码 a → POST /user/profile，再 updateUserInfo 刷新）
const submitNickname = async () => {
  const name = (state.nickname || '').trim()
  if (!name) return showToast({ message: '请输入昵称', icon: 'none' })
  try {
    const r = await fetch(`${API}/user/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ nickname: name })
    }).then((x) => x.json())
    showToast({ message: r.msg || '修改成功', icon: 'none' })
    if (r.code === 1 || r.code === 200) {
      state.userInfo = { ...(state.userInfo || {}), nickname: name }
      state.showNicknamePopup = false
    }
  } catch (e) {
    showToast({ message: '修改失败', icon: 'none' })
  }
}

// 复制钱包地址（源码 s）
const copyWallet = async () => {
  const addr = state.userInfo?.nft_url
  if (!addr) return
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(addr)
    else {
      const ta = document.createElement('textarea')
      ta.value = addr
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    showToast({ message: '复制成功', icon: 'none' })
  } catch (e) {
    showToast({ message: '复制失败', icon: 'none' })
  }
}

const onBack = () => history.back()
const goSocial = () => {
  router.push('/pages/setting/socialInfo/index')
}

onMounted(loginAndLoad)
</script>

<template>
  <div class="info-page-wrap">
    <!-- 通用 Al 导航容器：title「个人信息」 -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title">个人信息</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="info-page">
      <div class="card">
        <!-- 头像 -->
        <div class="item">
          <text class="label">头像</text>
          <div class="right">
            <div class="avatar">
              <img src="/img/info/logo.png" alt="">
            </div>
          </div>
        </div>
        <!-- 昵称 -->
        <div class="item" @click="openNickname">
          <text class="label">昵称</text>
          <div class="right">
            <text class="value">{{ state.userInfo?.nickname }}</text>
            <img class="arrow-icon" src="/static/icon/arrow-right.png" alt="">
          </div>
        </div>
        <!-- 手机号 -->
        <div class="item">
          <text class="label">手机号</text>
          <div class="right">
            <text class="value">{{ maskMobile }}</text>
          </div>
        </div>
        <!-- 钱包地址 -->
        <div class="item" @click="copyWallet">
          <text class="label">钱包地址</text>
          <div class="right" v-if="state.userInfo">
            <text class="value">{{ maskWallet }}</text>
            <img class="arrow-icon" src="/static/icon/arrow-right.png" alt="">
          </div>
        </div>
        <!-- 社交信息 -->
        <div class="item" @click="goSocial">
          <text class="label">社交信息</text>
          <div class="right">
            <text v-if="socialSet" class="value">已设置</text>
            <img class="arrow-icon" src="/static/icon/arrow-right.png" alt="">
          </div>
        </div>
      </div>
    </div>

    <!-- 修改昵称弹窗（源码 w-modal I） -->
    <div v-if="state.showNicknamePopup" class="popup-mask" @click="state.showNicknamePopup = false">
      <div class="w-modal" @click.stop>
        <div class="w-modal__title">修改昵称</div>
        <div class="w-modal__content">
          <input
            class="w-modal__input"
            type="text"
            placeholder="请输入昵称"
            maxlength="6"
            v-model="state.nickname"
          >
        </div>
        <div class="w-modal__bottom">
          <div class="w-modal__cancel" @click="state.showNicknamePopup = false">取消</div>
          <div class="w-modal__gap"></div>
          <div class="w-modal__submit" @click="submitNickname">确认</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== 通用 Al 导航（源码 Al，title「个人信息」bg #FFFFFF，1:1 复用） ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* ===== info-page（源码 scope data-v-223cc6b0，1:1） ===== */
.info-page{padding-top:.75rem}
.info-page .card{margin:0 1rem}
.info-page .card .item{height:3.75rem;padding:0 .875rem;display:flex;justify-content:space-between;align-items:center;box-sizing:border-box;background-color:#fff;border:.03125rem solid rgb(243,243,243);border-radius:.5rem;margin-bottom:.5rem}
.info-page .card .item:last-child{margin-bottom:0}
.info-page .card .item .label{font-family:regular,sans-serif;font-weight:400;font-size:.8125rem;line-height:1.125rem;color:#1e2630}
.info-page .card .item .right{display:flex;align-items:center;min-width:0;font-family:regular,sans-serif;font-weight:400;font-size:.8125rem;line-height:1.125rem;color:#1e2630}
.info-page .card .item .right .value{color:rgba(30,38,48,.5)}
.info-page .card .item .right .arrow-icon{margin-left:.25rem;opacity:.5;flex-shrink:0;width:1rem;height:1rem}
.info-page .card .item .right .avatar{width:2.5rem;height:2.5rem;border-radius:50%;overflow:hidden}
.info-page .card .item .right .avatar img{width:2.5rem;height:2.5rem;object-fit:cover}

/* ===== 修改昵称弹窗（源码 w-modal I） ===== */
.popup-mask{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
.w-modal{width:17.5rem;background:#fff;border-radius:.75rem;overflow:hidden}
.w-modal__title{padding:1.5rem 0 .5rem;text-align:center;font-family:ttf-HYX,sans-serif;font-size:1.125rem;font-weight:400;color:#1e2630}
.w-modal__content{padding:.5rem 1.25rem 1.25rem}
.w-modal__input{width:100%;height:2.75rem;box-sizing:border-box;padding:0 .75rem;border:.03125rem solid #e5e5e5;border-radius:.375rem;background:#f7f8fa;font-family:regular,sans-serif;font-size:.875rem;color:#1e2630;outline:none}
.w-modal__input::placeholder{color:rgba(30,38,48,.4)}
.w-modal__bottom{display:flex;height:3rem;border-top:.03125rem solid #f3f3f3}
.w-modal__cancel,.w-modal__submit{flex:1;display:flex;align-items:center;justify-content:center;font-family:regular,sans-serif;font-size:1rem;color:#1e2630}
.w-modal__submit{color:#184aef;font-weight:600}
.w-modal__gap{width:.03125rem;background:#f3f3f3}
</style>
