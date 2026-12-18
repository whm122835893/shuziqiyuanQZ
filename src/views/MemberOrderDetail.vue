<template>
  <!--
    会员订单详情（源码 pages/member/order-detail/index，name: MemberOrderDetail，$i 主页面，scope data-v-edadcee0）
    结构：M 导航（白底仅左 order-detail-back）+ status-title/status-time/countdown + order-info-card（9 行信息）
          + footer（待支付：取消订单 + 立即支付）+ 取消确认弹窗
    接口（真实）：GET /order.order/vipOrderDetail?order_id=、POST /order.order/cancleVipOrder、POST /order.pay/doPay
    状态机（源码 1:1）：WAIT_PAY 倒计时 surplus_time_text；>30s 可支付；≤30s 不可支付；=0 支付已超时
    轮询：PROCESSING 或 from_pay 后 3s 轮询最多 10 次
  -->
  <div class="member-order-detail-page">
    <!-- M 导航：白底，仅左侧返回（order-detail-back） -->
    <div class="order-detail-navbar">
      <div class="left">
        <img class="order-detail-back" src="/img/order/order-detail-back.png" alt="" @click="router.back()">
      </div>
    </div>

    <div class="order-detail">
      <div v-if="badParam" class="countdown">订单参数错误</div>
      <div v-else-if="loading && !order" class="countdown">加载中…</div>
      <div v-else-if="failed" class="countdown" @click="refresh">加载失败，点击重试</div>

      <template v-else-if="order">
        <div class="status-title">{{ statusTitle }}</div>
        <div class="status-time">{{ fmt(order.createtime) }}</div>
        <div v-if="isWaitPay" class="countdown">{{ countdownText }}</div>
        <div v-else-if="order.order_status === 7" class="countdown">支付结果确认中，可下拉刷新</div>

        <div class="order-info-card">
          <div class="order-info-row">
            <text class="order-info-label">订单编号</text>
            <div class="order-info-value order-number">
              <text class="order-number-text">{{ order.order_sn }}</text>
              <img class="copy-icon" src="/img/order/order-detail-copy.png" alt="" @click.stop="copySn">
            </div>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">订单类型</text>
            <text class="order-info-value">会员订单</text>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">会员套餐</text>
            <text class="order-info-value">{{ order.goods_name }}</text>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">订单状态</text>
            <text class="order-info-value">{{ statusTitle }}</text>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">创建时间</text>
            <text class="order-info-value">{{ fmt(order.createtime) }}</text>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">有效天数</text>
            <text class="order-info-value">{{ order.effective_days }}天</text>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">订单总金额</text>
            <text class="order-info-value">￥{{ Number(order.total_price).toFixed(2) }}</text>
          </div>
          <div class="order-info-row">
            <text class="order-info-label">付款时间</text>
            <text class="order-info-value">{{ order.pay_time ? fmt(order.pay_time) : '未支付' }}</text>
          </div>
          <template v-if="order.activated_at">
            <div class="order-info-row">
              <text class="order-info-label">开通时间</text>
              <text class="order-info-value">{{ fmt(order.activated_at) }}</text>
            </div>
            <div class="order-info-row">
              <text class="order-info-label">本单到期时间</text>
              <text class="order-info-value">{{ fmt(order.vip_end_time) }}</text>
            </div>
          </template>
        </div>

        <!-- 待支付卡片内支付条（源码 purchase-pay，variant order-submit 未复刻占位说明） -->
        <div v-if="isWaitPay" class="purchase-pay"></div>
      </template>
    </div>

    <!-- footer：待支付操作区（源码 .action 1:1） -->
    <div v-if="isWaitPay && order" class="action">
      <button class="btn cancel-btn" :disabled="paying || loading || failed" @click="showCancel = true">取消订单</button>
      <button class="btn pay-btn" :disabled="!canPay" @click="pay">立即支付</button>
    </div>

    <!-- 取消确认弹窗（源码 w-modal） -->
    <div v-if="showCancel" class="modal-overlay" @click.self="showCancel = false">
      <div class="w-modal">
        <div class="w-modal__title">提示</div>
        <div class="w-modal__content">确定取消该会员订单吗？</div>
        <div class="w-modal__bottom">
          <button class="cancel-btn" @click="showCancel = false">取消</button>
          <button class="submit-btn" :disabled="paying" @click="doCancel">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { getVipOrderById } from '../mock/order'

const router = useRouter()
const route = useRoute()
const API = API_BASE
const token = ref('')
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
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

/* 源码 ce + se */
const SE = { 1: '待支付', 2: '支付成功', 3: '已取消', 4: '已删除', 5: '退款中', 6: '已退款', 7: '支付处理中' }
const WAIT_PAY = 1, SUCCESS = 2, CANCEL = 3, PROCESSING = 7

