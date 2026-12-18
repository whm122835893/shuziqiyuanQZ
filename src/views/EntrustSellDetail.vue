<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { reactive, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast, showConfirmDialog } from 'vant'
import { getEntrustSellDetail } from '../mock/order'

/*
  源码页面：pages/order/entrustDetail/sell/index（组件 Pr，scope data-v-2d447fa5，name index）
  接口：POST /order/order/saleMarketOrderDetail {order_id}；取消 POST /market/market/changeMarketGoods {id}
  状态(枚举 Je)：SELLING=1 寄售中/SUCCESS=2 已售出/CANCEL=3 已下架/PAYING=4 支付中
  默认走 mock（src/mock/order.js getEntrustSellDetail，按 id 取），?real=1 才走真实接口。
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
const CDN = IMG_BASE
const state = reactive({ loading: true, order: null, showCancel: false })
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')

// 源码枚举 Je
const STATUS = { 1: '寄售中', 2: '已售出', 3: '已下架', 4: '支付中' }
const PREVIEW = {
  id: 1023, order_sn: 'JS20261210888801023', price: '268.00', createtime: 1796988000,
  goods_cover_image: '/uploads/20261206/a752d03355ef38e7f08adf41fead7d8d.jpg',
  goods_name: '神猴降世（优先批次）', user_collection: { collection_code: '14487/30000' }, status: 1
}

const statusText = computed(() => state.order ? (STATUS[state.order.status] || '--') : '')
const statusColor = computed(() => state.order && state.order.status !== 3 ? 'rgba(24,74,239,1)' : 'rgba(143,143,143,1)')
const createTime = computed(() => {
  if (!state.order?.createtime) return ''
  const d = new Date(state.order.createtime * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
})
const codeStr = computed(() => {
  const o = state.order
  if (!o) return ''
  return String(o.user_collection?.collection_code ?? o.sale_user_collection_id ?? o.gid ?? '')
})
const codeParts = computed(() => {
  const m = codeStr.value.match(/^#?(\d+)(.*)$/)
  return m ? { main: m[1], suffix: m[2] } : { main: codeStr.value, suffix: '' }
})
const priceParts = computed(() => {
  const [i = '0', d = ''] = String(state.order?.price ?? 0).split('.')
  return { integer: i, decimal: d }
})
const imgUrl = (p, w) => {
  if (!p) return ''
  // 本地 /img/ 或 http(s) 原样直出，不拼原站 CDN、不加 OSS 处理参数
  if (p.startsWith('http') || p.startsWith('/img/')) return p
  const t = `${CDN}${p}`
  return w ? `${t}?x-oss-process=image/resize,m_lfit,w_${w}` : t
}

const load = async () => {
  if (route.query.preview === '1') { state.order = { ...PREVIEW, status: Number(route.query.status || PREVIEW.status) }; return }
  const id = Number(route.query.gid || route.query.id || 1023)
  state.loading = true
  if (useMock.value) {
    // 默认 mock：按 id 精确取数（无 id 用默认 1023）
    state.order = getEntrustSellDetail(id)
    state.loading = false
    return
  }
  try {
    const token = sessionStorage.getItem('token') || ''
    const r = await fetch(`${API}/order/order/saleMarketOrderDetail`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token },
      body: JSON.stringify({ order_id: id })
    }).then((x) => x.json())
    if (r.code === 1 && r.data) state.order = r.data
    else showToast({ message: r.msg || '加载失败', icon: 'none' })
  } catch { showToast({ message: '加载失败', icon: 'none' }) }
  finally { state.loading = false }
}
onMounted(load)
watch(() => [route.query.gid, route.query.id, route.query.preview], () => load())

const onCopy = async () => {
  if (!state.order?.order_sn) return
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(state.order.order_sn)
    else {
      const ta = document.createElement('textarea'); ta.value = state.order.order_sn
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta)
    }
    showToast({ message: '已复制', icon: 'none' })
  } catch {}
}
const doCancel = async () => {
  try { await showConfirmDialog({ title: '提示', message: '确定要取消订单吗？' }) } catch { return }
  // preview / mock 模式：本地改状态（3=已下架），不依赖后端
  if (route.query.preview === '1' || useMock.value) { state.order.status = 3; showToast({ message: '取消成功', icon: 'none' }); return }
  showLoadingToast({ message: '取消中', duration: 0 })
  try {
    const token = sessionStorage.getItem('token') || ''
    const r = await fetch(`${API}/market/market/changeMarketGoods`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token },
      body: JSON.stringify({ id: state.order.id })
    }).then((x) => x.json())
    closeToast()
    if (r.code === 1) { state.order.status = 3; showToast({ message: '取消成功', icon: 'none' }) }
    else showToast({ message: r.msg || '取消失败', icon: 'none' })
  } catch { closeToast(); showToast({ message: '取消失败', icon: 'none' }) }
}
const onBack = () => router.back()
</script>

<template>
  <div class="entrust-sell-page">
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

      <div class="order-info-card">
        <div class="order-info-row">
          <div class="order-info-label">订单编号</div>
          <div class="order-info-value order-number">
            <text class="order-number-text">{{ state.order.order_sn }}</text>
            <img class="copy-icon" src="/img/order/order-detail-copy.png" alt="复制" @click.stop="onCopy">
          </div>
        </div>
        <div class="order-info-row"><div class="order-info-label">订单类型</div><div class="order-info-value">寄售订单</div></div>
        <div class="order-info-row"><div class="order-info-label">订单状态</div><div class="order-info-value">{{ statusText }}</div></div>
        <div class="order-info-row"><div class="order-info-label">创建时间</div><div class="order-info-value">{{ createTime }}</div></div>
        <div class="order-info-row"><div class="order-info-label">订单单价</div><div class="order-info-value">￥{{ state.order.price }}</div></div>
      </div>

      <div class="detail-title">订单明细</div>
      <div class="detail-card">
        <div class="detail-cover-frame"><img class="detail-cover" :src="imgUrl(state.order.goods_cover_image, 160)" alt=""></div>
        <div class="detail-info">
          <div class="detail-name">{{ state.order.goods_name }}</div>
          <div class="detail-bottom">
            <div v-if="codeStr" class="detail-code">
              <text class="detail-code-minor">#</text>
              <text class="detail-code-major">{{ codeParts.main }}</text>
              <text class="detail-code-minor">{{ codeParts.suffix }}</text>
            </div>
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

    <div v-if="state.order && state.order.status === 1" class="action">
      <div class="btn cancel-btn" @click="doCancel">取消订单</div>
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
.entrust-sell-page{min-height:100vh;background:#fff;padding-top:2.75rem}
/* 源码 scope data-v-2d447fa5，1:1（rpx÷32→rem） */
.order-detail{padding:.25rem 1.125rem 2rem;box-sizing:border-box}
.status-title{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.5rem;line-height:2.125rem;color:#0e0e0f}
.status-time{margin-top:.25rem;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.875rem;line-height:1.3125rem;color:#0e0e0f}
.order-info-card{height:11.0625rem;margin-top:.5rem;padding:.75rem;box-sizing:border-box;display:flex;flex-direction:column;gap:1.0625rem;background:#f4f6f6;border-radius:.5rem;overflow:hidden}
.order-info-row{height:1.0625rem;display:flex;align-items:center;justify-content:space-between}
.order-info-label{flex-shrink:0;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(14,14,15,.5)}
.order-info-value{min-width:0;max-width:14.6875rem;font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;line-height:1.0625rem;color:#0e0e0f;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.order-number{display:flex;align-items:center;justify-content:flex-end;max-width:15.625rem}
.order-number-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.copy-icon{width:.625rem;height:.625rem;margin-left:.25rem;flex-shrink:0}
.detail-title{margin-top:1rem;font-family:semibold,sans-serif;font-weight:600;font-size:1.25rem;line-height:1.75rem;color:#27292d}
.detail-card{position:relative;height:5rem;margin-top:.5rem;padding:.75rem;box-sizing:border-box;display:flex;align-items:center;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden}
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
</style>
