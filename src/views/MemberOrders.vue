<template>
  <!--
    会员订单列表（源码 pages/member/orders/index，name: MemberOrders，Ui 主页面，scope data-v-a94b1090）
    结构：Al 页面（title「会员订单」白导航）+ w-tabs rt（8 个状态 tab，gap 36rpx，线 48×4rpx #184aef）
          + order-card（名称/状态、天数/价格、时间、订单号、查看订单详情›）+ P 状态 + 重试/加载更多按钮
    接口（真实）：POST /order.order/vipOrderList {page,status}；点击卡片 → MemberOrderDetail
    状态枚举 ce：1待支付/2支付成功/3已取消/4已删除/5退款中/6已退款/7支付处理中（se 文案映射）
  -->
  <div class="member-orders-page">
    <!-- Al 导航：白底居中标题「会员订单」+ 返回 -->
    <div class="member-orders-navbar">
      <div class="left"><img class="back" src="/img/icon/order-back.png" alt="" @click="onBack"></div>
      <div class="center"><div class="title">会员订单</div></div>
      <div class="right"></div>
    </div>

    <div class="member-orders">
      <!-- w-tabs rt（源码 data-v-76b1fc3b + rt props：gap 36rpx、line 48×4rpx #184aef） -->
      <div ref="tabsEl" class="w-tabs is-scrollable">
        <div class="inner">
          <div
            v-for="(t, i) in tabs" :key="t.value"
            class="item" :class="{ active: status === t.value }"
            :style="i > 0 ? { marginLeft: GAP } : null"
            @click="switchTab(t.value)"
          >{{ t.label }}</div>
          <div class="line" :style="lineStyle"></div>
        </div>
      </div>

      <!-- 订单卡片（源码 button.order-card 1:1） -->
      <button v-for="o in list" :key="o.order_id" class="order-card" @click="toDetail(o)">
        <div class="row">
          <text class="name">{{ o.goods_name }}</text>
          <text class="status">{{ statusText(o) }}</text>
        </div>
        <div class="row">
          <text>{{ o.effective_days }}天</text>
          <text class="price">¥{{ Number(o.total_price).toFixed(2) }}</text>
        </div>
        <div class="time">{{ fmt(o.createtime) }}</div>
        <div class="order-sn">订单号：{{ o.order_sn }}</div>
        <div class="detail-link">查看订单详情 ›</div>
      </button>

      <!-- P 状态组件（源码 data-v-e4a1c61f） -->
      <div v-if="loadState === 'loading' && !list.length" class="loading">
        <div class="loading-text">加载中...</div>
      </div>
      <div v-if="loadState === 'empty'" class="empty mt-200rpx">
        <img class="empty-img" src="/img/common/empty.png" alt="">
        <div class="empty-text">暂无会员订单</div>
      </div>

      <button v-if="failed" class="w-btn small plain" @click="load(true)">加载失败，点击重试</button>
      <button v-else-if="!loading && page < lastPage" class="w-btn small plain" @click="load(false)">加载更多</button>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { getVipOrders } from '../mock/order'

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

/* 源码 ce + se：会员订单状态 */
const SE = { 1: '待支付', 2: '支付成功', 3: '已取消', 4: '已删除', 5: '退款中', 6: '已退款', 7: '支付处理中' }
const WAIT_PAY = 1

/* tab 列表（源码 m = [全部, ...Object.entries(se)]） */
const tabs = [{ label: '全部', value: 0 }, ...Object.entries(SE).map(([k, v]) => ({ label: v, value: Number(k) }))]

const list = ref([])
const status = ref(0)
const loading = ref(false)   // 源码 i
const failed = ref(false)    // 源码 n
const page = ref(0)          // 源码 s
const lastPage = ref(0)      // 源码 d
let reqSeq = 0               // 源码 u

const loadState = computed(() => loading.value ? 'loading' : failed.value ? 'normal' : list.value.length ? (page.value >= lastPage.value ? 'noMore' : 'normal') : 'empty')

/* 源码 g：分页加载（l=true 重置） */
const load = async (reset = false) => {
  if (!reset && (loading.value || page.value >= lastPage.value)) return
  const seq = ++reqSeq
  const p = reset ? 1 : page.value + 1
  if (reset) { list.value = []; page.value = 0; lastPage.value = 0 }
  loading.value = true
  failed.value = false
  try {
    if (useMock.value) {
      const data = getVipOrders(status.value)
      list.value = reset ? data : [...list.value, ...data]
      page.value = 1
      lastPage.value = 1
    } else {
      await ensureToken()
      const r = await fetch(`${API}/order.order/vipOrderList`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ page: p, status: status.value })
      }).then((x) => x.json())
      if (seq !== reqSeq) return
      if (r.code !== 1) throw new Error(r.msg)
      list.value = reset ? r.data.data : [...list.value, ...r.data.data]
      page.value = r.data.current_page
      lastPage.value = r.data.last_page
    }
  } catch { if (seq === reqSeq) failed.value = true } finally { if (seq === reqSeq) loading.value = false }
}

/* 源码 b：状态文案（待支付且倒计时归零 → 支付已超时） */
const statusText = (o) => o.order_status === WAIT_PAY && o.surplus_time_text <= 0 ? '支付已超时' : SE[o.order_status] ?? '未知状态'

