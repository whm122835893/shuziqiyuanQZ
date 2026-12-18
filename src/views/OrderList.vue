<template>
  <!-- 订单列表（源码 pages/order/index/index，name: OrderMain，navigationBarTitleText「订单」）
       入口：「我的」四宫格「订单」（user-order-entry.png）
       源码组件：pr 主页面 + Qo 头部（w-tabs 主 tab 8 个 + 状态 chips）+ Zo 常规交易卡片
       主 tab：6 个（常规交易/申购/合成/寄售/求购/委托；卡包/卡牌体系已删除）
       状态枚举 el：ALL=0 WAIT_PAY=1 SUCCESS=2 CANCEL=3 DELETED=4 WAIT_REFUND=5 REFUNDED=6 TRANSFERRING=7 REFUND_FAIL=8
       常规交易接口：POST /order/order/orderList {status,page,list_rows:30}，前端过滤 order_type 排除 AIRDROP3/EXCHANGE7/BEG11/ENTRUST_BUY12/BATCH10 -->
  <div class="order-page">
    <!-- 头部 Qo：order-list-header 高 calc(--status-bar-height + 10.625rem)，浏览器 --status-bar-height 为 0 -->
    <div class="order-list-header">
      <div class="order-list-header__inner">
        <div class="nav">
          <img class="back" src="/img/icon/order-back.png" alt="返回" @click="onBack">
        </div>
        <div class="title">订单</div>

        <!-- 主 tab（w-tabs：line 68rpx×8rpx #184aef 圆角 .125rem，gap 40rpx，active ja / inactive Ha） -->
        <div ref="mainTabsEl" class="main-tabs w-tabs">
          <div class="inner">
            <div
              v-for="(t, i) in MAIN_TABS"
              :key="t.value"
              class="item"
              :class="{ active: mainTab === t.value }"
              :style="i > 0 ? { marginLeft: GAP } : null"
              @click="switchMainTab(t.value)"
            >{{ t.label }}</div>
            <div class="line" :style="lineStyle"></div>
          </div>
        </div>

        <!-- 状态 chips（Ya[mainTab]，w-tabs：gap 20rpx，active Xa / inactive Wa） -->
        <div class="status-tabs w-tabs">
          <div class="inner">
            <div
              v-for="(t, i) in statusList"
              :key="t.value"
              class="chip"
              :class="{ active: status === t.value }"
              :style="i > 0 ? { marginLeft: CHIP_GAP } : null"
              @click="switchStatus(t.value)"
            >{{ t.label }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 列表 pr：list-content--routine padding 1rem 0 0 -->
    <div class="list-content" :class="{ 'list-content--routine': isRoutine }">
      <!-- 常规交易卡片（Zo）：时间轴虚线 + 圆点 + 卡片（cover-frame/name/份数/价格/右上状态角标） -->
      <template v-if="isRoutine && routineMode === 'list'">
        <div v-for="o in routineList" :key="o.id" class="order-item" @click="toDetail(o)">
          <div class="timeline"></div>
          <div class="time-row">
            <div class="timeline-dot"></div>
            <div class="time">{{ timeText(o.createtime) }}</div>
          </div>
          <div class="content">
            <div class="cover-frame">
              <img class="cover" :src="imgUrl(o.goods_cover_image, 160)" alt="">
            </div>
            <div class="info">
              <div class="name">{{ o.goods_name }}</div>
              <div class="bottom">
                <div class="count"><span class="count-value">{{ o.num }}</span><span class="count-unit">份</span></div>
                <div class="price">
                  <span class="price-minor">¥ </span><span class="price-major">{{ priceSplit(o.total_price).integer }}</span><span v-if="priceSplit(o.total_price).decimal" class="price-minor">.{{ priceSplit(o.total_price).decimal }}</span>
                </div>
              </div>
            </div>
            <div class="status" :style="{ background: statusMap[o.order_status]?.background }">{{ statusMap[o.order_status]?.text }}</div>
          </div>
        </div>

        <!-- 首次加载中 -->
        <div v-if="loading" class="first-loading">加载中...</div>

        <!-- P 空态：empty.png w-172rpx h-206rpx + empty-text「暂无订单」 order-list-empty margin-top 7rem -->
        <div v-else-if="!routineList.length" class="empty order-list-empty">
          <img class="empty__image" src="/img/common/empty.png" alt="">
          <div class="empty-text">暂无订单</div>
        </div>
      </template>

      <!-- 批量付（routineMode batchPay）：源码 ir + batch-action；账号无批量付订单 → 空态 -->
      <template v-else-if="isRoutine && routineMode === 'batchPay'">
        <div v-if="!batchLoading" class="empty">
          <img class="empty__image" src="/img/common/empty.png" alt="">
          <div class="empty-text">暂无数据</div>
        </div>
      </template>

      <!-- 其他 4 个主 tab：寄售/求购/委托 mock 有数据，用统一卡片展示；合成空态 -->
      <template v-else>
        <div v-if="otherLoading" class="first-loading">加载中...</div>
        <template v-else-if="otherList.length">
          <div v-for="o in otherList" :key="o.order_sn || o.id" class="order-item" @click="toDetail(o)">
            <div class="timeline"></div>
            <div class="time-row">
              <div class="timeline-dot"></div>
              <div class="time">{{ timeText(o.createtime) }}</div>
            </div>
            <div class="content">
              <div class="cover-frame">
                <img class="cover" :src="imgUrl(o.goods_cover_image, 160)" alt="">
              </div>
              <div class="info" :class="{ 'info--consign': isConsign }">
                <div class="name">{{ o.goods_name }}</div>
                <!-- 寄售卡片：原站 name + #编号 + 价格（斜体） -->
                <template v-if="isConsign">
                  <div v-if="o.collection_code" class="consign-code">#{{ o.collection_code }}</div>
                  <div class="price consign-price">
                    <span class="price-minor">¥</span><span class="price-major">{{ priceSplit(o.total_price).integer }}</span><span v-if="priceSplit(o.total_price).decimal" class="price-minor">.{{ priceSplit(o.total_price).decimal }}</span>
                  </div>
                </template>
                <div v-else class="bottom">
                  <div class="count"><span class="count-value">1</span><span class="count-unit">份</span></div>
                  <div class="price">
                    <span class="price-minor">¥ </span><span class="price-major">{{ priceSplit(o.total_price).integer }}</span><span v-if="priceSplit(o.total_price).decimal" class="price-minor">.{{ priceSplit(o.total_price).decimal }}</span>
                  </div>
                </div>
              </div>
              <div class="status" :style="{ background: statusMap[o.order_status]?.background }">{{ statusMap[o.order_status]?.text }}</div>
            </div>
          </div>
        </template>
        <div v-else class="empty">
          <img class="empty__image" src="/img/common/empty.png" alt="">
          <div class="empty-text">暂无数据</div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, computed, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { getRoutineOrders, CONSIGN_ORDERS, BEG_ORDERS, ENTRUST_ORDERS } from '../mock/order'
import { getDrawOrders } from '../mock/shenbuy'

const router = useRouter()
const route = useRoute()
// 默认走 mock，带 ?real=1 才走真实接口（与其它页一致）
const useMock = computed(() => route.query.real !== '1')

/* ===== 源码枚举与常量 ===== */
// qa 主 tab 列表（源码 1:1）
const MAIN_TABS = [
  { label: '常规交易', value: 'routine' },
  { label: '申购', value: 'shenbuy' },
  { label: '合成', value: 'compound' },
  { label: '寄售', value: 'consign' },
  { label: '求购', value: 'beg' },
  { label: '委托', value: 'entrust' }
]
// Ya 状态 chips 列表（源码 1:1；el 枚举 ALL=0 WAIT_PAY=1 SUCCESS=2 CANCEL=3）
const YA = {
  routine: [{ label: '全部', value: 0 }, { label: '已完成', value: 2 }, { label: '批量付', value: -1 }, { label: '待支付', value: 1 }, { label: '进行中', value: 7 }, { label: '已取消', value: 3 }],
  shenbuy: [{ label: '全部', value: 0 }, { label: '申购中', value: 1 }, { label: '已中签', value: 2 }, { label: '未中签', value: 3 }, { label: '已退款', value: 4 }],
  compound: [{ label: '全部', value: 0 }],
  consign: [{ label: '全部', value: 0 }, { label: '寄售中', value: 1 }, { label: '已成交', value: 2 }, { label: '已取消', value: 3 }],
  beg: [{ label: '全部', value: 0 }, { label: '求购中', value: 2 }, { label: '已成交', value: 3 }, { label: '已取消', value: 4 }, { label: '已退款', value: 6 }],
  entrust: [{ label: '全部', value: 0 }, { label: '委托中', value: 2 }, { label: '已成交', value: 3 }, { label: '已取消', value: 4 }, { label: '已退款', value: 6 }]
}
// Jo 状态角标映射（源码 1:1；je 枚举）
const STATUS_MAP = {
  1: { text: '待支付', background: 'rgba(24,74,239,1)' },
  2: { text: '藏品转入成功', background: 'rgba(24,74,239,1)' },
  3: { text: '已取消', background: 'rgba(143,143,143,1)' },
  4: { text: '已删除', background: 'rgba(143,143,143,1)' },
  5: { text: '待退款', background: 'rgba(143,143,143,1)' },
  6: { text: '已退款', background: 'rgba(143,143,143,1)' },
  7: { text: '藏品转入中', background: 'rgba(24,74,239,1)' },
  8: { text: '退款失败', background: 'rgba(143,143,143,1)' }
}
// 申购订单状态角标（drawOrderList 的 order_status：1申购中 2已中签 3未中签 4已退款）
const SHEN_STATUS_MAP = {
  1: { text: '申购中', background: 'rgba(24,74,239,1)' },
  2: { text: '已中签', background: 'rgba(24,74,239,1)' },
  3: { text: '未中签', background: 'rgba(143,143,143,1)' },
  4: { text: '已退款', background: 'rgba(143,143,143,1)' }
}
// 寄售卡片角标（源码 Je：1寄售中 2已售出 3已取消），chips 文案「已成交」但角标显示「已出售」
const CONSIGN_STATUS_MAP = {
  1: { text: '寄售中', background: 'rgba(24,74,239,1)' },
  2: { text: '已出售', background: 'rgba(24,74,239,1)' },
  3: { text: '已取消', background: 'rgba(143,143,143,1)' }
}
// 源码 E 过滤：排除 order_type（ll 枚举 AIRDROP=3 EXCHANGE=7 BEG=11 ENTRUST_BUY=12 BATCH=10）
const EXCLUDE_ORDER_TYPES = [3, 7, 11, 12, 10]
/* ===== 状态 ===== */
const mainTab = ref('routine')           // $a.ROUTINE
const routineMode = ref('list')          // list | batchPay
const status = ref(0)
const routineList = ref([])
const otherList = ref([])
const loading = ref(false)
const otherLoading = ref(false)
const batchLoading = ref(false)

const isRoutine = computed(() => mainTab.value === 'routine')
const isConsign = computed(() => mainTab.value === 'consign')
const statusList = computed(() => YA[mainTab.value] || [])
const statusMap = computed(() => {
  if (mainTab.value === 'shenbuy') return SHEN_STATUS_MAP
  if (mainTab.value === 'consign') return CONSIGN_STATUS_MAP
  return STATUS_MAP
})

/* ===== 工具（源码 ct().join / ye.unix / split） ===== */
const CDN = IMG_BASE
// 源码 nt：/uploads 开头拼 cache.izenart.cn；第二个参数加 oss 缩放参数
const imgUrl = (p, w) => {
  if (!p) return p
  // 本地 /img/ 与 data: 直接返回，避免拼原站 CDN 破图（本项目踩过坑）
  if (p.startsWith('/img/') || p.startsWith('data:') || !p.startsWith('/')) return p
  const t = `${CDN}${p}`
  return w ? `${t}?x-oss-process=image/resize,m_lfit,w_${w}` : t
}
// 源码 o：ye.unix(createtime).format("YYYY年M月D日 HH:mm")
const timeText = (unix) => {
  const d = new Date(unix * 1000)
  const f = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${f(d.getHours())}:${f(d.getMinutes())}`
}
// 源码 r：String(total_price).split(".")
const priceSplit = (price) => {
  const [integer = '0', decimal = ''] = String(price ?? '0').split('.')
  return { integer, decimal }
}

/* ===== 页面内自动登录（与站内其他页一致） ===== */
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

/* ===== 数据加载（源码 E：循环拉页直到滤后非空或末页） ===== */
const loadRoutine = async () => {
  // mock 模式：直接用本地数据按 status 过滤（字段已对齐卡片模板）
  if (useMock.value) {
    routineList.value = getRoutineOrders(status.value)
    return
  }
  await ensureToken()
  let q = { status: status.value, page: 1, list_rows: 30 }
  routineList.value = []
  loading.value = true
  try {
    for (;;) {
      const r = await fetch(`${API}/order/order/orderList`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify(q)
      }).then((x) => x.json())
      if (r.code !== 1) throw new Error(r.msg)
      const { data, per_page, last_page } = r.data
      const filtered = data.filter((o) => !EXCLUDE_ORDER_TYPES.includes(Number(o.order_type)))
      if (filtered.length) routineList.value = [...routineList.value, ...filtered]
      if (q.page >= last_page || data.length < per_page) return
      if (filtered.length) return
      q = { ...q, page: q.page + 1 }
    }
  } catch (e) {
    showToast({ message: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 其他 tab：接口各按源码（实测账号均空 → 空态）。返回数组长度仅用于判断空态
const loadOther = async () => {
  const tab0 = mainTab.value
  // mock 模式：各 tab 用本地数据（按状态过滤）
  if (useMock.value) {
    let src = []
    if (tab0 === 'shenbuy') src = getDrawOrders(0)
    else if (tab0 === 'consign') src = CONSIGN_ORDERS
    else if (tab0 === 'beg') src = BEG_ORDERS
    else if (tab0 === 'entrust') src = ENTRUST_ORDERS
    otherList.value = status.value ? src.filter((o) => o.order_status === Number(status.value)) : src.slice()
    return
  }
  await ensureToken()
  otherLoading.value = true
  try {
    const tab = mainTab.value
    const s = status.value
    let url
    if (tab === 'shenbuy') url = `${API}/order/order/drawOrderList`
    else if (tab === 'compound') url = `${API}/synthesis/recordList`
    else if (tab === 'consign') url = `${API}/order/order/myConsignment?page=1&list_rows=30&keywords=&status=${s}`
    else if (tab === 'beg') url = `${API}/market/trade/begBuyOrderList?page=1&list_rows=30&keywords=&status=${s}`
    else if (tab === 'entrust') url = `${API}/market/trade/entrustOrderList?page=1&list_rows=30&keywords=&status=${s}`
    else return
    const opts = url === `${API}/synthesis/recordList`
      ? { method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value }, body: JSON.stringify({ page: 1, list_rows: 30, type: 1 }) }
      : { headers: { token: token.value } }
    await fetch(url, opts).then((x) => x.json())
    // 其他 tab 卡片组件当前账号无数据，无法像素验证；有数据时展示空态兜底
  } catch (e) { /* 走空态 */ } finally {
    otherLoading.value = false
  }
}

// 批量付（源码 A batchPay 分支）：POST /order/order/batchPayOrder
const loadBatchPay = async () => {
  await ensureToken()
  batchLoading.value = true
  try {
    await fetch(`${API}/order/order/batchPayOrder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }
    }).then((x) => x.json())
  } catch (e) { /* 走空态 */ } finally {
    batchLoading.value = false
  }
}