const orderId = ref(0)
const order = ref(null)
const loading = ref(false)   // 源码 s
const failed = ref(false)    // 源码 d
const badParam = ref(false)  // 源码 u
const paying = ref(false)    // 源码 m
const showCancel = ref(false) // 源码 p
const now = ref(Date.now())
const deadline = ref(0)      // 源码 b
let fromPay = false          // 源码 _
let pollCount = 0            // 源码 w
let pollTimer = null, tickTimer = null, alive = true

/* 源码 k：剩余秒数 */
const remain = computed(() => Math.max(0, Math.floor((deadline.value - now.value) / 1000)))
const isWaitPay = computed(() => order.value?.order_status === WAIT_PAY)
/* 源码 E：可支付 = 待支付 & 剩余>30s & 未加载/失败/支付中 */
const canPay = computed(() => isWaitPay.value && remain.value > 30 && !loading.value && !failed.value && !paying.value)
/* 源码 V：状态标题 */
const statusTitle = computed(() => order.value ? (isWaitPay.value && remain.value === 0 ? '支付已超时' : SE[order.value.order_status] ?? '未知状态') : '')
/* 源码 x：分秒文案 */
const countdownText = computed(() => remain.value > 30 ? `剩余支付时间：${Math.floor(remain.value / 60)}分${remain.value % 60}秒` : remain.value > 0 ? '剩余时间不足30秒，无法继续支付' : '订单已超时，等待更新取消状态')

const fmt = (t) => t ? (() => { const d = new Date(Number(t) * 1000); const p2 = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}` })() : '--'

/* 源码 S：条件轮询（PROCESSING 或 from_pay 后的 WAIT_PAY/CANCEL，最多 10 次） */
const schedulePoll = () => {
  clearTimeout(pollTimer)
  if (!alive || failed.value || pollCount >= 10 || !order.value) return
  const st = order.value.order_status
  if (st === PROCESSING || (fromPay && [WAIT_PAY, CANCEL].includes(st))) {
    pollTimer = setTimeout(() => { pollCount += 1; load() }, 3000)
  }
}

/* 源码 T：拉详情 */
const load = async () => {
  if (loading.value || !orderId.value) return false
  loading.value = true
  failed.value = false
  clearTimeout(pollTimer)
  const t0 = Date.now()
  try {
    let data
    if (useMock.value) {
      data = getVipOrderById(orderId.value)
    } else {
      await ensureToken()
      const r = await fetch(`${API}/order.order/vipOrderDetail?order_id=${orderId.value}`, { headers: { token: token.value } }).then((x) => x.json())
      if (r.code !== 1) throw new Error(r.msg)
      data = r.data
    }
    order.value = data
    now.value = Date.now()
    deadline.value = t0 + 1000 * Math.max(0, data.surplus_time_text)
    if (data.order_status === SUCCESS) fromPay = false
    return true
  } catch { failed.value = true; return false } finally {
    loading.value = false
    schedulePoll()
  }
}

const refresh = async () => { pollCount = 0; await load() }

/* 源码 B：复制订单号 */
const copySn = async () => {
  if (!order.value) return
  try {
    await navigator.clipboard.writeText(order.value.order_sn)
    showToast({ message: '已复制', icon: 'none' })
  } catch {
    const ta = document.createElement('textarea')
    ta.value = order.value.order_sn
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    showToast({ message: ok ? '已复制' : '复制失败', icon: 'none' })
  }
}

/* 源码 F：发起支付 → doPay(pay_type:4, pay_scene:"H5") → dl 跳收银台（WalletWebview 未复刻） */
const pay = async () => {
  if (!canPay.value) return
  paying.value = true
  try {
    const ok = await load()
    if (!ok || !isWaitPay.value || remain.value <= 30 || !order.value) return
    showToast({ message: '发起支付中', icon: 'loading', duration: 0, forbidClick: true })
    const r = await fetch(`${API}/order.pay/doPay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ order_number: order.value.order_sn, pay_type: 4, pay_scene: 'H5' })
    }).then((x) => x.json())
    if (r.code === 1) {
      fromPay = true; pollCount = 0
      const url = r.data?.redirect_url || r.data?.info?.redirect_url || r.data?.pay?.pay_url
      if (url) showToast({ message: `收银台地址已返回（WalletWebview 未复刻）：${String(url).slice(0, 40)}…`, icon: 'none', duration: 4000 })
      else showToast({ message: '缺少钱包地址', icon: 'none' })
      schedulePoll()
    } else showToast({ message: r.msg || '支付失败', icon: 'none' })
  } catch {} finally { showToast({ message: '', icon: 'loading', duration: 1 }); paying.value = false }
}

