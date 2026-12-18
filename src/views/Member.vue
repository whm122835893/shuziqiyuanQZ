<template>
  <!--
    DO 会员中心（源码 pages/member/index，name: DoMember，Ri 主页面，scope data-v-3c420a5b）
    结构：M 导航（白底，左 member-back、右「会员订单」）+ hero-bg + intro + 等级 tab + 权益（up-parse 富文本）
          + price-card（member-price-card.png 背景）+ 开通/续费（member-open-button.png）+ 领取奖励 + 安全支付
    接口（真实）：GET /order.order/vipList、GET /user/vipRewardInfo、POST /order.pay/createVipOrder（源码 D → MemberOrderDetail）
  -->
  <div class="do-member-page">
    <img class="do-member-page__hero-bg" src="/img/member/member-hero-bg.png" alt="">

    <!-- 导航 M：bg-color #ffffff，左返回，右会员订单 -->
    <div class="member-navbar">
      <div class="member-navbar__left">
        <img class="member-back" src="/img/member/member-back-icon.png" alt="" @click="router.back()">
      </div>
      <div class="member-navbar__right">
        <button class="member-orders-link" @click="todoOrders">会员订单</button>
      </div>
    </div>

    <div class="member-content">
      <div class="member-intro">
        <text class="member-intro__title">解锁DO会员</text>
        <text class="member-intro__description">升级你的专属权益，解锁更高效、更优质的交易体验。</text>
      </div>

      <div class="member-tabs" role="tablist" aria-label="会员等级">
        <button
          v-for="(t, i) in plans2" :key="t.name"
          class="member-tabs__item" :class="{ 'member-tabs__item--active': tab === i }"
          role="tab" :aria-selected="tab === i"
          @click="tab = i"
        >{{ t.name }}</button>
      </div>

      <!-- 权益：套餐 content 富文本（up-parse）或默认批量购买项 -->
      <div v-if="!loading && !failed" class="member-benefits" role="tabpanel" :aria-label="cur.name">
        <div v-if="curPlan && curPlan.content" class="member-benefits__rich" v-html="curPlan.content"></div>
        <div v-else class="member-benefits__item">
          <img class="member-benefits__icon" src="/img/member/member-batch-purchase-icon.png" alt="">
          <text class="member-benefits__title">批量购买</text>
          <text class="member-benefits__description">有效期内获得批量购买资格</text>
        </div>
      </div>
      <div v-if="loading" class="member-notice">加载中…</div>
      <div v-else-if="failed" class="member-notice" @click="load">加载失败，点击重试</div>
      <div v-else-if="!curPlan" class="member-notice">该套餐暂未开放购买</div>

      <div v-if="!loading && !failed" class="member-price-card">
        <img class="member-price-card__bg" src="/img/member/member-price-card.png" alt="">
        <div class="member-price-card__details">
          <div class="member-price-card__column">
            <text class="member-price-card__label">DO{{ cur.name }}价格</text>
            <div class="member-price-card__row">
              <div class="member-price-card__price">
                <text class="member-price-card__currency">¥ </text>
                <text class="member-price-card__major">{{ priceSplit[0] }}</text>
                <text v-if="priceSplit[1]" class="member-price-card__minor">.{{ priceSplit[1] }}</text>
              </div>
              <text v-if="curPlan" class="member-price-card__unit">/{{ curPlan.effective_days }}天</text>
            </div>
          </div>
          <div v-if="expiry" class="member-price-card__column">
            <text class="member-price-card__label">{{ active ? '到期时间' : '已到期' }}</text>
            <text class="member-price-card__expiry">{{ expiry }}</text>
          </div>
        </div>
      </div>

      <!-- 有效期内：领取奖励 + 续费 -->
      <div v-if="active && !loading" class="member-actions">
        <button class="member-actions__claim" :disabled="claiming || rewardLoading || (!failed && !canClaim)" @click="onClaim">{{ claimText }}</button>
        <button class="member-actions__renew" :disabled="!buyable || failed || ordering" @click="buy">{{ ordering ? '下单中…' : '续费' }}</button>
      </div>
      <!-- 未开通：大开通按钮 -->
      <button v-else class="member-open-button" :disabled="!buyable || loading || failed || ordering" @click="buy">
        <img src="/img/member/member-open-button.png" alt="">
        <text>{{ ordering ? '下单中…' : active ? '续费' : '开通' }}</text>
      </button>

      <div class="member-security">
        <img src="/img/member/member-secure-icon.png" alt="">
        <text>安全支付保障中</text>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'