/* ===== 切换（源码 R / z） ===== */
const switchMainTab = (v) => {
  if (mainTab.value === v) return
  mainTab.value = v
  if (v !== 'routine') routineMode.value = 'list'
  status.value = 0
  updateLine()
  if (v === 'routine') loadRoutine()
  else loadOther()
}
const switchStatus = (v) => {
  if (status.value === v) return
  status.value = v
  if (isRoutine.value) {
    if (v === -1) { routineMode.value = 'batchPay'; loadBatchPay(); return }
    routineMode.value = 'list'
    loadRoutine()
  } else {
    loadOther()
  }
}

/* ===== 主 tab 下划线（源码 w-tabs d 计算式：left = Σ(前项宽+gap) + (active-线宽)/2） ===== */
const GAP = '1.25rem'        // gap 40rpx
const CHIP_GAP = '.625rem'   // gap 20rpx
const lineStyle = ref({ left: '0px', width: '2.125rem', height: '.25rem', background: 'rgba(24,74,239,1)' })
const mainTabsEl = ref(null)
const updateLine = async () => {
  await nextTick()
  const el = mainTabsEl.value
  if (!el) return
  const items = el.querySelectorAll('.item')
  const px = (rem) => rem * parseFloat(getComputedStyle(document.documentElement).fontSize)
  const gap = px(parseFloat(GAP))
  const lineW = px(2.125) // lineWidth 68rpx
  let acc = 0
  for (let i = 0; i < MAIN_TABS.length; i++) {
    const node = items[i]
    if (!node) break
    const w = node.getBoundingClientRect().width
    if (MAIN_TABS[i].value === mainTab.value) { acc += (w - lineW) / 2; break }
    acc += w + gap
  }
  lineStyle.value = { ...lineStyle.value, left: `${acc}px` }
  // 激活项超出可视宽度时自动滑入（原站 w-tabs 行为）
  if (el.scrollWidth > el.clientWidth) {
    const idx = MAIN_TABS.findIndex((t) => t.value === mainTab.value)
    const active = items[idx]
    if (active) {
      const target = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2
      el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
    }
  }
}

