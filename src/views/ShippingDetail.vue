<script setup>
import { API_BASE } from '../config'
import { reactive, computed, toRefs, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'

/*
  源码页面：pages/order/shippingDetail/index（组件 Ka，scope data-v-d8ed9d31，name index）
  接口：GET /card/card/shippingDetail {id}；取消 POST /card/card/cancelShipping {order_number}；确认 POST /card/card/confirmShipping {order_number}
  状态(shipping)：0全部/1待支付/2待发货/3已发货/4已完成/5已取消
  ?preview=1 用源码字段结构样例数据渲染
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
const state = reactive({ loading: false, order: null, err: '', actionErr: '' })
const { loading, order, err, actionErr } = toRefs(state)

const STATUS = { 1: '待支付', 2: '待发货', 3: '已发货', 4: '已完成', 5: '已取消' }
const PREVIEW = {
  id: 70021, status: 2, card_count: 2, order_sn: 'FH20261210888870021',
  cards: [
    { id: 1, card_name: '神猴降世', card_no: '14487', shipping_fee: '10.00' },
    { id: 2, card_name: '臻藏荣耀勋章', card_no: '08812', shipping_fee: '10.00' }
  ],
  shipping_fee: '20.00', discount_amount: '0.00', pay_amount: '20.00',
  express_company: '', express_no: ''
}

const statusText = computed(() => state.order ? (STATUS[state.order.status] || '--') : '')
const isMuted = computed(() => state.order && Number(state.order.status) === 5)
const amountLabel = computed(() => {
  const s = state.order?.status
  return Number(s) === 1 ? '应付运费' : Number(s) === 5 ? '订单金额' : '实付运费'
})
const money = (v) => (v === null || v === undefined || v === '') ? '--' : `¥${v}`
const canCancel = computed(() => state.order && Number(state.order.status) === 1 && !!state.order.order_sn?.trim())
const canPay = computed(() => canCancel.value)
const canConfirm = computed(() => state.order && Number(state.order.status) === 3 && !!state.order.order_sn?.trim())
const showFooter = computed(() => canCancel.value || canPay.value || canConfirm.value)

const load = async () => {
  state.loading = true; state.err = ''; state.actionErr = ''
  if (route.query.preview === '1') {
    state.order = { ...PREVIEW, status: Number(route.query.status || PREVIEW.status) }
    state.loading = false; return
  }
  const id = Number(route.query.id || 0)
  if (!id) { state.err = '订单参数无效，请返回订单列表'; state.loading = false; return }
  try {
    const r = await fetch(`${API}/card/card/shippingDetail?id=${id}`).then((x) => x.json())
    if (r.code === 1 && r.data) state.order = r.data
    else state.err = r.msg || '订单详情加载失败'
  } catch { state.err = '订单详情加载失败，请重试' }
  finally { state.loading = false }
}
onMounted(load)
watch(() => [route.query.id, route.query.preview], () => load())

const onCopy = async (v) => {
  if (!v) return
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(v)
    else { const ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta) }
    showToast({ message: '已复制', icon: 'none' })
  } catch {}
}
const doCancel = async () => {
  try { await showConfirmDialog({ title: '取消支付', message: '确定取消这笔待支付发货订单吗？' }) } catch { return }
  if (route.query.preview === '1') { state.order.status = 5; return }
  try {
    const r = await fetch(`${API}/card/card/cancelShipping`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_number: state.order.order_sn })
    }).then((x) => x.json())
    if (r.code === 1 && r.data === true) { showToast({ message: '订单已取消', icon: 'none' }); load() }
    else state.actionErr = r.msg || '取消结果未确认，请刷新订单'
  } catch { state.actionErr = '取消结果未确认，请刷新订单' }
}
const doConfirm = async () => {
  try { await showConfirmDialog({ title: '确认收货', message: '请确认已收到全部卡牌，是否确认收货？' }) } catch { return }
  if (route.query.preview === '1') { state.order.status = 4; return }
  try {
    const r = await fetch(`${API}/card/card/confirmShipping`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_number: state.order.order_sn })
    }).then((x) => x.json())
    if (r.code === 1 && r.data === true) { showToast({ message: '确认收货成功', icon: 'none' }); load() }
    else state.actionErr = r.msg || '收货结果未确认，请刷新核对订单状态'
  } catch { state.actionErr = '收货结果未确认，请刷新核对订单状态' }
}
const onPay = () => showToast({ message: '第三方支付暂未接入', icon: 'none' })
const onBack = () => router.back()
</script>

<template>
  <div class="shipping-detail-page">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><button class="nav-button" aria-label="返回" @click="onBack"><img class="back-icon" src="/img/icon/back-btn.png" alt=""></button></div>
        <div class="center title">订单详情</div><div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="detail-page">
      <div v-if="loading" class="error-state">订单详情加载中...</div>
      <div v-else-if="err" class="error-state"><text>{{ err }}</text><button class="retry-button" @click="load">重新加载</button></div>
      <template v-else-if="order">
        <div class="detail-card status-card">
          <text class="status-title" :class="{ muted: isMuted }">{{ statusText }}</text>
          <text class="status-count">共 {{ order.card_count }} 张卡牌</text>
        </div>

        <div class="detail-card">
          <text class="section-title">发货明细</text>
          <div v-if="order.cards && order.cards.length" class="cards-table">
            <div class="table-row table-head"><text>卡牌名称</text><text>卡号</text><text>运费</text></div>
            <div v-for="c in order.cards" :key="c.id" class="table-row table-body"><text>{{ c.card_name || '--' }}</text><text>{{ c.card_no ?? '--' }}</text><text>{{ money(c.shipping_fee) }}</text></div>
          </div>
          <div v-else class="error-state" style="padding:1.25rem 0">暂无发货明细</div>
        </div>

        <div class="detail-card summary-card">
          <div class="detail-row"><text class="row-label">运费金额</text><text class="row-value">{{ money(order.shipping_fee) }}</text></div>
          <div class="detail-row"><text class="row-label">优惠金额</text><text class="row-value">{{ money(order.discount_amount) }}</text></div>
          <div class="detail-row total-row"><text>{{ amountLabel }}</text><text class="row-value total-amount">{{ money(order.pay_amount) }}</text></div>
        </div>

        <div class="detail-card">
          <text class="section-title">订单信息</text>
          <view class="order-info">
            <div class="detail-row">
              <text class="row-label">订单编号</text>
              <view class="order-number"><text>{{ order.order_sn || '--' }}</text><button v-if="order.order_sn" class="copy-button" aria-label="复制订单编号" @click="onCopy(order.order_sn)"><img src="/img/order/order-detail-copy.png" alt=""></button></view>
            </div>
            <div class="detail-row"><text class="row-label">订单状态</text><text class="row-value">{{ statusText }}</text></div>
            <div class="detail-row"><text class="row-label">物流公司</text><text class="row-value">{{ order.express_company || '--' }}</text></div>
            <div class="detail-row">
              <text class="row-label">物流单号</text>
              <view class="order-number"><text>{{ order.express_no || '--' }}</text><button v-if="order.express_no" class="copy-button" aria-label="复制物流单号" @click="onCopy(order.express_no)"><img src="/img/order/order-detail-copy.png" alt=""></button></view>
            </div>
          </view>
        </div>

        <text v-if="actionErr" class="action-error" role="alert">{{ actionErr }}</text>
      </template>
    </div>

    <div v-if="showFooter" class="detail-actions">
      <button v-if="canCancel" class="action-button cancel-payment-button" @click="doCancel">取消支付</button>
      <button v-if="canPay" class="action-button" @click="onPay">继续支付</button>
      <button v-if="canConfirm" class="action-button" @click="doConfirm">确认收货</button>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:1rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .center{flex:1;text-align:center;font-size:1rem;font-weight:600;color:#27292d}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.nav-button,.copy-button{display:flex;align-items:center;justify-content:center;flex-shrink:0;margin:0;padding:0;border:0;background:transparent}
.nav-button{width:1.375rem;height:2.75rem}
.back-icon{width:1rem;height:1rem}
.copy-button{width:1.25rem;height:1.25rem}
.copy-button img{width:.75rem;height:.75rem}
.shipping-detail-page{min-height:100vh;background:#fff;padding-top:2.75rem;color:#27292d;font-family:PingFang SC,sans-serif;font-weight:400}
.detail-page{width:100%;padding:.75rem 1rem calc(1.5rem + env(safe-area-inset-bottom));box-sizing:border-box}
.detail-card{margin-bottom:.5rem;padding:.75rem;border-radius:.75rem;background:#f6f6f6;box-sizing:border-box}
.status-card{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding-block:1rem}
.status-title{color:#1b52f8;font-size:1.125rem;font-weight:600;line-height:1.5625rem}
.status-title.muted{color:#999}
.status-count{color:rgba(39,41,45,.5);font-size:.75rem;line-height:1.0625rem;text-align:right}
.section-title{display:block;font-size:.875rem;font-weight:600;line-height:1.25rem}
.cards-table{margin-top:.5625rem}
.table-row{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr);align-items:center;text-align:center}
.table-row>text{min-width:0;padding:.3125rem .25rem;overflow-wrap:anywhere}
.table-head{min-height:2.125rem;border-radius:.375rem .375rem 0 0;background:#e6e6e6;font-size:.75rem;line-height:1.125rem}
.table-body{min-height:1.8125rem;border-bottom:.0625rem solid #e9e9e9;color:#000;font-size:.75rem;line-height:1.125rem}
.summary-card{padding-block:1rem}
.detail-row{display:flex;align-items:flex-start;justify-content:space-between;gap:.75rem;font-size:.8125rem;line-height:1.125rem}
.detail-row+.detail-row{margin-top:.875rem}
.row-label{flex-shrink:0;color:rgba(39,41,45,.5)}
.row-value{min-width:0;text-align:right;font-weight:600;overflow-wrap:anywhere}
.total-row{padding-top:.75rem;border-top:.0625rem solid #e9e9e9;align-items:baseline;font-weight:600}
.total-amount{font-size:1rem;line-height:1.375rem}
.order-info{margin-top:.9375rem}
.order-number{display:flex;align-items:flex-start;justify-content:flex-end;min-width:0;text-align:right;font-weight:600}
.error-state{display:flex;flex-direction:column;align-items:center;gap:.75rem;padding:2.5rem 0;color:#999;font-size:.875rem;line-height:1.25rem;text-align:center;overflow-wrap:anywhere}
.retry-button{margin:0;border:0;border-radius:.5rem;background:#1b52f8;color:#fff;font-size:.875rem;line-height:2.25rem;padding:0 1.5rem}
.action-error{display:block;margin-top:.75rem;color:#c33;font-size:.8125rem;line-height:1.1875rem}
.detail-actions{display:flex;gap:.625rem;padding:.625rem 1rem calc(.75rem + env(safe-area-inset-bottom));border-top:.0625rem solid #f3f5f7;background:#fff}
.action-button{display:flex;flex:1;align-items:center;justify-content:center;min-width:0;min-height:3.125rem;margin:0;padding:.5rem;border:0;border-radius:.625rem;color:#fff;background:#1b52f8;font-family:inherit;font-size:1rem;font-weight:600}
.cancel-payment-button{color:#27292d;background:#f6f6f6}
</style>
