<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { reactive, computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast, showConfirmDialog } from 'vant'
import { getEntrustBuyDetail } from '../mock/order'

/*
  源码页面：pages/order/entrustDetail/buy/index（组件 Or，scope data-v-09ecd380，name index）
  接口：POST /market/trade/entrustOrderInfo {order_id}；取消 POST /market/trade/cancelEntrustOrder {order_id}
  状态(枚举 Ke)：WAIT_PAY=1 待支付/ENTRUSTING=2 委托购买中/SUCCESS=3 委托成功/CANCAL=4 已取消/WAIT_REFUND=5 退款中/REFUND_SUCCESS=6 已退款/WAIT_CREATE_ORDER=7 待生成订单/REFUND_FAIL=8 退款失败/CREATE_ORDERING=9 创建订单中
  默认走 mock（src/mock/order.js getEntrustBuyDetail，按 id 取），?real=1 才走真实接口。
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
const CDN = IMG_BASE
const token = ref('')
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')

const state = reactive({ loading: true, order: null, showCancel: false, seconds: 0 })
let timer = null
const PAY_WAY = { huifu: '汇付支付', yibao: '易宝支付', rmb: '数字人名币' }
// 源码枚举 Ke
const STATUS = { 1: '待支付', 2: '委托购买中', 3: '委托成功', 4: '已取消', 5: '退款中', 6: '已退款', 7: '待生成订单', 8: '退款失败', 9: '订单创建中' }

// 求购状态枚举（源码 We）：WAIT_PAY=1 BEGING=2 CANCEL=3 SUCCESS=4 WAIT_REFUND=5 REFUNDED=6
const PREVIEW = {
  order_id: 30866, order_sn: 'WT20261210888830866', total_price: '128.00',
  number: 2, sale_number: 2, pay_way: 'huifu', createtime: 1796988000,
  surplus_time_text: 0, auto_cancel_time: 0,
  goods_image: '/uploads/20261206/a752d03355ef38e7f08adf41fead7d8d.jpg',
  goods_name: '神猴降世（优先批次）', series_name: '数字起源系列', status: 2
}

const statusText = computed(() => state.order ? (STATUS[state.order.order_status] || '--') : '')
const statusColor = computed(() => {
  if (!state.order) return 'rgba(143,143,143,1)'
  // 源码 b：CANCAL(4)/WAIT_REFUND(5)/REFUND_SUCCESS(6)/REFUND_FAIL(8) 灰色，其余蓝色
  return [4, 5, 6, 8].includes(state.order.order_status) ? 'rgba(143,143,143,1)' : 'rgba(24,74,239,1)'
})
const createTime = computed(() => {
  const t = state.order?.createtime || state.order?.pay_time
  if (!t) return ''
  const d = new Date(t * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
})
const extraRow = computed(() => {
  const o = state.order
  if (!o || o.order_status === 1) return null
  if ([3, 5].includes(o.order_status) && o.pay_time) return { label: '付款时间', value: stampStr(o.pay_time) }
  if (o.order_status === 4 && o.updatetime) return { label: '取消时间', value: stampStr(o.auto_cancel_time) }
  return null
})
const priceParts = computed(() => {
  const [i = '0', d = ''] = String(state.order?.total_price ?? 0).split('.')
  return { integer: i, decimal: d }
})
const countdown = computed(() => {
  const s = state.seconds, p = (n) => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`
})
const stampStr = (t) => {
  if (!t) return ''
  const d = new Date(t * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
const imgUrl = (p, w) => {
  if (!p) return ''
  // 本地 /img/ 或 http(s) 原样直出，不拼原站 CDN、不加 OSS 处理参数
  if (p.startsWith('http') || p.startsWith('/img/')) return p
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
  } catch {}
}
const stopTimer = () => { if (timer) { clearInterval(timer); timer = null } }
const startCountdown = () => {
  stopTimer()
  const o = state.order
  if (!o || o.order_status !== 1) { state.seconds = 0; return }
  const e = Number(o.surplus_time_text ?? 0)
  const l = Math.max(Math.floor((o.auto_cancel_time || 0) - Date.now() / 1000), 0)
  state.seconds = e > 0 ? e : l
  if (state.seconds > 0) {
    timer = setInterval(() => {
      if (state.seconds <= 1) { state.seconds = 0; stopTimer(); load() }
      else state.seconds -= 1
    }, 1000)
  }
}
const load = async () => {
  const isPreview = route.query.preview === '1'
  const id = Number(route.query.id || 1)
  if (isPreview) {
    state.order = { ...PREVIEW, order_status: Number(route.query.status || PREVIEW.status) }
    state.seconds = 0
    return
  }
  state.loading = true
  if (useMock.value) {
    // 默认 mock：按 id 精确取数（无 id 用默认 1）
    state.order = getEntrustBuyDetail(id)
    startCountdown()
    state.loading = false
    return
  }
  await ensureToken()
  try {
    const r = await fetch(`${API}/market/trade/entrustOrderInfo`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ order_id: id })
    }).then((x) => x.json())
    if (r.code === 1 && r.data) { state.order = r.data; startCountdown() }
    else showToast({ message: r.msg || '加载失败', icon: 'none' })
  } catch { showToast({ message: '加载失败', icon: 'none' }) }
  finally { state.loading = false }
}
onMounted(load)
onUnmounted(stopTimer)
watch(() => [route.query.id, route.query.preview], () => load())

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
  try { await showConfirmDialog({ title: '提示', message: '确定要取消订单吗？' }) } catch { return }
  // preview / mock 模式：本地改状态，不依赖后端
  if (route.query.preview === '1' || useMock.value) { state.order.order_status = 4; showToast({ message: '取消成功', icon: 'none' }); return }
  showLoadingToast({ message: '取消中，请稍后', duration: 0 })
  try {
    const r = await fetch(`${API}/market/trade/cancelEntrustOrder`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ order_id: state.order.id || state.order.order_id })
    }).then((x) => x.json())
    closeToast()
    if (r.code === 1) { state.order.order_status = 3; showToast({ message: '取消成功', icon: 'none' }) }
    else showToast({ message: r.msg || '取消失败', icon: 'none' })
  } catch { closeToast(); showToast({ message: '取消失败', icon: 'none' }) }
}
// 源码 w：ENTRUSTING(2)/WAIT_PAY(1)/CREATE_ORDERING(9)/WAIT_CREATE_ORDER(7) 显示取消
const showCancelBtn = computed(() => [1, 2, 7, 9].includes(state.order?.order_status))
// 源码 k：w 或 WAIT_PAY 时显示底部操作栏
const showAction = computed(() => showCancelBtn.value || state.order?.order_status === 1)
const onPay = () => showToast({ message: '第三方支付暂未接入', icon: 'none' })
const onBack = () => router.back()
</script>

<template>
  <div class="beg-detail-page">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="order-detail-back" src="/img/order/order-detail-back.png" alt="返回" @click="onBack"></div>
        <div class="center"></div><div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div v-if="state.order" class="order-detail">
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
        <div class="order-info-row"><div class="order-info-label">订单金额</div><div class="order-info-value">¥{{ state.order.total_price }}</div></div>
        <div class="order-info-row"><div class="order-info-label">交易数量</div><div class="order-info-value">{{ state.order.number }}</div></div>
        <div class="order-info-row"><div class="order-info-label">成交数量</div><div class="order-info-value">{{ state.order.sale_number }}</div></div>
        <div v-if="PAY_WAY[state.order.pay_way]" class="order-info-row"><div class="order-info-label">支付方式</div><div class="order-info-value">{{ PAY_WAY[state.order.pay_way] }}</div></div>
        <div class="order-info-row"><div class="order-info-label">创建时间</div><div class="order-info-value">{{ createTime }}</div></div>
        <div v-if="extraRow" class="order-info-row"><div class="order-info-label">{{ extraRow.label }}</div><div class="order-info-value">{{ extraRow.value }}</div></div>
      </div>

      <div class="detail-title">订单明细</div>
      <div class="detail-card">
        <div class="detail-cover-frame"><img class="detail-cover" :src="imgUrl(state.order.goods_image, 160)" alt=""></div>
        <div class="detail-info">
          <div class="detail-name">{{ state.order.goods_name }}</div>
          <div class="detail-series">{{ state.order.series_name }}</div>
          <div class="detail-bottom">
            <div class="detail-count">×{{ state.order.number }}</div>
            <div class="detail-price">
              <text class="detail-price-minor">¥ </text>
              <text class="detail-price-major">{{ priceParts.integer }}</text>
              <text v-if="priceParts.decimal" class="detail-price-minor">.{{ priceParts.decimal }}</text>
            </div>
          </div>
        </div>
        <div class="collection-status" :style="{ background: statusColor }">{{ statusText }}</div>
      </div>
    </div>

    <div v-if="state.order && showAction" class="action">
      <div v-if="showCancelBtn" class="btn cancel-btn" @click="doCancel">取消订单</div>
      <div v-if="state.order.order_status === 1" class="btn pay-btn" @click="onPay">立即支付</div>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:1.125rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .center{flex:1}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.order-detail-back{width:1rem;height:1rem;margin-left:.375rem}
.beg-detail-page{min-height:100vh;background:#fff;padding-top:2.75rem}
/* 源码 scope data-v-fd77a00e，1:1（rpx÷32→rem） */
.order-detail{padding:.25rem 1.125rem 2rem;box-sizing:border-box}
.status-title{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.5rem;line-height:2.125rem;color:#0e0e0f}
.status-time{margin-top:.25rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.875rem;line-height:1.3125rem;color:#0e0e0f}
.countdown{margin-top:.25rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:#184aef}
.order-info-card{margin-top:.5rem;padding:.75rem;box-sizing:border-box;display:flex;flex-direction:column;gap:1.0625rem;background:#f4f6f6;border-radius:.5rem;overflow:hidden}
.order-info-row{height:1.0625rem;display:flex;align-items:center;justify-content:space-between}
.order-info-label{flex-shrink:0;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(14,14,15,.5)}
.order-info-value{min-width:0;max-width:14.6875rem;font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;line-height:1.0625rem;color:#0e0e0f;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.order-number{display:flex;align-items:center;justify-content:flex-end;max-width:15.625rem}
.order-number-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.copy-icon{width:.625rem;height:.625rem;margin-left:.25rem;flex-shrink:0}
.detail-title{margin-top:1rem;font-family:semibold,sans-serif;font-weight:600;font-size:1.25rem;line-height:1.75rem;color:#27292d}
.detail-card{position:relative;height:5.75rem;margin-top:.5rem;padding:.75rem;box-sizing:border-box;display:flex;align-items:center;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden}
.detail-cover-frame{width:3.5rem;height:3.5rem;box-sizing:border-box;border:.0625rem solid rgb(235,235,235);border-radius:.25rem;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.detail-cover{width:2.875rem;height:2.875rem;border-radius:.125rem}
.detail-info{height:4.25rem;padding:.125rem 0 0 .5rem;box-sizing:border-box;display:flex;flex:1;min-width:0;flex-direction:column;justify-content:space-between}
.detail-name{max-width:7rem;font-family:regular,sans-serif;font-weight:500;font-size:.875rem;line-height:1.1875rem;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.detail-series{font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:rgba(14,14,15,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.detail-bottom{display:flex;align-items:flex-end;justify-content:space-between}
.detail-count{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.75rem;line-height:1.125rem;color:#0e0e0f}
.detail-price{display:flex;align-items:baseline;justify-content:space-between;white-space:nowrap;font-family:ttf-HYX,sans-serif;font-weight:400;color:#27292d}
.detail-price-major{font-size:1rem;line-height:1.375rem}
.detail-price-minor{font-size:.75rem;line-height:1.125rem}
.collection-status{position:absolute;top:0;right:0;min-width:3.5rem;height:1.125rem;padding:.0625rem .375rem;box-sizing:border-box;border-radius:0 .4375rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;text-align:center;color:#fff;white-space:nowrap}
.action{display:flex;gap:.5rem;box-sizing:border-box;padding:.5625rem 1rem;padding-bottom:calc(env(safe-area-inset-bottom) + .5625rem);background:#fff;border-top:.0625rem solid rgba(24,74,239,.12)}
.action .btn{flex:1;width:auto;height:2.75rem;margin:0;padding:0;border-radius:.5rem;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;line-height:2.75rem;text-align:center}
.action .cancel-btn{background:#fff;border:.0625rem solid rgb(24,74,239);color:#184aef;line-height:2.625rem}
.action .pay-btn{background:#184aef;border:.0625rem solid rgb(24,74,239);color:#fff}
</style>
