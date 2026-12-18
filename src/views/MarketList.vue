<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 市场挂单列表页
 * 源码 pages/market/list/index（组件 Kr，scope data-v-71abc849）
 * 入口：交易行选中藏品 → navigateTo MarketList {id, model}
 * 真实接口（tl.market.* / tl.notice.*）：
 *  - 商品详情 POST /market/market/marketGoodsDetail {id,type}（type: 1盲盒/2数藏）
 *  - 寄售列表 POST /market/market/getMarketGoodsListByGoodsId {id,type,page,sort,order}
 *  - 求购列表 POST /market/trade/begBuyList {collection_id,page,sort}
 *  - 委托列表 POST /market/trade/entrustList {collection_id}
 *  - 相关公告 GET  /index/affichelist {search,page,list_rows}
 *  - 点赞 POST /user_collection/user_collection/addlike|dellike {types,id}
 *  - 快捷下单 POST /order/pay/fastOrderNew（第三方支付，H5 不接）
 * 默认走 mock（src/mock/market.js，按 id 取活动市场藏品详情+挂单），带 ?real=1 才走真实接口。
 */
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import {
  getMarketDetail, getConsignmentList, getBegList, getEntrustList, marketNotices,
  getKLineData, getTradingInformation
} from '../mock/market'
import KlineChart from '../components/KlineChart.vue'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
// 本地 /img/ 直接返回，避免拼原站 CDN 破图
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')
// 默认走 mock（活动市场数据），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')

const state = reactive({
  loading: true,
  mainTab: 'market',          // market | notice | detail | kline
  subType: 'consignment',     // consignment 寄售 | buy 求购 | entrusted 委托
  info: null,
  period: 'day',              // K线周期 day | week | month
  sort: 'price', order: 'asc',
  entrustList: [], begList: [], contractList: [], noticeList: [],
  begBuyInfo: {},
  entrustStatus: 'normal', begStatus: 'normal', contractStatus: 'normal', noticeStatus: 'normal',
  showBatch: false, showFastOrder: false, fastPayWay: ''
})

const priceFmt = (e) => {
  if (e == null || e === '') return '--'
  const n = Number(e)
  if (!Number.isFinite(n)) return String(e)
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '')
}
const locked = (it) => it.status != null && Number(it.status) !== 1
const payIcon = (w) => ({ huifu: '/img/icon/hui.png' }[w])

// 主/子 tab（在"相关公告"边上加"交易详情"与"K线走势"）
const mainTabs = [
  { type: 'market', name: '挂单列表' },
  { type: 'notice', name: '相关公告' },
  { type: 'detail', name: '交易详情' },
  { type: 'kline', name: 'K线走势' }
]
const PERIODS = [{ key: 'day', label: '日K' }, { key: 'week', label: '周K' }, { key: 'month', label: '月K' }]
// K线 / 交易详情数据：页面级 mock，按商品 id 派生（零原站依赖）
const candles = computed(() => getKLineData(state.queryId || 6001, state.period))
const tradeData = computed(() => getTradingInformation(state.queryId || 6001, 1))
const tradeInfo = computed(() => ({ price: tradeData.value.current_price, volume: tradeData.value.today_volume, turnover: tradeData.value.today_turnover }))
const cleanNum = (e) => { const n = Number(e); return Number.isInteger(n) ? n : parseFloat(n.toPrecision(15)) }
const subTabs = [
  { type: 'consignment', name: '寄售' },
  { type: 'buy', name: '求购' },
  { type: 'entrusted', name: '委托' }
]
const sortItems = [
  { title: '价格', key: 'price', defaultOrder: 'asc' },
  { title: '编号', key: 'collection_code', defaultOrder: 'desc' }
]
const tabLocked = (type) => {
  if (!state.info) return false
  if (type === 'buy') return String(state.info.is_buy) !== '1'
  if (type === 'entrusted') return String(state.info.entrust_status) !== '1'
  return false
}

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* token 拿不到时接口提示登录 */ }
}

const req = async (path, data, method = 'POST') => {
  const opt = { method, headers: { token: token.value } }
  if (method === 'POST') {
    opt.headers['Content-Type'] = 'application/json'
    opt.body = JSON.stringify(data)
  }
  let url = API + path
  if (method === 'GET' && data && Object.keys(data).length) {
    url += '?' + new URLSearchParams(data).toString()
  }
  return fetch(url, opt).then((x) => x.json())
}