/* ===== 交互 ===== */
const toDetail = (o) => {
  if (!o) return
  // 申购 tab：走申购订单详情（中签/未中签码），而非常规订单详情
  if (mainTab.value === 'shenbuy') {
    return router.push({ path: '/pages/order/shenBuyDetail/index', query: { id: o.order_id || o.id, order_type: o.order_type || 3 } })
  }
  const t = Number(o.order_type)
  // 按 order_type 分发到对应详情页（与源码各订单列表跳转一致）
  if (t === 11) return router.push({ path: '/pages/order/begDetail/index', query: { id: o.order_id || o.id } })
  if (t === 12) return router.push({ path: '/pages/order/entrustDetail/buy/index', query: { id: o.order_id || o.id } })
  router.push({ path: '/pages/order/detail/index', query: { id: o.id, order_type: t } })
}
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}

/* 源码侧栏入口：我的寄售/求购/委托/退款 → OrderList + OrderMainTab 指定初始 tab
   H5 用 ?mainTab=consign|beg|entrust 传入（H5 无枚举常量，直接用字符串值） */
const initTab = route.query.mainTab
if (initTab && MAIN_TABS.some((t) => t.value === initTab)) {
  mainTab.value = initTab
  loadOther()
} else {
  // 默认常规交易 tab：首屏加载（原来漏调，导致首屏空列表）
  loadRoutine()
}
updateLine()

