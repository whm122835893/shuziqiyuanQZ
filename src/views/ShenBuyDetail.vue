<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { reactive, computed, toRefs, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { getShenBuyOrderDetail } from '../mock/shenbuy'

/*
  源码页面：pages/order/shenBuyDetail/index（组件 Lr，scope data-v-cadba5c6，name index）
  接口：POST /order/order/drawOrderDetail {order_id,order_type}；取消 POST /order/order/cancleDrawOrder {order_id}
  状态(je)：WAIT_PAY=1 待支付/SUCCESS=2 已完成/CANCEL=3 订单已取消/REFUNDED=4 已退款/TRANSFERRING=5 转入中/WAIT_REFUND=6 待退款
  申购项状态：0 失败(红)/1 成功(绿)/默认 深灰(源码 _ 函数)
  默认走 mock（src/mock/shenbuy.js），?real=1 才走真实接口。
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
const CDN = IMG_BASE
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const state = reactive({ loading: false, order: null, err: '', showCancel: false })
const { loading, order, err } = toRefs(state)

const PAY_WAY = { huifu: '汇付支付', yibao: '易宝支付', rmb: '数字人名币' }
const PREVIEW = {
  order_id: 40018, order_sn: 'SG20261210888840018', order_type: 3, order_status: 2,
  order_status_text: '已完成', createtime: 1796988000, price: '9.90', num: 1, total_price: '9.90',
  pay_way: 'huifu', icon: '/uploads/20261206/a752d03355ef38e7f08adf41fead7d8d.jpg', refund_price: 0,
  collection: { name: '神猴降世（优先批次）', main_image: '/uploads/20261206/a752d03355ef38e7f08adf41fead7d8d.jpg' },
  items: [
    { id: 1, code: '88234567', status: 1, status_text: '申购成功' },
    { id: 2, code: '88234568', status: 0, status_text: '申购失败' }
  ]
}

const statusText = computed(() => {
  if (!state.order) return ''
  const M = { 1: '待支付', 2: '已完成', 3: '订单已取消', 4: '已退款', 5: '转入中', 6: '待退款' }
  return M[state.order.order_status] || state.order.order_status_text || '--'
})
const createTime = computed(() => {
  if (!state.order?.createtime) return ''
  const t = Number(state.order.createtime)
  const d = new Date(t > 1e12 ? t : t * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
})
const itemColor = (s) => {
  if (Number(s) === 0) return { backgroundColor: '#C61302' }
  if (Number(s) === 1) return { backgroundColor: '#02C664' }
  return { backgroundColor: '#1E2630' }
}
// 本地 /img/、data:、非本地路径一律直出，不再拼原站 CDN（零原站请求）
const imgUrl = (p) => {
  if (!p) return ''
  if (p.startsWith('http') || p.startsWith('/img/') || p.startsWith('data:') || !p.startsWith('/')) return p
  return `${CDN}${p}`
}

const load = async () => {
  state.loading = true; state.err = ''
  const id = Number(route.query.id || 0) || 40018
  const order_type = Number(route.query.order_type || 3)
  if (useMock.value) {
    state.order = { ...getShenBuyOrderDetail(id), order_status: Number(route.query.status || getShenBuyOrderDetail(id).order_status) }
    state.loading = false; return
  }
  if (route.query.preview === '1') {
    state.order = { ...PREVIEW, order_status: Number(route.query.status || PREVIEW.order_status) }
    state.loading = false; return
  }
  try {
    const r = await fetch(`${API}/order/order/drawOrderDetail`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: id, order_type })
    }).then((x) => x.json())
    if (r.code === 1 && r.data) state.order = r.data
    else state.err = r.msg || '加载失败'
  } catch { state.err = '加载失败' }
  finally { state.loading = false }
}
onMounted(load)
watch(() => [route.query.id, route.query.preview], () => load())

const onCopy = async (v) => {
  if (!v) return
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(String(v))
    else { const ta = document.createElement('textarea'); ta.value = String(v); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta) }
    showToast({ message: '已复制', icon: 'none' })
  } catch {}
}
const doCancel = async () => {
  try { await showConfirmDialog({ title: '提示', message: '确定要取消订单吗？' }) } catch { return }
  if (useMock.value || route.query.preview === '1') {
    state.order.order_status = 3
    state.order.order_status_text = '订单已取消'
    state.showCancel = false
    showToast({ message: '取消成功', icon: 'none' })
    return
  }
  showToast({ message: '取消中', icon: 'none' })
  try {
    const r = await fetch(`${API}/order/order/cancleDrawOrder`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: state.order.order_id || state.order.id })
    }).then((x) => x.json())
    if (r.code === 1) { state.order.order_status = 3; showToast({ message: '取消成功', icon: 'none' }) }
    else showToast({ message: r.msg || '取消失败', icon: 'none' })
  } catch { showToast({ message: '取消失败', icon: 'none' }) }
}
const onPay = () => showToast({ message: '第三方支付暂未接入', icon: 'none' })
const onBack = () => router.back()
</script>

<template>
  <div class="shen-buy-detail-page">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="order-detail-back" src="/img/order/order-detail-back.png" alt="返回" @click="onBack"></div>
        <div class="center title">订单详情</div><div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div v-if="order" class="order-detail">
      <div class="status-box">
        <div class="status-box-title">订单状态</div>
        <div class="status-card">
          <div class="status-head"><text class="time">{{ createTime }}</text><text class="head-label">{{ statusText }}</text></div>
        </div>
      </div>

      <div class="items-wrap">
        <div v-for="it in order.items || []" :key="it.id" class="item-card">
          <img class="item-cover" :src="imgUrl(order.collection?.main_image, 160)" alt="">
          <div class="item-info">
            <div class="item-name">{{ order.collection?.name || '' }}</div>
            <div><text class="item-code">申购码：{{ it.code }}</text></div>
            <div class="item-bottom">
              <div class="item-price"><text>￥</text><text class="item-price-main">{{ order.price }}</text></div>
              <text class="item-status" :style="itemColor(it.status)">{{ it.status_text }}</text>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-head"><span class="section-title-text">订单信息</span></div>
        <div class="card">
          <div class="row"><span class="label">订单编号</span><span class="value"><text class="text">{{ order.order_sn }}</text><img class="copy" src="/img/order/order-detail-copy.png" alt="" @click.stop="onCopy(order.order_sn)"></span></div>
          <div class="row"><span class="label">订单类型</span><span class="value price">{{ order.order_type }}</span></div>
          <div class="row"><span class="label">订单状态</span><span class="value price">{{ order.order_status_text || statusText }}</span></div>
          <div class="row"><span class="label">创建时间</span><span class="value">{{ createTime }}</span></div>
          <div class="row"><span class="label">订单单价</span><span class="value price">¥{{ order.price }}</span></div>
          <div class="row"><span class="label">申购数量</span><span class="value price">{{ order.num }}</span></div>
          <div class="row"><span class="label">订单总金额</span><span class="value price">¥{{ order.total_price }}</span></div>
          <div class="row"><span class="label">交易数量</span><span class="value">{{ order.num }}</span></div>
          <div v-if="Number(order.refund_price) > 0" class="row"><span class="label">退款金额</span><span class="value">{{ order.refund_price }}</span></div>
          <div v-if="PAY_WAY[order.pay_way]" class="row"><span class="label">支付方式</span><span class="value pay-way"><img v-if="order.icon" class="icon-pay" :src="imgUrl(order.icon)" alt=""><text>{{ PAY_WAY[order.pay_way] }}</text></span></div>
        </div>
      </div>

      <div class="section">
        <div class="section-head"><span class="section-title-text">订单明细</span></div>
        <div class="card goods-card">
          <img class="cover-img" :src="imgUrl(order.collection?.main_image, 200)" alt="">
          <div class="info">
            <div class="top"><span class="name">{{ order.collection?.name || '' }}</span><span v-if="PAY_WAY[order.pay_way]" class="pay-way-tag">{{ PAY_WAY[order.pay_way][0] }}</span></div>
            <div class="bottom"><span class="count">x{{ order.num }}</span><span class="price">¥{{ order.total_price }}</span></div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="order && Number(order.order_status) === 1" class="action">
      <div class="btn cancel-btn" @click="doCancel">取消订单</div>
      <div class="btn pay-btn" @click="onPay">立即支付</div>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.75rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .center{flex:1;text-align:center;font-size:1rem;font-weight:600;color:#27292d}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.order-detail-back{width:1rem;height:1rem;margin-left:.375rem}
.shen-buy-detail-page{min-height:100vh;background:#fff;padding-top:2.75rem;color:#27292d}
.order-detail{position:relative;padding:.75rem 1rem 2rem}
.status-box{background-color:#184aef;border-radius:.25rem;height:4.8125rem;padding:.5rem .75rem;box-sizing:border-box}
.status-box-title{color:#fff;font-size:1.125rem;font-family:ttf-HYX,sans-serif}
.status-card{margin-top:.5rem;border-radius:.25rem;box-sizing:border-box}
.status-head{display:flex;align-items:center}
.status-head .time,.status-head .head-label{font-weight:100;font-size:.6875rem;color:#fff}
.status-head .head-label{margin-left:.5rem}
.items-wrap{margin-top:.875rem;display:flex;flex-direction:column;gap:.5rem}
.item-card{background:#f5f8fb;border-radius:.5rem;padding:.625rem;display:flex;box-sizing:border-box}
.item-cover{width:5rem;height:5rem;border-radius:.5rem;flex-shrink:0;object-fit:cover;background:#f5f5f5}
.item-info{margin-left:.5rem;width:100%;display:flex;flex-direction:column;gap:.375rem}
.item-name{font-size:.875rem;font-weight:600}
.item-code{background:#dfe3e7;padding:.0625rem .375rem;border-radius:.25rem;font-size:.75rem}
.item-bottom{display:flex;align-items:center;justify-content:space-between;margin-top:.75rem}
.item-price{font-weight:600;font-size:.625rem}
.item-price-main{font-size:1rem}
.item-status{color:#fff;font-size:.625rem;padding:.125rem .25rem;border-radius:.25rem}
.section{margin-top:.75rem}
.section-head{display:flex;align-items:center;justify-content:space-between}
.section-title-text{background-size:5rem 1.25rem;width:5rem;height:1.25rem;box-sizing:border-box;color:#27292d;display:flex;align-items:center;justify-content:center;font-size:1rem;font-weight:600}
.card{margin-top:.5rem;background:#fff;border-radius:.25rem;padding:.75rem;box-sizing:border-box;box-shadow:0 0 .25rem rgba(0,0,0,.04)}
.row{width:100%;padding:.375rem 0;display:flex;align-items:center;justify-content:space-between}
.row:first-child{padding-top:0}
.row:last-child{padding-bottom:0}
.row .label{font-weight:300;font-size:.6875rem;color:rgba(30,38,48,.5)}
.row .value{flex:1;display:flex;justify-content:flex-end;align-items:center;font-weight:400;font-size:.75rem;color:#000}
.row .value.price{color:#000}
.row .value .text{max-width:16.25rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row .value .copy{width:.875rem;height:.875rem;margin-left:.375rem}
.row .value .icon-pay{width:1rem;height:1rem;margin-right:.375rem}
.goods-card{display:flex;align-items:center}
.cover-img{width:5.625rem;height:5.625rem;border-radius:.375rem;background-color:#f5f5f5;flex-shrink:0;object-fit:cover}
.goods-card .info{height:5.625rem;flex:1;padding-left:.75rem;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between}
.goods-card .info .top{display:flex;align-items:center;justify-content:space-between}
.goods-card .info .name{font-weight:600;font-size:1rem;color:#27292d;max-width:13.125rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.goods-card .info .pay-way-tag{margin-left:.375rem;width:1.125rem;height:1rem;background:#e8efff;border-radius:.25rem;display:flex;align-items:center;justify-content:center;font-weight:400;font-size:.625rem;color:#184aef;flex-shrink:0}
.goods-card .info .bottom{display:flex;align-items:center;justify-content:space-between}
.goods-card .info .count{font-weight:400;font-size:.875rem;color:rgba(0,0,0,.5)}
.goods-card .info .price{font-weight:600;font-size:1rem;color:#27292d}
.action{display:flex;gap:.5rem;box-sizing:border-box;padding:.5rem 1rem;padding-bottom:calc(env(safe-area-inset-bottom) + .5rem);background:#fff;border-top:.0625rem solid #f3f3f3}
.action .btn{flex:1;height:2.75rem;border-radius:.5rem;font-size:1rem;font-weight:400;line-height:2.75rem;text-align:center}
.action .cancel-btn{border:.0625rem solid #184aef;background:#fff;color:#184aef;line-height:2.625rem}
.action .pay-btn{background:#184aef;color:#fff}
</style>