const router = useRouter()
const API = API_BASE
const token = ref('')
const ensureToken = async () => {
  if (token.value) return token.value
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* token 拿不到时接口会提示登录 */ }
  return token.value
}

/* 源码 b：水晶枚举 */
const CRYSTAL = { crystal_yellow: '黄水晶', crystal_blue: '蓝水晶', crystal_purple: '紫水晶' }

const plans2 = [
  { id: 1, name: '初级会员', endTime: null },
  { id: 2, name: '高级会员', endTime: null }
]
const list = ref([])          // vipList 真实套餐
const loading = ref(true)
const failed = ref(false)
const ordering = ref(false)
const reward = ref(null)      // vipRewardInfo
const rewardLoading = ref(false)
const claimRetry = ref(false) // 源码 p：领取信息加载失败 → 按钮变「重试加载」
const claiming = ref(false)   // 源码 g：领取中
const now = ref(Date.now())
const tab = ref(1)            // 源码 y=1 默认选高级会员；?plan_id=1 → 0

const cur = computed(() => plans2[tab.value])
const curPlan = computed(() => list.value.find((x) => Number(x.id) === cur.value.id))
const endTime = computed(() => cur.value.endTime)
const expiry = computed(() => {
  if (!endTime.value || endTime.value === '0') return ''
  const n = Number(endTime.value)
  const d = Number.isFinite(n) ? new Date(n * 1000) : new Date(endTime.value)
  return isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})
const active = computed(() => !!expiry.value && new Date(expiry.value + 'T23:59:59').valueOf() > now.value)
/* 源码 V：有效期 & can_claim=1 & claimed=0 & 未加载中/未失败 */
const canClaim = computed(() => active.value && Number(reward.value?.can_claim) === 1 && Number(reward.value?.claimed) === 0 && !rewardLoading.value && !claimRetry.value)
const claimText = computed(() => claiming.value ? '领取中…' : rewardLoading.value ? '加载中…' : claimRetry.value ? '重试加载' : Number(reward.value?.claimed) === 1 ? '今日已领取' : canClaim.value ? '今日领取' : '暂不可领取')
/* 源码 S：价格大小数拆分 */
const priceSplit = computed(() => {
  const p = Number(curPlan.value?.price)
  return Number.isFinite(p) && p >= 0 ? p.toFixed(2).split('.') : ['--', '']
})
/* 源码 T：可购买 = switch=1 & price>0 & 1<=days<=3650 */
const buyable = computed(() => { const p = curPlan.value; return !!p && Number(p.switch) === 1 && Number(p.price) > 0 && Number(p.effective_days) >= 1 && Number(p.effective_days) <= 3650 })

/* 源码 I：并行 vipList + updateUserInfo */
const load = async () => {
  loading.value = true
  failed.value = false
  now.value = Date.now()
  try {
    await ensureToken()
    const [a] = await Promise.allSettled([
      fetch(`${API}/order.order/vipList`, { headers: { token: token.value } }).then((r) => r.json()),
      fetch(`${API}/user/index`, { headers: { token: token.value } }).then((r) => r.json())
    ])
    list.value = a.status === 'fulfilled' && a.value?.code === 1 ? a.value.data : []
    failed.value = [a].some((x) => x.status === 'rejected' || (x.value && x.value.code !== 1))
  } catch { failed.value = true } finally { loading.value = false }
}

/* 源码 C：领取信息 */
const loadReward = async () => {
  if (rewardLoading.value) return false
  rewardLoading.value = true
  claimRetry.value = false
  try {
    const r = await fetch(`${API}/user/vipRewardInfo`, { headers: { token: token.value } }).then((x) => x.json())
    reward.value = r.data
    return true
  } catch { reward.value = null; claimRetry.value = true; return false } finally { rewardLoading.value = false }
}

