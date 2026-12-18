<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { reactive, computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast, showConfirmDialog } from 'vant'
import { getOrderById } from '../mock/order'

/*
  源码页面：pages/order/detail/index（组件 Dr，scope data-v-1e022272，name index）
  入口：订单列表 > 订单详情（order_type=1/3/6/7/11/12 等；order_type=21 会员订单跳 MemberOrderDetail）
  接口：
    - GET /order/order/orderDetail/ids/{id}（order_type≠MARKET）；MARKET 走 /order/order/MarketOrderDetail/ids/{id}
    - 取消 POST /order/order/changeOrderStatus（{id,order_type,order_sn,status:3}）
  源码逻辑：
    - 状态文案 WAIT_PAY 待支付/SUCCESS 已完成/CANCEL 订单已取消/REFUNDED 已退款/TRANSFERRING 转入中/WAIT_REFUND 待退款
    - order_type 文案映射；倒计时（WAIT_PAY 时，surplus_time_text / auto_cancel_time）
    - 订单编号复制；明细列表（collection_code []）；价格整数/小数拆分；状态角标 Jo 映射
    - 底部 WAIT_PAY 显示「取消订单」「立即支付」
  实测：本账号 id=9551（type1 优先批次 9.90 已完成）、10166（type3 空投 0 已完成）
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
const CDN = IMG_BASE
const token = ref('')
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')

const state = reactive({
  loading: true,
  order: null,
  query: { order_type: 1, id: 0 },
  showCancel: false,
  seconds: 0
})
let timer = null

const ORDER_TYPE = { 1: '平台订单', 2: '市场订单', 3: '空投订单', 6: '开盒订单', 7: '兑换订单', 11: '求购订单', 12: '委托购买订单', 10: '批量订单', 19: '转赠订单' }
const STATUS_TEXT = { 1: '待支付', 2: '已完成', 3: '订单已取消', 6: '已退款', 7: '转入中', 5: '待退款' }
const STATUS_BADGE = {
  1: { text: '待支付', background: 'rgba(24,74,239,1)' },
  2: { text: '藏品转入成功', background: 'rgba(24,74,239,1)' },
  3: { text: '已取消', background: 'rgba(143,143,143,1)' },
  5: { text: '待退款', background: 'rgba(143,143,143,1)' },
  6: { text: '已退款', background: 'rgba(143,143,143,1)' },
  7: { text: '藏品转入中', background: 'rgba(24,74,239,1)' },
  4: { text: '已删除', background: 'rgba(143,143,143,1)' },
  8: { text: '退款失败', background: 'rgba(143,143,143,1)' }
}

const statusText = computed(() => state.order ? (STATUS_TEXT[state.order.order_status] || '--') : '')
const typeText = computed(() => state.order ? (ORDER_TYPE[state.order.order_type] || '--') : '--')
const createTime = computed(() => {
  if (!state.order?.createtime) return ''
  const d = new Date(state.order.createtime * 1000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
})
const codes = computed(() => state.order?.collection_code?.length ? state.order.collection_code.map(String) : [''])
const priceParts = computed(() => {
  const [i = '0', d = ''] = String(state.order?.total_price ?? 0).split('.')
  return { integer: i, decimal: d }
})
const countdown = computed(() => {
  const s = state.seconds
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  const p = (n) => String(n).padStart(2, '0')
  return `${p(h)}:${p(m)}:${p(sec)}`
})
const splitCode = (code) => {
  const m = String(code).match(/^#?(\d+)(.*)$/)
  return m ? { main: m[1], suffix: m[2] } : { main: code, suffix: '' }
}
const imgUrl = (p, w) => {
  if (!p) return ''
  // 本地 /img/ 直接返回，不再拼原站 CDN（零原站请求）
  if (p.startsWith('/img/') || p.startsWith('data:')) return p
  if (!p.startsWith('/')) return p
  const t = `${CDN}${p}`
  return w ? `${t}?x-oss-process=image/resize,m_lfit,w_${w}` : t
}

const ensureToken = async () => {
  if (token.value) return
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch { /* 登录失败由接口提示 */ }
}