/* 源码 O：取消订单 */
const doCancel = async () => {
  if (!isWaitPay.value || paying.value || loading.value) return
  paying.value = true
  try {
    await ensureToken()
    const r = await fetch(`${API}/order.order/cancleVipOrder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ order_id: orderId.value })
    }).then((x) => x.json())
    if (r.code === 1) {
      showCancel.value = false
      showToast({ message: '取消成功', icon: 'none' })
      await load()
    } else showToast({ message: r.msg || '取消失败', icon: 'none' })
  } catch {} finally { paying.value = false }
}

onMounted(async () => {
  const q = new URLSearchParams(location.hash.split('?')[1] || '')
  const id = Number(q.get('order_id') ?? q.get('id'))
  if (!Number.isSafeInteger(id) || id <= 0) badParam.value = true
  else { orderId.value = id; fromPay = q.get('from_pay') === '1' }
  alive = true
  now.value = Date.now()
  pollCount = 0
  load()
  /* 源码 1s tick：倒计时归零自动刷新 */
  tickTimer = setInterval(() => {
    now.value = Date.now()
    if (isWaitPay.value && remain.value === 0) load()
  }, 1000)
})
onUnmounted(() => { alive = false; clearInterval(tickTimer); clearTimeout(pollTimer) })
</script>

<style scoped>
/* ===== 导航（源码 .order-detail-navbar：padding-inline .75rem） ===== */
.order-detail-navbar{position:sticky;z-index:999;top:0;height:2.75rem;box-sizing:border-box;width:100%;display:flex;align-items:center;padding-inline:.75rem;background:#ffffff}
.order-detail-navbar .left{flex:1;display:flex;align-items:center;height:2.75rem}
.order-detail-back{width:1rem;height:1rem;margin-left:.375rem;cursor:pointer}
/* ===== 详情（源码 data-v-edadcee0 1:1） ===== */
.member-order-detail-page{min-height:100vh;background:#fff;display:flex;flex-direction:column}
.order-detail{padding:.25rem 1.125rem 2rem;box-sizing:border-box;flex:1}
.status-title{font-family:HYXingHeJianDui,sans-serif;font-weight:400;font-size:1.5rem;line-height:2.125rem;color:#0e0e0f}
.status-time{margin-top:.25rem;font-family:HYXingHeJianDui,sans-serif;font-weight:400;font-size:.875rem;line-height:1.3125rem;color:#0e0e0f}
.countdown{margin-top:.25rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:#184aef}
.order-info-card{height:auto;margin-top:.5rem;padding:.75rem;box-sizing:border-box;display:flex;flex-direction:column;gap:1.0625rem;background:#f4f6f6;border-radius:.5rem;overflow:hidden}
.order-info-row{min-height:1.0625rem;display:flex;align-items:center;justify-content:space-between}
.order-info-label{flex-shrink:0;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(14,14,15,.5)}
.order-info-value{min-width:0;max-width:14.6875rem;flex:1;font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;line-height:1.0625rem;color:#0e0e0f;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.order-number{display:flex;align-items:center;justify-content:flex-end;max-width:15.625rem}
.order-number-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.copy-icon{width:.625rem;height:.625rem;margin-left:.25rem;flex-shrink:0;cursor:pointer}
.purchase-pay{height:3.25rem;margin-top:.625rem;overflow:hidden;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
/* ===== footer 操作区（源码 .action 1:1） ===== */
.action{display:flex;gap:.5rem;box-sizing:border-box;padding:.5625rem 1rem;padding-bottom:calc(env(safe-area-inset-bottom) + .5625rem);background:#fff;border-top:.0625rem solid rgba(24,74,239,.12)}
.action .btn{flex:1;width:auto;height:2.875rem;margin:0;padding:0;border-radius:.5rem;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;line-height:2.875rem;cursor:pointer}
.action .btn:after{border:0}
.action .btn[disabled]{opacity:.5}
.action .cancel-btn{display:flex;align-items:center;justify-content:center;background:#fff;border:.0625rem solid rgb(24,74,239);color:#184aef;font-family:regular,sans-serif;font-weight:400;line-height:1.375rem}
.action .pay-btn{border:0;background:#184aef url(/img/sign/primary-action-bg.png) center/100% 100% no-repeat;color:#fff}
/* ===== 取消确认弹窗（源码 w-modal 1:1） ===== */
.modal-overlay{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center}
.w-modal{width:19.375rem;box-sizing:border-box;padding:1.25rem;border-radius:.75rem;background:#fff}
.w-modal__title{font-family:HYXingHeJianDui,sans-serif;font-size:1.0625rem;line-height:1.5rem;color:#1e2630;text-align:center}
.w-modal__content{margin-top:.75rem;font-family:regular,sans-serif;font-size:.8125rem;line-height:1.25rem;color:#1e2630;white-space:pre-wrap;text-align:center}
.w-modal__bottom{display:flex;gap:.5rem;margin-top:1.25rem}
.w-modal__bottom button{flex:1;height:2.875rem;border-radius:.5rem;font-family:semibold,sans-serif;font-size:.9375rem;cursor:pointer}
.w-modal__bottom .cancel-btn{background:#fff;border:.0625rem solid #184aef;color:#184aef}
.w-modal__bottom .submit-btn{background:#184aef;border:0;color:#fff}
.w-modal__bottom button[disabled]{opacity:.5}
</style>