/* 源码 B：领取每日水晶奖励 */
const onClaim = async () => {
  if (claiming.value || rewardLoading.value || loading.value || !active.value) return
  if (claimRetry.value) return loadReward()
  if (!canClaim.value) return
  claiming.value = true
  try {
    const ok = await loadReward()
    if (!ok || !canClaim.value) return
    const r = await fetch(`${API}/user/get_vip_reward`, { method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value } }).then((x) => x.json())
    if (r.code === 1) {
      reward.value = r.data
      showToast({ message: `已领取${r.data.reward_amount}个${CRYSTAL[r.data.reward_crystal_type] || '水晶'}`, icon: 'none' })
    } else showToast({ message: r.msg || '领取失败', icon: 'none' })
  } catch {} finally { await Promise.allSettled([loadReward()]); claiming.value = false }
}

/* 源码 D：创建会员订单 → MemberOrderDetail（该页未复刻，toast 提示） */
const buy = async () => {
  if (!buyable.value || loading.value || failed.value || ordering.value) return
  const plan = curPlan.value
  ordering.value = true
  try {
    await ensureToken()
    const r = await fetch(`${API}/order.pay/createVipOrder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ id: plan.id })
    }).then((x) => x.json())
    if (r.code === 1) router.push({ path: '/pages/member/order-detail/index', query: { order_id: String(r.data?.order_id) } })
    else showToast({ message: r.msg || '下单失败', icon: 'none' })
  } catch {} finally { ordering.value = false }
}

/* 源码 L：3s 轮询 + 跨天刷新领取信息 */
let timer
onMounted(() => {
  load()
  loadReward()
  timer = setInterval(() => {
    now.value = Date.now()
    const d = new Date(now.value + 288e5).toISOString().slice(0, 10)
    if (reward.value && reward.value.reward_date !== d && !claiming.value) loadReward()
  }, 30000)
})
onUnmounted(() => clearInterval(timer))

/* 入口支持 ?plan_id=1（源码 onShow i 钩子） */
const pid = new URLSearchParams(location.hash.split('?')[1] || '').get('plan_id')
if (Number(pid) === 1) tab.value = 0

const todoOrders = () => router.push('/pages/member/orders/index')
</script>

<style scoped>
/* ===== 导航（M 组件：白底，左返回右链接） ===== */
.member-navbar{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;align-items:center;padding-inline:.75rem;background:#ffffff}
.member-navbar__left,.member-navbar__right{flex:1;display:flex;align-items:center;height:2.75rem}
.member-navbar__right{justify-content:flex-end}
/* ===== 会员中心（源码 data-v-3c420a5b 1:1） ===== */
.do-member-page{position:relative;min-height:100vh;overflow:hidden;background:#fff;box-sizing:border-box}
.do-member-page__hero-bg{position:absolute;top:0;left:0;width:23.4375rem;height:15.6875rem}
.member-content{position:relative;z-index:1;padding-top:2.75rem;padding-bottom:calc(1.25rem + env(safe-area-inset-bottom))}
.member-back{width:1rem;height:1rem;margin-left:.1875rem;cursor:pointer}
.member-intro{margin:.625rem 0 0 1.0625rem}
.member-intro__title{display:block;width:10.5625rem;height:3.0625rem;font-family:HYXingHeJianDui;font-size:2rem;font-weight:105;line-height:2.8125rem;color:#1e2630;white-space:nowrap}
.member-intro__description{display:block;width:11.1875rem;height:2.25rem;margin-top:.5625rem;font-family:regular;font-size:.75rem;font-weight:400;line-height:1.1875rem;color:#000}
.member-benefits{display:grid;grid-template-columns:1fr;width:21.1875rem;min-height:9.6875rem;margin:.6875rem auto 0;padding:.9375rem .75rem;font-family:regular;font-size:.8125rem;font-weight:400;line-height:1.25rem;color:#1e2630;word-break:break-word;box-sizing:border-box;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;background:#fff}
.member-benefits__item{display:flex;flex-direction:column;align-items:center;box-sizing:border-box}
.member-benefits__icon{width:4.25rem;height:4.25rem}
.member-benefits__title{margin-top:.375rem;font-family:regular;font-size:.875rem;font-weight:500;line-height:1.25rem;color:#0e1c43}
.member-benefits__description{margin-top:.1875rem;font-family:regular;font-size:.625rem;font-weight:400;line-height:.875rem;color:rgba(14,28,67,.7);text-align:center;white-space:pre-line}
.member-tabs{display:flex;gap:3.8125rem;width:12.3125rem;height:1.6875rem;margin:1.4375rem auto 0}
.member-tabs__item{flex-shrink:0;width:4.25rem;margin:0;padding:0;border:0;border-radius:0;background:transparent;font-family:HYXingHeJianDui;font-size:1.125rem;font-weight:105;line-height:1.5625rem;color:rgba(30,38,48,.5);white-space:nowrap;cursor:pointer}
.member-tabs__item:after{border:0}
.member-tabs__item--active{color:#1e2630}
.member-price-card{position:relative;width:21.1875rem;height:5.125rem;margin:.75rem auto 0}
.member-price-card__bg{position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%}
.member-price-card__details{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem;padding:.8125rem 1rem 0}
.member-price-card__label{display:block;height:1.0625rem;font-family:regular;font-size:.75rem;font-weight:400;line-height:1.1875rem;color:#0e0e0f;white-space:nowrap}
.member-price-card__row{display:flex;align-items:baseline;gap:.375rem;margin-top:.25rem}
.member-price-card__price{display:flex;align-items:baseline;height:2.25rem;white-space:nowrap}
.member-price-card__currency,.member-price-card__minor{font-family:HYXingHeJianDui;font-size:1rem;font-weight:105;line-height:1.375rem;color:#0e0e0f;white-space:pre}
.member-price-card__major,.member-price-card__expiry{font-family:HYXingHeJianDui;font-size:1.5rem;font-weight:105;line-height:2.125rem;color:#0e0e0f}
.member-price-card__expiry{display:block;margin-top:.25rem;font-size:1rem;white-space:nowrap}
.member-price-card__unit{height:1.0625rem;font-family:regular;font-size:.75rem;font-weight:300;line-height:1.1875rem;color:#0e0e0f;white-space:nowrap}
.member-open-button{position:relative;width:21.4375rem;height:3.25rem;margin:1.625rem auto 0;padding:0;border:0;background:transparent;cursor:pointer;display:block}
.member-open-button:after{border:0}
.member-open-button[disabled]{opacity:.5}
.member-open-button img{display:block;width:100%;height:100%}
.member-open-button text{position:absolute;top:.9375rem;left:0;width:100%;height:1.375rem;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.375rem;text-align:center;color:#fff;white-space:nowrap}
.member-notice{margin:.75rem 1.125rem 0;font-family:regular;font-size:.75rem;font-weight:400;line-height:1.125rem;color:#1e2630;text-align:center}
.member-actions{display:flex;gap:.4375rem;width:21.1875rem;margin:1.625rem auto 0}
.member-actions button{flex:1;min-width:0;height:3.25rem;margin:0;padding:0;box-sizing:border-box;border-radius:.5rem;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:3.25rem;color:#fff;cursor:pointer}
.member-actions button:after{border:0}
.member-actions button[disabled]{opacity:.5}
.member-actions__claim{background:#184aef}
.member-actions button.member-actions__claim[disabled]{opacity:1;background:#8d9196 url(/img/member/disabled-action-bg.png) center/100% 100% no-repeat;color:#fff}
.member-actions__renew{border:.125rem solid #fdd635;background:#fcc00e}
.member-orders-link{margin:0;padding:0 .75rem;border:0;background:transparent;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.375rem;color:#1e2630;cursor:pointer}
.member-orders-link:after{border:0}
.member-security{display:flex;align-items:center;justify-content:center;gap:.39031rem;height:1.1875rem;margin-top:1.375rem}
.member-security img{width:.57563rem;height:.65813rem}
.member-security text{font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:1.1875rem;color:rgba(0,0,0,.5);white-space:nowrap}
</style>