const load = async () => {
  const id = Number(route.query.id || route.query.id_ || 0)
  const type = Number(route.query.order_type ?? route.query.orderType ?? 1)
  if (type === 21) { router.replace({ path: '/pages/member/order-detail/index', query: { order_id: route.query.order_id || id, from_pay: '1' } }); return }
  if (!id) { showToast({ message: '参数错误', icon: 'none' }); return }
  state.query = { order_type: type, id }
  state.loading = true
  if (timer) { clearInterval(timer); timer = null }
  try {
    if (useMock.value) {
      state.order = getOrderById(id)
    } else {
      await ensureToken()
      const url = type === 2 ? `${API}/order/order/MarketOrderDetail/ids/${id}` : `${API}/order/order/orderDetail/ids/${id}`
      const r = await fetch(url, { headers: { token: token.value } }).then((x) => x.json())
      if (r.code !== 1) throw new Error(r.msg)
      state.order = r.data
    }
    // 倒计时：源码 WAIT_PAY 时按 surplus_time_text 或 auto_cancel_time
    if (state.order.order_status === 1) {
      const e = Number(state.order.surplus_time_text ?? 0)
      const l = Math.max(Math.floor((state.order.auto_cancel_time || 0) - Date.now() / 1000), 0)
      state.seconds = e > 0 ? e : l
      if (state.seconds > 0) {
        timer = setInterval(() => {
          if (state.seconds <= 1) { state.seconds = 0; clearInterval(timer); timer = null }
          else state.seconds -= 1
        }, 1000)
      }
    }
  } catch {
    showToast({ message: '加载失败', icon: 'none' })
  } finally {
    state.loading = false
  }
}
onMounted(load)
onUnmounted(() => { if (timer) clearInterval(timer) })
watch(() => [route.query.id, route.query.order_type], () => load())

const onCopy = async () => {
  if (!state.order?.order_sn) return
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(state.order.order_sn)
    else {
      const ta = document.createElement('textarea'); ta.value = state.order.order_sn
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta)
    }
    showToast({ message: '已复制', icon: 'none' })
  } catch { showToast({ message: '复制失败', icon: 'none' }) }
}

