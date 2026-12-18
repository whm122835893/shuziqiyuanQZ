<script setup>
import { API_BASE } from '../config'
import { reactive, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'

/*
  源码页面：pages/wallet/index/index（name: 我的钱包，scope data-v-7fba237c）
  组件：jo 主页面 + M 导航（loading/title/bg-color/title-color）+ 钱包卡列表
  接口：GET /index/getPaymentList?scene=2（scene=Bl.MARKET=2）仅用于展示钱包卡版式

  【本项目不接入第三方支付】
  源码点击卡片会跳汇付钱包（wallet_api / open_api / fee_api → fpay.cloudpnr.com），
  当前项目用不到第三方支付，故移除全部第三方开户/收银台跳转，点击仅作本地提示。
*/
const router = useRouter()
const API = API_BASE
const token = ref('')
const state = reactive({ walletList: [], loading: true })

const ensureToken = async () => {
  if (token.value) return token.value
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch { /* 拿不到 token 时接口会提示登录 */ }
  return token.value
}

const load = async () => {
  try {
    await ensureToken()
    const r = await fetch(`${API}/index/getPaymentList?scene=2`, {
      headers: { token: token.value }
    }).then((x) => x.json())
    if (r.code === 1) {
      // [模拟] ?wallet=unopen 让已开通账号可预览未开通态（按钮「开通」）
      state.walletList = (r.data || []).map((w) => {
        if (new URLSearchParams(location.search).get('wallet') === 'unopen') return { ...w, status: 2 }
        return w
      })
    }
  } finally {
    state.loading = false
  }
}
onMounted(load)

const onBack = () => router.back()

// 不跳转第三方支付：点击仅提示功能未接入
const onCardClick = () => {
  showToast({ message: '第三方支付暂未接入', icon: 'none' })
}
</script>

<template>
  <!-- M 导航：loading / title「我的钱包」/ 白底 / 深色标题 -->
  <div class="xh-navbar">
    <div class="xh-navbar-inner" style="background-color:rgba(255,255,255,1)">
      <div class="left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
      <div class="center" style="color:rgba(30,38,48,1)"><span class="title">我的钱包</span></div>
      <div class="right"></div>
    </div>
    <div class="placeholder"></div>
  </div>

  <div v-if="!state.loading" class="wallet-page">
    <div class="wallet-list">
      <div v-for="w in state.walletList" :key="w.pay_way" class="wallet-card" @click="onCardClick(w)">
        <img class="wallet-card__image" src="/img/wallet/wallet-card.png" alt="">
        <div class="wallet-card__action">{{ w.status === 3 ? '进入钱包' : '开通' }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== M 导航（同 Sign.vue xh-navbar 1:1，data-v-f21d9748） ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.75rem;align-items:center;justify-content:space-between}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* ===== wallet-page（源码 data-v-7fba237c 1:1） ===== */
.wallet-page{min-height:calc(100vh - 2.75rem)}
.wallet-page .wallet-list{display:flex;flex-direction:column;gap:.75rem;padding:.625rem 1rem 0}
.wallet-card{position:relative;width:21.4375rem;height:12.8125rem}
.wallet-card__image{display:block;width:21.4375rem;height:12.8125rem}
.wallet-card__action{position:absolute;top:8.625rem;left:1.625rem;display:flex;align-items:center;justify-content:center;width:5rem;height:1.75rem;border-radius:.875rem;background:#184aef;font-family:semibold,sans-serif;font-size:.8125rem;font-weight:600;line-height:1rem;color:#fff}
</style>