const loadInfo = async () => {
  const model = Number(route.query.model || 2)
  state.loading = true
  try {
    if (useMock.value) {
      state.info = getMarketDetail(state.queryId, model)
    } else {
      const r = await req('/market/market/marketGoodsDetail', { id: state.queryId, type: model })
      if (r.code === 1 && r.data) {
        state.info = r.data
        state.info.goods_type = model
        if (tabLocked(state.subType)) state.subType = 'consignment'
      } else {
        showToast({ message: r.msg || '商品不存在', icon: 'none' })
      }
    }
  } finally { state.loading = false }
}

const loadConsignment = async (page) => {
  if (['loading', 'noMore', 'empty'].includes(state.entrustStatus)) return
  state.entrustStatus = 'loading'
  try {
    let list = []
    if (useMock.value) {
      list = getConsignmentList(state.queryId, state.sort, state.order)
    } else {
      const r = await req('/market/market/getMarketGoodsListByGoodsId', {
        id: state.queryId, type: Number(route.query.model || 2), page,
        sort: state.sort, order: state.order
      })
      list = r.data?.list || []
    }
    if (page === 1) state.entrustList = []
    state.entrustList = [...state.entrustList, ...list]
    state.entrustStatus = list.length ? 'normal' : (page === 1 ? 'empty' : 'noMore')
  } catch (e) { state.entrustStatus = 'empty' }
}
const loadBeg = async (page) => {
  if (['loading', 'noMore', 'empty'].includes(state.begStatus)) return
  state.begStatus = 'loading'
  try {
    let list = []
    if (useMock.value) {
      list = getBegList(state.queryId)
    } else {
      const r = await req('/market/trade/begBuyList', { collection_id: state.queryId, page, sort: state.order })
      list = r.data?.data || []
    }
    if (page === 1) state.begList = []
    state.begList = [...state.begList, ...list]
    state.begStatus = list.length ? 'normal' : (page === 1 ? 'empty' : 'noMore')
  } catch (e) { state.begStatus = 'empty' }
}
const loadEntrusted = async () => {
  if (['loading', 'empty'].includes(state.contractStatus)) return
  state.contractStatus = 'loading'
  try {
    let data = { data: [], total: 0, total_price: 0, total_number: 0 }
    if (useMock.value) {
      data = getEntrustList(state.queryId)
    } else {
      const r = await req('/market/trade/entrustList', { collection_id: state.queryId })
      data = r.data || {}
    }
    state.contractList = data.data || []
    state.begBuyInfo = { total_price: data.total_price, total_number: data.total_number }
    state.contractStatus = state.contractList.length ? 'normal' : 'empty'
  } catch (e) { state.contractStatus = 'empty' }
}
const loadNotice = async (page) => {
  if (['loading', 'noMore', 'empty'].includes(state.noticeStatus)) return
  state.noticeStatus = 'loading'
  try {
    let list = []
    if (useMock.value) {
      list = [...marketNotices]
    } else {
      const r = await req('/index/affichelist', { search: state.info?.name || '', page, list_rows: 20 }, 'GET')
      list = r.data?.data || []
    }
    if (page === 1) state.noticeList = []
    state.noticeList = [...state.noticeList, ...list]
    state.noticeStatus = 'normal'
    if (list.length < 20) state.noticeStatus = page === 1 && !list.length ? 'empty' : 'noMore'
  } catch (e) { state.noticeStatus = 'empty' }
}