const doCancel = async () => {
  try {
    await showConfirmDialog({ title: '提示', message: '确定要取消订单吗？' })
  } catch { return }
  showLoadingToast({ message: '取消中', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/order/order/changeOrderStatus`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ id: state.order.id, order_type: state.order.order_type, order_sn: state.order.order_sn, status: 3 })
    }).then((x) => x.json())
    closeToast()
    showToast({ message: r.msg || '取消成功', icon: 'none' })
    await load()
  } catch {
    closeToast(); showToast({ message: '取消失败', icon: 'none' })
  }
}

const onPay = () => {
  // 源码调用收银台 SDK（Sl.pay），H5 无第三方支付 SDK，按用户此前约定不接第三方支付
  showToast({ message: '第三方支付暂未接入', icon: 'none' })
}
const onBack = () => router.back()
</script>

<template>
  <div class="order-detail-page">
    <div class="xh-navbar order-detail-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="order-detail-back" src="/img/order/order-detail-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title"></span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div v-if="!state.loading && state.order" class="order-detail">
      <div class="status-title">{{ statusText }}</div>
      <div class="status-time">{{ createTime }}</div>
      <div v-if="state.order.order_status === 1" class="countdown"> 剩余支付时间：{{ countdown }}</div>

      <div class="order-info-card">
        <div class="order-info-row">
          <div class="order-info-label">订单编号</div>
          <div class="order-info-value order-number">
            <text class="order-number-text">{{ state.order.order_sn }}</text>
            <img class="copy-icon" src="/img/order/order-detail-copy.png" alt="复制" @click.stop="onCopy">
          </div>
        </div>
        <div class="order-info-row"><div class="order-info-label">订单类型</div><div class="order-info-value">{{ typeText }}</div></div>
        <div class="order-info-row"><div class="order-info-label">订单状态</div><div class="order-info-value">{{ statusText }}</div></div>
        <div class="order-info-row"><div class="order-info-label">创建时间</div><div class="order-info-value">{{ createTime }}</div></div>
        <div class="order-info-row"><div class="order-info-label">订单单价</div><div class="order-info-value">￥{{ state.order.price }}</div></div>
        <div class="order-info-row"><div class="order-info-label">订单数量</div><div class="order-info-value">{{ state.order.num }}</div></div>
        <div class="order-info-row"><div class="order-info-label">订单总金额</div><div class="order-info-value">￥{{ state.order.total_price }}</div></div>
      </div>

      <div class="detail-title">订单明细</div>
      <div class="detail-list">
        <div v-for="(code, idx) in codes" :key="`${code}-${idx}`" class="detail-card">
          <div class="detail-cover-frame"><img class="detail-cover" :src="imgUrl(state.order.goods_cover_image, 160)" alt=""></div>
          <div class="detail-info">
            <div class="detail-name">{{ state.order.goods_name }}</div>
            <div class="detail-bottom">
              <div v-if="code" class="detail-code">
                <text class="detail-code-minor">#</text>
                <text class="detail-code-major">{{ splitCode(code).main }}</text>
                <text class="detail-code-minor">{{ splitCode(code).suffix }}</text>
              </div>
              <div class="detail-price">
                <text class="detail-price-minor">¥ </text>
                <text class="detail-price-major">{{ priceParts.integer }}</text>
                <text v-if="priceParts.decimal" class="detail-price-minor">.{{ priceParts.decimal }}</text>
              </div>
            </div>
          </div>
          <div class="collection-status" :style="{ background: (STATUS_BADGE[state.order.order_status] || {}).background }">
            {{ (STATUS_BADGE[state.order.order_status] || {}).text }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="state.order && state.order.order_status === 1 && !state.loading" class="action">
      <div class="btn cancel-btn" @click="doCancel">取消订单</div>
      <div class="btn pay-btn" @click="onPay">立即支付</div>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.75rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .center{flex:1}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.order-detail-back{width:1rem;height:1rem;margin-left:.375rem}
.order-detail-page{min-height:100vh;background:#fff;padding-top:2.75rem}

/* 源码 scope data-v-1e022272，1:1（rpx÷32→rem） */
.order-detail{padding:.25rem 1.125rem 2rem;box-sizing:border-box}
.status-title{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.5rem;line-height:2.125rem;color:#0e0e0f}
.status-time{margin-top:.25rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.875rem;line-height:1.3125rem;color:#0e0e0f}
.countdown{margin-top:.25rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:#184aef}
.order-info-card{height:15.3125rem;margin-top:.5rem;padding:.75rem;box-sizing:border-box;display:flex;flex-direction:column;gap:1.0625rem;background:#f4f6f6;border-radius:.5rem;overflow:hidden}
.order-info-row{height:1.0625rem;display:flex;align-items:center;justify-content:space-between}
.order-info-label{flex-shrink:0;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(14,14,15,.5)}
.order-info-value{min-width:0;max-width:14.6875rem;font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;line-height:1.0625rem;color:#0e0e0f;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.order-number{display:flex;align-items:center;justify-content:flex-end;max-width:15.625rem}
.order-number-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.copy-icon{width:.625rem;height:.625rem;margin-left:.25rem;flex-shrink:0}
.detail-title{margin-top:1rem;font-family:semibold,sans-serif;font-weight:600;font-size:1.25rem;line-height:1.75rem;color:#27292d}
.detail-list{margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem}
.detail-card{position:relative;height:5rem;padding:.75rem;box-sizing:border-box;display:flex;align-items:center;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden}
.detail-cover-frame{width:3.5rem;height:3.5rem;box-sizing:border-box;border:.0625rem solid rgb(235,235,235);border-radius:.25rem;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.detail-cover{width:2.875rem;height:2.875rem;border-radius:.125rem}
.detail-info{height:3.5rem;padding:.375rem 0 0 .5rem;box-sizing:border-box;display:flex;flex:1;min-width:0;flex-direction:column;justify-content:space-between}
.detail-name{max-width:7rem;font-family:regular,sans-serif;font-weight:500;font-size:.875rem;line-height:1.1875rem;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.detail-bottom{display:flex;align-items:flex-end;justify-content:space-between}
.detail-code,.detail-price{display:flex;align-items:baseline;white-space:nowrap;font-family:ttf-HYX,sans-serif;font-weight:400;color:#0e0e0f}
.detail-code-major{font-size:.875rem;line-height:1.3125rem}
.detail-code-minor{font-size:.75rem;line-height:1.0625rem}
.detail-price{justify-content:flex-end;color:#27292d}
.detail-price-major{font-size:1rem;line-height:1.375rem}
.detail-price-minor{font-size:.75rem;line-height:1.125rem}
.collection-status{position:absolute;top:0;right:0;min-width:3.5rem;height:1.125rem;padding:.0625rem .375rem;box-sizing:border-box;border-radius:0 .4375rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;text-align:center;color:#fff;white-space:nowrap}
.action{display:flex;gap:.5rem;box-sizing:border-box;padding:.5625rem 1rem;padding-bottom:calc(env(safe-area-inset-bottom) + .5625rem);background:#fff;border-top:.0625rem solid rgba(24,74,239,.12)}
.action .btn{flex:1;width:auto;height:2.75rem;margin:0;padding:0;border-radius:.5rem;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;line-height:2.75rem;text-align:center}
.action .cancel-btn{background:#fff;border:.0625rem solid rgb(24,74,239);color:#184aef;line-height:2.625rem}
.action .pay-btn{background-image:url(/img/buttons/primary-action-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;color:#fff}
</style>