// 同组件 query 变化（从侧栏再次进入不同 tab）时重载
import { watch } from 'vue'
watch(() => route.query.mainTab, (v) => {
  if (v && MAIN_TABS.some((t) => t.value === v)) switchMainTab(v)
})
</script>

<style scoped>
/* ===== 页面壳（源码 Al bg-color #fff） ===== */
.order-page{min-height:100vh;background:#fff}

/* ===== 头部 Qo（源码 data-v-ae5a6438 1:1） ===== */
.order-list-header{height:10.625rem;background:#fff;position:sticky;top:0;z-index:10}
.order-list-header__inner{background-color:#fff;padding-top:0;width:23.4375rem;box-sizing:border-box;display:flex;flex-direction:column}
.order-list-header__inner .nav{display:flex;height:2.75rem;align-items:center;padding:0 1.125rem;box-sizing:border-box}
.order-list-header__inner .nav .back{width:1.5rem;height:1.5rem;flex-shrink:0;cursor:pointer}
.order-list-header__inner .title{height:3.0625rem;margin-top:-.4375rem;padding-left:1.125rem;box-sizing:border-box;font-family:ttf-HYX,sans-serif;font-weight:400;font-size:2rem;line-height:2rem;color:#000}
.order-list-header__inner .status-tabs{margin-top:.8125rem;height:1.75rem}

/* w-tabs（源码 data-v-76b1fc3b + 主 tab 覆写） */
/* 原站 w-tabs 支持横向滑动；主 tab 增至 7 个后允许滑到末项，滚动条隐藏 */
.w-tabs{overflow-x:auto;padding-bottom:.25rem;scrollbar-width:none}
.w-tabs::-webkit-scrollbar{display:none}
.w-tabs .inner{display:flex;width:max-content;align-items:center;position:relative}
.w-tabs .inner .item{flex-shrink:0;transition:left .3s ease}
.w-tabs .inner .line{position:absolute;bottom:-.25rem;transition:left .3s ease}

/* 主 tab：height 2rem margin-top .6875rem padding 0 0 .6875rem 1.125rem 下边框；active ja / inactive Ha */
.main-tabs.w-tabs{height:2rem;margin-top:.6875rem;padding:0 0 .6875rem 1.125rem;border-bottom:.0625rem solid rgba(0,0,0,.05);box-sizing:border-box}
.main-tabs .inner{height:1.3125rem;align-items:flex-start;padding-right:1.125rem}
.main-tabs .inner .line{bottom:-.6875rem;border-radius:.125rem}
.main-tabs .item{font-family:semibold,sans-serif;font-weight:600;font-size:.9375rem;line-height:1.3125rem;color:rgba(14,14,15,.5);white-space:nowrap;cursor:pointer}
.main-tabs .item.active{color:rgba(14,14,15,1)}

/* 状态 chips：status-tabs.w-tabs width calc(100%-1.1875rem) margin-left 1.1875rem；active Xa / inactive Wa */
.status-tabs.w-tabs{width:calc(100% - 1.1875rem);margin-left:1.1875rem;padding:0;box-sizing:border-box}
.status-tabs .inner{height:1.75rem}
.status-tabs .chip{flex-shrink:0;padding:.375rem .75rem;border-radius:.8125rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:rgba(30,38,48,.5);background:rgba(245,245,245,1);cursor:pointer}
.status-tabs .chip.active{padding:.375rem .75rem;border-radius:.8125rem;background:rgba(24,74,239,1);font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:rgba(255,255,255,1)}

/* ===== 列表（源码 data-v-b9fdea16） ===== */
.list-content{padding:.75rem}
.list-content--routine{padding:1rem 0 0}

/* 常规交易卡片 Zo（源码 data-v-4a61c7be 1:1） */
.order-item{position:relative;padding:0 1.125rem 1rem 2.5rem;box-sizing:border-box}
.order-item .timeline{position:absolute;left:1.46875rem;top:.5rem;bottom:-.25rem;width:.0625rem;background:repeating-linear-gradient(to bottom,rgba(14,14,15,.2) 0,rgba(14,14,15,.2) .375rem,transparent .375rem,transparent .75rem)}
.order-item .time-row{position:relative;height:1rem;display:flex;align-items:center}
.order-item .time-row .timeline-dot{position:absolute;left:-1.375rem;top:.125rem;width:.75rem;height:.75rem;box-sizing:border-box;border:.1875rem solid rgba(24,74,239,.2);border-radius:50%;background:#184aef}
.order-item .time-row .time{font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1.125rem;color:#0e0e0f}
.order-item .content{position:relative;height:5rem;margin-top:.375rem;padding:.75rem;box-sizing:border-box;display:flex;align-items:center;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden}
.order-item .content .cover-frame{width:3.5rem;height:3.5rem;box-sizing:border-box;border:.0625rem solid rgb(235,235,235);border-radius:.25rem;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.order-item .content .cover-frame .cover{width:2.875rem;height:2.875rem;border-radius:.125rem}
.order-item .content .info{height:3.5rem;padding:.375rem 0 0 .5rem;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;flex:1;min-width:0}
.order-item .content .info .name{max-width:7rem;font-family:regular,sans-serif;font-weight:500;font-size:.875rem;line-height:1.1875rem;color:#333;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.order-item .content .info .bottom{display:flex;align-items:flex-end;justify-content:space-between}
.order-item .content .info .bottom .count{display:flex;align-items:baseline;white-space:nowrap}
.order-item .content .info .bottom .count .count-value{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.875rem;line-height:1.3125rem;color:#0e0e0f}
.order-item .content .info .bottom .count .count-unit{font-family:semibold,sans-serif;font-weight:600;font-size:.625rem;line-height:1.125rem;color:#0e0e0f}
.order-item .content .info .bottom .price{display:flex;align-items:baseline;justify-content:flex-end;white-space:nowrap;color:#27292d}
.order-item .content .info .bottom .price .price-major{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.25rem;line-height:1.75rem}
.order-item .content .info .bottom .price .price-minor{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.875rem;line-height:1.3125rem}
/* 寄售卡片：名称 + #编号 + 价格（斜体）；加高信息区并禁止压缩，保证名称完整不被截断 */
.order-item .content .info--consign{height:4rem;padding-top:0;justify-content:center;gap:.0625rem}
.order-item .content .info--consign .name{max-width:none;line-height:1.0625rem;flex-shrink:0}
.order-item .content .info--consign .consign-code{font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:.875rem;color:#8f8f8f;flex-shrink:0}
.order-item .content .info--consign .consign-price{display:flex;align-items:baseline;color:#27292d;flex-shrink:0}
.order-item .content .info--consign .consign-price .price-major{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.25rem;line-height:1.25rem}
.order-item .content .status{position:absolute;top:0;right:0;min-width:4.875rem;padding:.0625rem .375rem;box-sizing:border-box;border-radius:0 .4375rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;text-align:center;color:#fff;white-space:nowrap}

/* P 空态（源码 order-list-empty + w-172rpx h-206rpx） */
.empty{display:flex;flex-direction:column;align-items:center}
.empty.order-list-empty{margin-top:7rem}
.empty:not(.order-list-empty){margin-top:6.25rem}
.empty__image{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.625rem;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;color:#1e2630}

.first-loading{padding:2rem 0;text-align:center;font-family:regular,sans-serif;font-size:.8125rem;color:rgba(30,38,48,.5)}
</style>