const reload = () => {
  if (state.mainTab === 'market') {
    if (state.subType === 'consignment') { state.entrustStatus = 'normal'; loadConsignment(1) }
    else if (state.subType === 'buy') { state.begStatus = 'normal'; loadBeg(1) }
    else { state.contractStatus = 'normal'; loadEntrusted() }
  } else if (state.mainTab === 'notice') { state.noticeStatus = 'normal'; loadNotice(1) }
  // detail / kline 走 computed，无需加载
}
const switchMain = (t) => { state.mainTab = t; reload() }
const switchSub = (t) => {
  if (tabLocked(t)) {
    showToast({ message: `当前藏品暂不支持${t === 'buy' ? '求购' : '委托'}`, icon: 'none' })
    return
  }
  state.subType = t; reload()
}
const toggleSort = (it) => {
  if (state.subType !== 'consignment' || state.entrustStatus === 'loading') return
  if (it.key === state.sort) state.order = state.order === 'asc' ? 'desc' : 'asc'
  else { state.sort = it.key; state.order = it.defaultOrder }
  reload()
}
const onFavorite = async () => {
  if (!state.info) return
  const wasLike = state.info.is_like > 0
  if (useMock.value) { state.info.is_like = wasLike ? 0 : 1; return }
  try {
    const r = await req(wasLike ? '/user_collection/user_collection/dellike' : '/user_collection/user_collection/addlike',
      { types: state.info.goods_type, id: state.info.id })
    showToast({ message: r.msg, icon: 'none' })
    state.info.is_like = wasLike ? 0 : 1
  } catch (e) {}
}
const openDetail = () => {
  // 挂单/委托行属于当前藏品，跳详情必须传当前藏品 id（state.queryId），
  // 不能传行记录 id（如 600203），否则详情页查不到 → fallback 到 marketList[0] 显示成别的藏品。
  const name = Number(route.query.model || 2) === 1 ? 'MarketBoxDetail' : 'MarketCollectionDetail'
  router.push({ path: name === 'MarketBoxDetail' ? '/pages/market/detail/box/index' : '/pages/market/detail/collection/index', query: { id: String(state.queryId) } })
}
const sellToBeg = (it) => {
  if (Number(it.order_status) === 7) return showToast({ message: '正在交易中...', icon: 'none' })
  if (!state.info || state.info.has_num <= 0) return showToast({ message: '当前未持有该藏品', icon: 'none' })
  router.push({ path: '/pages/market/sellToBeg/index', query: {
    id: String(state.info.id), model: String(route.query.model || 2), beg: encodeURIComponent(JSON.stringify(it))
  } })
}
const goNotice = (id) => router.push({ path: '/pages/notice/detail/index', query: { id: String(id) } })
// 底部按钮入口：求购 / 委托表单页（与批量购买同一位置，按子 tab 切换）
const goBeg = () => router.push({ path: '/pages/market/beg/index', query: {
  id: String(state.queryId), model: String(route.query.model || 2)
} })
const goEntrust = () => router.push({ path: '/pages/market/entrustBuy/index', query: {
  id: String(state.queryId), model: String(route.query.model || 2)
} })
const fmtTime = (t) => {
  if (!t) return ''
  const n = Number(t)
  return new Date((n > 1e12 ? Math.floor(n / 1000) : n) * 1000).toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
}

state.queryId = Number(route.query.id || 0)
onMounted(async () => {
  await ensureToken()
  if (!state.queryId) {
    showToast({ message: '参数错误', icon: 'none' })
    setTimeout(() => router.back(), 1200)
    return
  }
  await loadInfo()
  reload()
})
</script>