const fmt = (t) => {
  const d = new Date(Number(t) * 1000)
  const p2 = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`
}

const switchTab = (v) => { status.value = v; load(true) }
const toDetail = (o) => router.push({ path: '/pages/member/order-detail/index', query: { order_id: String(o.id ?? o.order_id) } })
const onBack = () => { window.history.length > 1 ? router.back() : router.replace('/pages/tabbar/user/index') }

/* w-tabs line 定位（源码 rt d 计算式：left = Σ(inactive宽+gap) + (active宽-线宽)/2） */
const GAP = '1.125rem' // gap 36rpx
const LINE_W = 1.5     // lineWidth 48rpx
const lineStyle = ref({ left: '0px', width: `${LINE_W}rem`, height: '.125rem', background: 'rgb(24,74,239)' })
const tabsEl = ref(null)
const updateLine = async () => {
  await nextTick()
  const el = tabsEl.value
  if (!el) return
  const items = el.querySelectorAll('.item')
  const px = (rem) => rem * parseFloat(getComputedStyle(document.documentElement).fontSize)
  const gap = px(parseFloat(GAP))
  const lineW = px(LINE_W)
  let acc = 0
  for (let i = 0; i < tabs.length; i++) {
    const node = items[i]
    if (!node) break
    const w = node.getBoundingClientRect().width
    if (tabs[i].value === status.value) { acc += (w - lineW) / 2; break }
    acc += w + gap
  }
  lineStyle.value = { ...lineStyle.value, left: `${acc}px` }
}

onMounted(async () => { await load(true); updateLine() })
</script>

<style scoped>
/* ===== Al 导航（白底居中标题） ===== */
.member-orders-navbar{position:sticky;z-index:999;top:0;height:2.75rem;box-sizing:border-box;width:100%;display:flex;padding-inline:.75rem;background:#ffffff}
.member-orders-navbar .left,.member-orders-navbar .right{flex:1;display:flex;align-items:center;height:2.75rem}
.member-orders-navbar .left .back{width:1rem;height:1rem;cursor:pointer}
.member-orders-navbar .center{display:flex;align-items:center;height:2.75rem}
.member-orders-navbar .center .title{font-family:semibold,sans-serif;font-weight:600;font-size:1rem;line-height:1.375rem;color:#000}
/* ===== 会员订单（源码 data-v-a94b1090 1:1） ===== */
.member-orders-page{min-height:100vh;background:#fff}
.member-orders{padding:.625rem 1rem 1.5rem;font-family:regular,sans-serif;font-size:.8125rem;font-weight:400;line-height:1.25rem;color:#1e2630}
.member-orders .order-card{width:100%;margin:.75rem 0 0;padding:.75rem;box-sizing:border-box;border:.0625rem solid #ebebeb;border-radius:.5rem;background:#fff;font:inherit;color:inherit;text-align:left;cursor:pointer}
.member-orders .order-card:after{border:0}
.member-orders .row{display:flex;align-items:baseline;justify-content:space-between;gap:.75rem;margin-bottom:.5rem}
.member-orders .name,.member-orders .price{font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.375rem}
.member-orders .name{min-width:0;word-break:break-all}
.member-orders .status{flex-shrink:0;color:#184aef}
.member-orders .time,.member-orders .order-sn{font-size:.6875rem;line-height:1.0625rem;color:#777;word-break:break-all}
.member-orders .detail-link{margin-top:.5rem;text-align:right;color:#184aef}
/* ===== w-tabs rt（源码 data-v-76b1fc3b） ===== */
.w-tabs{display:block;width:100%;overflow-x:hidden;padding-bottom:.25rem}
.w-tabs .inner{display:flex;width:max-content;align-items:center;position:relative}
.w-tabs .inner .item{flex-shrink:0;transition:left .3s ease;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.375rem;color:#777;white-space:nowrap;cursor:pointer}
.w-tabs .inner .item.active{font-family:semibold,sans-serif;font-weight:600;color:#184aef}
.w-tabs .inner .line{position:absolute;bottom:-.25rem;transition:left .3s ease;border-radius:.0625rem}
/* ===== P 状态（源码 data-v-e4a1c61f） ===== */
.empty{display:flex;align-items:center;flex-direction:column}
.mt-200rpx{margin-top:6.25rem}
.empty-img{width:5.375rem;height:6.4375rem}
.empty-text{font-weight:400;font-size:.6875rem;color:#0e0e0f;margin-top:.875rem}
.loading{display:flex;flex-direction:column;align-items:center;margin-block:1rem}
.loading .loading-text{color:#8f8f94;font-size:.875rem}
/* ===== w-btn small plain（源码 D 按钮） ===== */
.w-btn{margin:0;border:0;background:transparent;cursor:pointer}
.w-btn:after{border:0}
.w-btn.small{height:2rem;padding:0 .875rem;border-radius:.5rem;font-family:regular,sans-serif;font-size:.8125rem;line-height:2rem;color:#1e2630}
.w-btn.small.plain{border:.0625rem solid rgb(24,74,239);color:#184aef;background:#fff}
.member-orders .w-btn{display:block;margin:.75rem auto 0}
</style>