<template>
  <div class="market-page">
    <!-- 顶部收藏 + 藏品卡 -->
    <div class="market-header">
      <div class="header-bar">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()">
        <img class="market-header__favorite" :src="state.info?.is_like > 0 ? '/img/market/market-favorite-active.png' : '/img/market/market-favorite-inactive.png'" @click="onFavorite">
      </div>
      <div v-if="state.info" class="market-product">
        <img class="market-product__cover" :src="imgUrl(state.info.listimg || state.info.main_image)" alt="">
        <div class="market-product__content">
          <div class="market-product__name">{{ state.info.name }}</div>
          <div class="market-product__divider"></div>
          <div class="market-product__stats">
            <div class="market-product__stat">
              <div class="market-product__label">发行数量</div>
              <div class="market-product__value"><text class="market-product__number">{{ state.info.total_num }}</text><text class="market-product__unit">份</text></div>
            </div>
            <div v-if="state.info.flux" class="market-product__stat">
              <div class="market-product__label">流通数量</div>
              <div class="market-product__value"><text class="market-product__number">{{ state.info.flux }}</text><text class="market-product__unit">份</text></div>
            </div>
          </div>
        </div>
      </div>
      <!-- 主 tab -->
      <div class="market-main-tabs">
        <button v-for="t in mainTabs" :key="t.type" class="market-main-tabs__item"
          :class="{ 'market-main-tabs__item--active': state.mainTab === t.type }" @click="switchMain(t.type)">{{ t.name }}</button>
      </div>
      <!-- 子 tab + 排序 -->
      <div v-if="state.mainTab === 'market'" class="market-filter">
        <div class="market-sub-tabs">
          <button v-for="t in subTabs" :key="t.type" class="market-sub-tabs__item"
            :class="{ 'market-sub-tabs__item--active': state.subType === t.type }" @click="switchSub(t.type)">
            <text>{{ t.name }}</text>
            <img v-if="tabLocked(t.type)" class="market-sub-tabs__lock" src="/img/market-list/beg-lock.png" alt="锁">
          </button>
        </div>
        <div v-if="state.subType === 'consignment'" class="market-sort">
          <button v-for="s in sortItems" :key="s.key" class="market-sort__item"
            :class="{ 'market-sort__item--active': state.sort === s.key }" @click="toggleSort(s)">
            <text>{{ s.title }}</text>
            <div class="sort-arrows">
              <img :src="'/img/market-list/sort-up.png'" :class="{ inactive: state.sort !== s.key || state.order !== 'asc' }" alt="">
              <img :src="'/img/market-list/sort-down.png'" :class="{ 'down-active': state.sort === s.key && state.order === 'desc', inactive: state.sort !== s.key || state.order !== 'desc' }" alt="">
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- 内容 -->
    <div class="market-content">
      <!-- 寄售 -->
      <div v-if="state.mainTab === 'market' && state.subType === 'consignment'" class="market-list">
        <div v-for="it in state.entrustList" :key="it.id" class="listing-row" :class="{ 'listing-row--locked': locked(it) }" @click="openDetail()">
          <div class="listing-row__product">
            <div class="listing-row__title">
              <text class="listing-row__name">{{ state.info?.name }}</text>
              <div v-if="locked(it)" class="listing-row__lock-tag"><img src="/img/market-list/row-lock.png" alt=""><text>锁定中</text></div>
            </div>
            <text v-if="it.collection_code != null && it.collection_code !== ''" class="listing-row__code">#{{ it.collection_code }}</text>
          </div>
          <div class="listing-row__payment">
            <div class="listing-row__price"><text>¥ </text><text>{{ it.price }}</text></div>
            <div class="wallet-info"><text>支付钱包：</text><img v-for="(icon, idx) in (it.income_type ? it.income_type.map(x => payIcon(x)).filter(Boolean) : [])" :key="idx" class="wallet-icon" :src="icon" alt=""></div>
          </div>
          <img class="listing-row__arrow" src="/img/market-list/notice-arrow.png" alt="">
        </div>
        <div v-if="state.entrustStatus === 'empty'" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无寄售数据</div></div>
      </div>

      <!-- 求购 -->
      <div v-else-if="state.mainTab === 'market' && state.subType === 'buy'" class="market-list">
        <div v-for="it in state.begList" :key="it.id" class="listing-row listing-row--beg" @click="sellToBeg(it)">
          <div class="listing-row__product">
            <text class="listing-row__name">{{ (state.info?.name) || it.goods_name }}</text>
            <div class="listing-row__quantity">求购数量：{{ it.number }}份<text v-if="it.is_sold == 0" class="listing-row__mine">我的</text></div>
          </div>
          <div class="listing-row__payment">
            <div class="listing-row__price"><text>¥ </text><text>{{ priceFmt(it.price) }}</text></div>
            <div class="wallet-info"><text>支付钱包：</text><img v-if="payIcon(it.pay_way)" class="wallet-icon" :src="payIcon(it.pay_way)" alt="">
              <text v-if="Number(it.order_status) === 7" class="listing-row__status">交易中</text></div>
          </div>
          <img class="listing-row__arrow" src="/img/market-list/notice-arrow.png" alt="">
        </div>
        <div v-if="state.begStatus === 'empty'" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无求购数据</div></div>
      </div>

      <!-- 委托 -->
      <div v-else-if="state.mainTab === 'market' && state.subType === 'entrusted'" class="market-list">
        <div class="market-summary"><div>委托总笔数：<text>{{ state.begBuyInfo.total_number ?? '--' }}</text></div><div>委托总金额：<text>¥{{ priceFmt(state.begBuyInfo.total_price) }}</text></div></div>
        <div v-for="(it, i) in state.contractList" :key="i" class="entrust-row">
          <div class="entrust-row__value"><text class="entrust-row__label">价格</text><text class="entrust-row__amount">¥{{ priceFmt(it.price) }}</text></div>
          <div class="entrust-row__value entrust-row__value--quantity"><text class="entrust-row__label">数量</text><text class="entrust-row__amount">{{ it.count ?? '--' }} 份</text></div>
        </div>
        <div v-if="state.contractStatus === 'empty'" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无委托数据</div></div>
      </div>

      <!-- 相关公告 -->
      <div v-else-if="state.mainTab === 'notice'" class="notice-list">
        <div v-for="it in state.noticeList" :key="it.id" class="notice-item" @click="goNotice(it.id)">
          <img class="notice-item__bell" src="/img/notice/notice-bell.png" alt="">
          <div class="notice-item__body">
            <div class="notice-item__header"><text class="notice-item__time">{{ fmtTime(it.createtime) }}</text><text class="notice-item__type">{{ it.affiche_type || it.affiche_name || '公告' }}</text></div>
            <div class="notice-item__title">{{ it.title }}</div>
            <div class="notice-item__description">{{ it.describe }}</div>
            <div v-if="it.collections?.length" class="notice-related">
              <text class="notice-related__label">相关藏品：</text>
              <img v-for="c in it.collections.slice(0,3)" :key="c.id" class="notice-related__image" :src="imgUrl(c.listimg || c.main_image)" alt="">
            </div>
          </div>
        </div>
        <div v-if="state.noticeStatus === 'empty'" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无公告</div></div>
      </div>

      <!-- 交易详情：摘要 + 成交流水 -->
      <div v-else-if="state.mainTab === 'detail'" class="detail-pane">
        <div class="trade-summary">
          <div class="trade-summary__item"><div class="trade-summary__label">近期交易价</div><div class="trade-summary__value">¥{{ cleanNum(tradeInfo.price) }}</div></div>
          <div class="trade-summary__item"><div class="trade-summary__label">今日成交量</div><div class="trade-summary__value">{{ tradeInfo.volume }}</div></div>
          <div class="trade-summary__item"><div class="trade-summary__label">今日成交额</div><div class="trade-summary__value">¥{{ cleanNum(tradeInfo.turnover) }}</div></div>
        </div>
        <div v-for="it in tradeData.list" :key="it.id" class="trade-row">
          <div class="trade-row__info"><div class="trade-row__name">{{ state.info?.name || '藏品' }}#{{ it.collection_code || '-' }}</div><div class="trade-row__time">{{ fmtTime(it.time) }}</div></div>
          <div class="trade-row__price"><text class="trade-row__unit">¥</text>{{ cleanNum(it.price) }}</div>
        </div>
      </div>

      <!-- K线走势 -->
      <div v-else-if="state.mainTab === 'kline'" class="kline-pane">
        <div class="kline-head">
          <div class="kline-head__price">¥{{ cleanNum(tradeInfo.price) }}</div>
          <div class="kline-head__sub">近期成交价 · {{ tradeInfo.volume }} 手成交</div>
        </div>
        <div class="period-bar">
          <div v-for="p in PERIODS" :key="p.key" class="period-bar__item"
            :class="{ 'period-bar__item--active': state.period === p.key }" @click="state.period = p.key">{{ p.label }}</div>
        </div>
        <KlineChart :candles="candles" :period="state.period" />
        <div class="kline-tip">蜡烛图展示近期价格走势，红涨绿跌；拖动查看每日详情</div>
      </div>
    </div>

    <!-- 底部操作按钮（按子 tab 切换：寄售=批量购买 / 求购=发布求购 / 委托=立即委托） -->
    <div v-if="state.mainTab === 'market'" class="consignment-footer">
      <button v-if="state.subType === 'consignment'" class="block-btn" @click="state.showBatch = true">批量购买</button>
      <button v-else-if="state.subType === 'buy'" class="block-btn" @click="goBeg">发布求购</button>
      <button v-else class="block-btn" @click="goEntrust">立即委托</button>
    </div>

    <!-- 批量购买弹窗（简版，选编号） -->
    <div v-if="state.showBatch" class="mask" @click.self="state.showBatch = false">
      <div class="batch-pop">
        <div class="batch-pop__title">批量购买</div>
        <div class="batch-pop__tip">选择寄售挂单后批量下单（第三方支付 H5 暂未接入）</div>
        <div v-for="it in state.entrustList" :key="it.id" class="batch-pop__row"><text>#{{ it.collection_code }}</text><text>¥{{ it.price }}</text></div>
        <button class="block-btn" @click="state.showBatch = false">关闭</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.market-page{min-height:100vh;background:#fff;padding-bottom:calc(5.5rem + env(safe-area-inset-bottom))}
.market-header{background:#fff}
.header-bar{display:flex;align-items:center;justify-content:space-between;height:2.75rem;padding-inline:.75rem;box-sizing:border-box}
.back-btn{width:1rem;height:1rem}
.market-header__favorite{width:1.625rem;height:1.625rem;cursor:pointer}
.market-product{width:21.4375rem;max-width:100%;height:6.75rem;margin:.3125rem 1rem 0;padding:.5rem;box-sizing:border-box;display:flex;background-image:url('/img/assets/sell-product-card-bg.png');background-repeat:no-repeat;background-position:center;background-size:100% 100%}
.market-product__cover{width:5.75rem;height:5.75rem;border-radius:.25rem;flex-shrink:0}
.market-product__content{width:14.0625rem;height:5.75rem;margin-left:.5rem;padding:.25rem 0;box-sizing:border-box;display:flex;flex-direction:column}
.market-product__name{height:1.25rem;overflow:hidden;font-family:ttf-HYX,semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#111;white-space:nowrap;text-overflow:ellipsis}
.market-product__divider{height:.0625rem;margin-top:.5rem;background:rgba(0,0,0,.05)}
.market-product__stats{margin-top:.4375rem;display:grid;grid-template-columns:7.5rem 1fr}
.market-product__label{font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.125rem;color:rgba(0,0,0,.5)}
.market-product__value{height:1.6875rem;display:flex;align-items:flex-end;color:#0e0e0f;white-space:nowrap}
.market-product__number{font-family:ttf-HYX,sans-serif;font-size:1.125rem;font-weight:400;line-height:1.5625rem}
.market-product__unit{margin-left:.0625rem;padding-bottom:.1875rem;font-family:semibold,sans-serif;font-size:.625rem;font-weight:600;line-height:.875rem}
.market-main-tabs{height:2.75rem;padding:.75rem 1.125rem 0;display:flex;align-items:flex-start;gap:1.625rem;box-sizing:border-box;border-bottom:.03125rem solid rgba(8,17,49,.05)}
.market-main-tabs__item{position:relative;flex:none;width:3.5rem;height:2rem;padding:0 0 .75rem;border:0;background:transparent;box-sizing:border-box;font-family:'PingFang SC',sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;color:rgba(0,0,0,.5);white-space:nowrap;cursor:pointer}
.market-main-tabs__item--active{color:#000}
.market-main-tabs__item--active:before{content:"";position:absolute;left:.875rem;bottom:0;width:1.75rem;height:.1875rem;border-radius:.125rem;background:#1b52f8}
.market-filter{height:1.75rem;margin:.5rem 1rem 0;display:flex;align-items:center;justify-content:space-between}
.market-sub-tabs{display:flex;align-items:center;padding:.125rem;border-radius:.875rem;background:#f5f5f5}
.market-sub-tabs__item{display:flex;align-items:center;justify-content:center;flex:none;min-width:2.625rem;height:1.5rem;padding:0 .5625rem;border:0;border-radius:.75rem;box-sizing:border-box;background:transparent;font-family:'PingFang SC',sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;color:rgba(0,0,0,.5);cursor:pointer}
.market-sub-tabs__item--active{background:#fff;color:#1b52f8;font-weight:600}
.market-sub-tabs__lock{width:.44499rem;height:.53665rem;margin-left:.25rem}
.market-sort{display:flex;gap:1.25rem}
.market-sort__item{display:flex;align-items:center;border:0;background:transparent;font-family:'PingFang SC',sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;color:rgba(23,23,25,.5);white-space:nowrap;cursor:pointer}
.market-sort__item--active{color:#171719}
.sort-arrows{display:flex;flex-direction:column;gap:.0625rem;width:.375rem;margin-left:.25rem}
.sort-arrows img{width:.375rem;height:.25rem}
.sort-arrows .inactive{opacity:.5}
.sort-arrows .down-active{transform:rotate(180deg)}
.market-content{padding:0 1rem;box-sizing:border-box;background:#fff}
.market-list{padding:1.25rem 0}
.listing-row{display:flex;align-items:flex-start;min-height:2.8125rem}
.listing-row+.listing-row{margin-top:1.625rem}
.listing-row__product{display:flex;flex:1;flex-direction:column;min-width:0}
.listing-row__title{display:flex;align-items:center;height:1.25rem}
.listing-row__name,.listing-row__code{display:block;min-width:0;overflow:hidden;color:#14151a;font-family:'PingFang SC',sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;text-overflow:ellipsis;white-space:nowrap}
.listing-row__code{margin-top:.3125rem}
.listing-row__lock-tag{display:flex;align-items:center;justify-content:center;flex:none;height:.875rem;margin-left:.25rem;padding:0 .1875rem 0 .25rem;border-radius:.125rem;background:#1b52f8;color:#fff;font-family:'PingFang SC',sans-serif;font-size:.5625rem;line-height:.8125rem}
.listing-row__lock-tag img{width:.44499rem;height:.53665rem;margin-right:.125rem}
.listing-row--locked .listing-row__name,.listing-row--locked .listing-row__code,.listing-row--locked .listing-row__price{opacity:.5}
.listing-row__payment{display:flex;flex:none;flex-direction:column;align-items:flex-end;max-width:42%;margin-left:.5rem}
.listing-row__price{display:flex;justify-content:flex-end;max-width:100%;color:#000;font-family:DINPro,'PingFang SC',sans-serif;font-size:1rem;font-weight:700;line-height:1.3125rem}
/* 箭头：按原站截图实测 7x11.7px（工程原为 14x14 容器，图形被拉伸放大一倍） */
.listing-row__arrow{flex:none;width:.4375rem;height:.75rem;margin:.8125rem .2rem 0 .875rem;opacity:.5}
.listing-row--beg{min-height:2.5rem}
.listing-row__quantity{display:flex;align-items:center;flex-wrap:wrap;gap:.25rem;margin-top:.375rem;font-family:'PingFang SC',sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;color:rgba(20,21,26,.6)}
.listing-row__status{color:rgba(0,0,0,.5);font-family:'PingFang SC',sans-serif;font-size:.625rem;line-height:.875rem}
.listing-row__mine{padding:0 .25rem;border-radius:.125rem;background:#1b52f8;color:#fff;font-size:.5rem;line-height:.6875rem}
.wallet-info{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:.125rem;margin-top:.4375rem;color:rgba(0,0,0,.5);font-family:'PingFang SC',sans-serif;font-size:.625rem;line-height:.875rem}
.wallet-icon{width:.75rem;height:.75rem;flex:none;display:block}
.market-summary{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:.375rem .75rem;min-height:2.5rem;padding:.625rem .75rem;border-radius:.5rem;box-sizing:border-box;background:#f6f6f6;color:#666;font-family:'PingFang SC',sans-serif;font-size:.75rem;line-height:1.0625rem}
.market-summary text{color:#14151a;font-family:DINPro,'PingFang SC',sans-serif;font-weight:700}
.entrust-row{display:flex;align-items:center;justify-content:space-between;gap:.625rem;min-height:3.5rem;border-bottom:.0625rem solid #f5f8fb;box-sizing:border-box}
.entrust-row__value{display:flex;align-items:center;min-width:0}
.entrust-row__value--quantity{justify-content:flex-end}
.entrust-row__label{flex:none;color:#666;font-family:'PingFang SC',sans-serif;font-size:.75rem;line-height:1.0625rem}
.entrust-row__amount{margin-left:.375rem;color:#000;font-family:DINPro,'PingFang SC',sans-serif;font-size:.9375rem;font-weight:700;line-height:1.3125rem}
.notice-list{padding-top:.875rem}
.notice-item{display:flex;align-items:flex-start;margin-bottom:1.875rem}
.notice-item__bell{width:1.75rem;height:1.75rem;margin-left:.125rem;flex-shrink:0}
.notice-item__body{min-width:0;margin-left:.5rem;flex:1}
.notice-item__header{height:1.125rem;display:flex;align-items:center;justify-content:space-between}
.notice-item__time{font-family:semibold,sans-serif;font-size:.75rem;font-weight:600;line-height:.9375rem;color:rgba(14,14,15,.5)}
.notice-item__type{max-width:3.5rem;height:1.125rem;padding:0 .25rem;box-sizing:border-box;overflow:hidden;border-radius:.1875rem;background:#f4f6f6;font-family:regular,sans-serif;font-size:.6875rem;line-height:1.125rem;color:#0e0e0f;text-align:center;white-space:nowrap}
.notice-item__title{margin-top:.375rem;display:-webkit-box;overflow:hidden;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.5rem;color:#0e0e0f;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.notice-item__description{margin-top:.25rem;display:-webkit-box;overflow:hidden;font-family:regular,sans-serif;font-size:.75rem;line-height:1.25rem;color:rgba(14,14,15,.5);-webkit-line-clamp:2;-webkit-box-orient:vertical}
.notice-related{height:1.75rem;margin-top:.4375rem;padding:0 .5rem;box-sizing:border-box;display:flex;align-items:center;border-radius:.25rem;background:#f4f6f6}
.notice-related__label{margin-right:.125rem;font-family:regular,sans-serif;font-size:.625rem;line-height:.9375rem;color:#0e0e0f}
.notice-related__image{width:1.375rem;height:1.375rem;margin-left:.125rem;border-radius:.125rem}
.consignment-footer{position:fixed;bottom:0;left:0;width:100vw;padding:.625rem 1rem;box-sizing:border-box;background:#fff;border-top:.0625rem solid #f5f8fb;padding-bottom:calc(.625rem + env(safe-area-inset-bottom))}
.block-btn{display:flex;align-items:center;justify-content:center;width:100%;height:3.125rem;border:0;border-radius:.625rem;background:#1b52f8;font-family:'PingFang SC',sans-serif;font-size:1rem;font-weight:600;color:#fff;cursor:pointer}
.empty{display:flex;align-items:center;flex-direction:column;padding-top:5rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f;font-family:'PingFang SC',sans-serif}
.mask{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.4);display:flex;align-items:flex-end}
.batch-pop{width:100vw;background:#f3f2ed;border-radius:.75rem .75rem 0 0;padding:1rem;box-sizing:border-box;max-height:80vh;overflow:auto}
.batch-pop__title{font-size:1.125rem;font-weight:600;color:#1a1a1a}
.batch-pop__tip{margin-top:.375rem;font-size:.75rem;color:#999}
.batch-pop__row{display:flex;justify-content:space-between;margin-top:.625rem;padding:.625rem;background:#fff;border-radius:.375rem;font-size:.8125rem;color:#333}
.batch-pop .block-btn{margin-top:1rem}
/* 交易详情 / K线走势 tab */
.detail-pane{padding:.875rem 0}
.trade-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.trade-summary__item{height:4.6875rem;padding:.875rem .5rem .5625rem;box-sizing:border-box;border-radius:.5rem;background:#f4f6f6}
.trade-summary__label{font-family:'PingFang SC',sans-serif;font-size:.75rem;color:rgba(0,0,0,.5);white-space:nowrap}
.trade-summary__value{margin-top:.0625rem;overflow:hidden;font-family:HYXingHeJianDui;font-size:1.1875rem;font-weight:400;line-height:1.8125rem;color:#333;white-space:nowrap;text-overflow:ellipsis}
.trade-row{min-height:4.1875rem;display:flex;align-items:center;justify-content:space-between;border-bottom:.0625rem solid rgba(8,17,49,.05)}
.trade-row__info{min-width:0;padding-right:.5rem}
.trade-row__name{overflow:hidden;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#000;white-space:nowrap;text-overflow:ellipsis}
.trade-row__time{margin-top:.125rem;font-size:.75rem;color:rgba(0,0,0,.5)}
.trade-row__price{font-family:DINPro,'PingFang SC',sans-serif;font-weight:700;font-size:1.0625rem;color:#000;white-space:nowrap}
.trade-row__unit{font-size:.6875rem}
.kline-pane{padding:.5rem 0 1rem}
.kline-head__price{font-family:HYXingHeJianDui;font-size:2rem;font-weight:400;line-height:2.375rem;color:#ea3d3d}
.kline-head__sub{margin-top:.0625rem;font-size:.6875rem;color:rgba(0,0,0,.45)}
.period-bar{display:flex;gap:1rem;padding:.25rem 0 .5rem;border-bottom:.0625rem solid rgba(8,17,49,.05)}
.period-bar__item{position:relative;padding:.25rem .125rem;font-size:.8125rem;color:rgba(0,0,0,.5)}
.period-bar__item--active{color:#1b52f8;font-weight:600}
.period-bar__item--active:after{content:"";position:absolute;left:0;right:0;bottom:-.0625rem;height:.125rem;border-radius:.0625rem;background:#1b52f8}
.kline-tip{margin-top:.25rem;font-size:.625rem;color:rgba(0,0,0,.4);text-align:center}
</style>
