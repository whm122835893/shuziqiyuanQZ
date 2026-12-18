/**
 * 活动市场 mock 数据源（复刻工程 · 零原站依赖）
 * ------------------------------------------------------------------
 * 对应原站 pages/tabbar/market/index（组件 bt）：
 *  - 顶部两个 tab：我的关注(series_id=-2) / 活动市场(series_id=0)
 *  - 系列胶囊： Ce 接口同批返回，字段 series_id / series_name / is_tui(推荐)
 *  - Top10 榜单：Ce 返回的 top_10，行卡片 market-ranking-card
 *  - 市场列表：Ce 返回 data，行卡片 market-row-card（variant=table）
 *    字段对齐源码：name/meta(发行流通) / min_price(地板价) / sale_count(成交量) / is_like(收藏)
 * 图片全部用本地 /img/...，列表卡片图复用两张藏品图（原站榜单/列表卡片均为数藏封面）。
 */

const IMG_MONKEY = '/img/collections/collection-b.jpg' // 神猴降世·烈焰（火焰猴）
const IMG_CARD = '/img/collections/collection-a.jpg'   // 数字权益典藏卡（蓝色 DO+）

const NOW = Math.floor(Date.now() / 1000)

/* ===== 系列（胶囊横滑，is_tui=1 显示"推荐"红角标）===== */
export const seriesList = [
  { series_id: 1, series_name: '神猴降世', is_tui: 1 },
  { series_id: 2, series_name: '数字权益', is_tui: 0 },
  { series_id: 3, series_name: 'DO+ 会员', is_tui: 1 },
  { series_id: 4, series_name: '创世纪念', is_tui: 0 },
  { series_id: 5, series_name: '生肖典藏', is_tui: 0 }
]

/* ===== 市场列表藏品（行卡片，字段对齐源码 market-row-card）===== */
const mk = (id, name, image, seriesId, seriesName, code, minPrice, saleCount, total, circulation, isLike, trend, isRetired = 0) => ({
  id,
  name,
  title: name,
  image,
  main_image: image,
  cover: image,
  series_id: seriesId,
  series_name: seriesName,
  collection_code: code,
  // 行卡片展示
  min_price: minPrice,          // 地板价
  sale_count: saleCount,        // 成交量
  meta: `发行 ${total} · 流通 ${circulation}`,  // 发行流通副标题
  circulation,
  total_num: total,
  has_num: circulation,
  is_like: isLike,              // 是否已收藏（我的关注 tab 依据）
  is_retired: isRetired,         // 是否已退市（1=退市，列表名后显示"已退市"标、地板价显示"—"）
  goods_type: 2,
  price: minPrice,
  create_time: NOW - id * 3600,
  // 榜单走势（简易折线点，0-1）
  trend: trend || [0.3, 0.45, 0.4, 0.6, 0.55, 0.75, 0.7, 0.9]
})

export const marketList = [
  mk(6001, '神猴降世·烈焰典藏', IMG_MONKEY, 1, '神猴降世', '000861', '9.90', 1286, 30000, 12480, 1, [0.2, 0.35, 0.3, 0.5, 0.45, 0.62, 0.7, 0.88]),
  mk(6002, '数字权益典藏卡·DO+', IMG_CARD, 2, '数字权益', '001024', '19.90', 968, 5000, 3210, 0, [0.5, 0.48, 0.6, 0.55, 0.7, 0.68, 0.8, 0.82]),
  mk(6003, '神猴降世·觉醒典藏', IMG_MONKEY, 1, '神猴降世', '002156', '88.00', 452, 1000, 620, 1, [0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4, 0.38]),
  mk(6004, 'DO+ 会员数字徽章', IMG_CARD, 3, 'DO+ 会员', '003402', '29.90', 733, 2000, 1580, 0, [0.25, 0.4, 0.38, 0.52, 0.6, 0.58, 0.72, 0.85]),
  mk(6005, '数字起源·创世纪念', IMG_MONKEY, 4, '创世纪念', '000001', '199.00', 88, 500, 312, 1, [0.8, 0.78, 0.82, 0.75, 0.85, 0.8, 0.9, 0.95]),
  mk(6006, '神猴降世·生肖典藏', IMG_MONKEY, 5, '生肖典藏', '004518', '39.90', 1560, 8000, 6420, 0, [0.15, 0.3, 0.45, 0.4, 0.58, 0.7, 0.65, 0.8]),
  mk(6007, '数字权益·水晶徽记', IMG_CARD, 2, '数字权益', '005120', '12.90', 2103, 10000, 8890, 0, [0.3, 0.28, 0.42, 0.5, 0.46, 0.6, 0.72, 0.7], 1),
  mk(6008, 'DO+ 会员·星耀卡', IMG_CARD, 3, 'DO+ 会员', '006711', '66.00', 327, 1500, 980, 1, [0.6, 0.7, 0.65, 0.75, 0.72, 0.85, 0.8, 0.92]),
  mk(6009, '生肖典藏·龙年限定', IMG_MONKEY, 5, '生肖典藏', '007230', '128.00', 264, 888, 520, 0, [0.5, 0.55, 0.5, 0.62, 0.7, 0.68, 0.8, 0.86]),
  mk(6010, '创世纪念·首发纪念章', IMG_CARD, 4, '创世纪念', '000010', '88.00', 175, 1000, 760, 0, [0.4, 0.45, 0.55, 0.5, 0.62, 0.6, 0.7, 0.75])
]

/** Top10 榜单：按成交量排序取前 10（横滑，market-ranking-card） */
export const top10List = [...marketList]
  .sort((a, b) => b.sale_count - a.sale_count)
  .slice(0, 10)
  .map((it, i) => ({ ...it, rank: i + 1 }))

/** 我的关注：is_like=1 的藏品 */
export const followList = marketList.filter((it) => it.is_like === 1)

/**
 * 取列表：按 tab + 系列 + 排序过滤
 * @param {'activity'|'follow'} tab
 * @param {number} seriesId 0=全部
 * @param {'price'|'volume'|''} sortKey
 * @param {0|1|2} sortDir 0无 1升 2降
 */
export function getMarketList({ tab = 'activity', seriesId = 0, sortKey = '', sortDir = 0 } = {}) {
  let rows = tab === 'follow'
    ? [...followList]
    : [...marketList].filter((it) => !seriesId || it.series_id === seriesId)
  if (sortKey && sortDir) {
    const field = sortKey === 'price' ? 'min_price' : 'sale_count'
    rows.sort((a, b) => {
      const av = Number(a[field]) || 0
      const bv = Number(b[field]) || 0
      return sortDir === 1 ? av - bv : bv - av
    })
  }
  return rows
}

/** Ce 接口完整响应（原站：{code:1, data:{data:[], top_10:[]}}） */
export const ceResponse = {
  code: 1,
  msg: 'success',
  data: {
    data: marketList,
    top_10: top10List
  }
}

/** 系列接口响应（原站 marketSeries） */
export const seriesResponse = { code: 1, msg: 'success', data: seriesList }

/* ===== 市场挂单列表页（MarketList）详情 + 挂单数据 ===== */
/** 按活动市场藏品 id 生成商详（字段对齐 marketGoodsDetail） */
export function getMarketDetail(id, model = 2) {
  const it = marketList.find((x) => x.id === Number(id)) || marketList[0]
  return {
    id: it.id,
    goods_type: model,
    name: it.name,
    listimg: it.image,
    main_image: it.image,
    total_num: it.total_num,
    flux: it.circulation,
    has_num: it.circulation,
    collection_code: it.collection_code,
    is_like: it.is_like,
    is_buy: '1',
    entrust_status: '1'
  }
}

/**
 * 市场藏品详情（对齐页面模板 MarketCollectionDetail.vue 所需字段）
 * 接口：POST /market/market/MarketDetail/ids/{id}
 * info:{ price, goods_type, product:{name,main_image,listimg,total_num,flux,is_like,series,introduce_image,purchase_information,publisher}, user_collection:{collection_code} }
 * 按 id 从 marketList 精确取数；无 id 用默认第一条，保证直接进详情页也有数据（原站空态缺 id 属正常，本项目做 mock 演示）。
 */
export function getMarketCollectionDetail(id) {
  const it = marketList.find((x) => x.id === Number(id)) || marketList[0]
  return {
    id: it.id,
    price: it.min_price,
    goods_type: it.goods_type,
    user_collection: { collection_code: it.collection_code },
    product: {
      id: it.id,
      name: it.name,
      main_image: it.main_image,
      listimg: it.main_image,
      total_num: it.total_num,
      flux: it.circulation,
      is_like: it.is_like,
      series: { series_id: it.series_id, name: it.series_name },
      introduce_image: `<p>${it.name} 是数字起源平台推出的限量数字藏品，全球限量 ${it.total_num} 份，每一份均拥有唯一收藏编号，不可复制、不可篡改。</p><p>藏品基于区块链底层技术发行，拥有独立的数字证书与权属记录。藏品故事持续更新，敬请关注官方公告。</p>`,
      purchase_information: `<p>1. 购买须知：本藏品为虚拟数字商品，一经售出不支持退换。</p><p>2. 交易成功后，藏品将自动转入您的个人账户，请妥善保管。</p><p>3. 数字藏品不具备法定货币属性，请勿用于非法用途。</p>`,
      publisher: {
        user: {
          avatar: '/img/info/logo.png',
          nickname: '数字起源官方'
        }
      }
    },
    collection_list: marketList.slice(0, 3)
  }
}

/** 生成挂单数（种子稳定，避免每次刷新跳数） */
const seed = (id, salt) => ((Number(id) * 9301 + salt * 49297) % 233280) / 233280

/** 寄售挂单列表（对齐 getMarketGoodsListByGoodsId） */
export function getConsignmentList(id, sort = 'price', order = 'asc') {
  const d = getMarketDetail(id)
  const total = Number(d.total_num) || 1000
  const base = Number(d.min_price || 10) || 10
  const rows = Array.from({ length: 6 }, (_, i) => {
    const code = String(Math.floor(seed(Number(id) || 1, i + 1) * total) + 1)
    const price = (base * (1 + seed(Number(id) || 1, i + 11) * 0.6)).toFixed(2)
    return {
      id: (Number(id) || 1) * 100 + i + 1,
      name: d.name,
      collection_code: code,
      price,
      income_type: ['huifu'],
      status: i === 4 ? 2 : 1   // 一条锁定态，展示锁定样式
    }
  })
  rows.sort((a, b) => {
    const av = sort === 'price' ? Number(a.price) : a.collection_code
    const bv = sort === 'price' ? Number(b.price) : b.collection_code
    return order === 'asc' ? (av < bv ? -1 : 1) : (av > bv ? -1 : 1)
  })
  return rows
}

/** 求购列表（对齐 begBuyList） */
export function getBegList(id) {
  const d = getMarketDetail(id)
  const base = Number(d.min_price || 10) || 10
  return [
    { id: 1, goods_name: d.name, number: 3, price: (base * 0.92).toFixed(2), is_sold: 0, order_status: 1, pay_way: 'huifu' },
    { id: 2, goods_name: d.name, number: 1, price: (base * 0.95).toFixed(2), is_sold: 1, order_status: 1, pay_way: 'huifu' },
    { id: 3, goods_name: d.name, number: 2, price: (base * 0.9).toFixed(2), is_sold: 1, order_status: 7, pay_way: 'huifu' }
  ]
}

/** 委托列表（对齐 entrustList） */
export function getEntrustList(id) {
  const d = getMarketDetail(id)
  const base = Number(d.min_price || 10) || 10
  return {
    data: [
      { price: (base * 0.9).toFixed(2), count: 2 },
      { price: (base * 0.88).toFixed(2), count: 3 }
    ],
    total: 2,
    total_price: (base * 0.9 * 2 + base * 0.88 * 3).toFixed(2),
    total_number: 5
  }
}

/**
 * 求购/委托页限价数据（market.js · 零原站依赖）
 * 接口 POST /market/trade/collectionDetail {collection_id}
 * 字段：reprice_limit 最高限价 / reprice_min_limit 最低限价 / price_info{min,max} 地板价区间
 * 按 id 派生，种子稳定（刷新不跳数），保证任意挂单 id 都有合理限价。
 */
export function getMarketTradeLimit(id) {
  const it = marketList.find((x) => x.id === Number(id)) || marketList[0]
  const base = Number(it.min_price) || 10
  const max = Math.round(base * 20)
  const min = Math.max(1, Math.round(base * 5))
  const floorMin = Math.round(base * 8)
  const floorMax = Math.round(base * 15)
  return {
    collection_id: it.id,
    reprice_limit: max,
    reprice_min_limit: min,
    price_info: { min: floorMin, max: floorMax },
    max_limit: max,
    min_limit: min,
    current_min_price: base,
    fee_rate: 1.5
  }
}

/** 委托置顶卡数量（接口 POST /market/trade/check_nums），固定 2 张供展示「置顶委托」块 */
export function getTopCount() {
  return { num: 2 }
}

/**
 * 交易详情 · 行情列表（接口 POST /market/trade/tradingInformation）
 * 返回 info:{current_price,today_volume,today_turnover} + list:[{id,collection_code,time,price}]
 * 按商品 id 派生，种子稳定（刷新不跳数），保证任意挂单 id 都有成交明细。
 * @param {number|string} id 商品 id
 * @param {number} page 页码
 */
export function getTradingInformation(id, page = 1) {
  const it = marketList.find((x) => x.id === Number(id)) || marketList[0]
  const total = Number(it.total_num) || 30000
  const base = Number(it.min_price) || 10
  const sd = (n) => seed(Number(id) || 1, n)
  // 近期成交价随种子在地板价附近浮动
  const currentPrice = Number((base * (1 + sd(1) * 0.6)).toFixed(2))
  const todayVolume = Math.floor(200 + sd(2) * 800)
  const todayTurnover = Number((currentPrice * todayVolume).toFixed(2))
  // 每页 8 条，最多 3 页；last_id 分页由页面控制，这里按 page 切片
  const all = Array.from({ length: 24 }, (_, i) => {
    const code = String(Math.floor(sd(i + 10) * total) + 1).padStart(6, '0')
    return {
      id: (Number(id) || 1) * 1000 + i + 1,
      collection_code: code,
      time: NOW - (i + 1) * (1800 + Math.floor(sd(i + 40) * 3600)),
      price: Number((base * (0.9 + sd(i + 60) * 0.35)).toFixed(2))
    }
  })
  const perPage = 8
  const list = all.slice((page - 1) * perPage, page * perPage)
  return {
    current_price: currentPrice,
    today_volume: todayVolume,
    today_turnover: todayTurnover,
    list,
    per_page: perPage,
    current_page: page,
    last_page: Math.ceil(all.length / perPage)
  }
}

/**
 * K 线蜡烛数据（接口 GET /market/trade/tradeLog 或 /market/trade/riseFall 的图形化）
 * 生成 60 根 OHLC，按商品 id + 周期派生，种子稳定（刷新不跳数）。
 * 末根收盘价锚定到 getTradingInformation 的 current_price，保证摘要价与图形一致。
 * @param {number|string} id 商品 id
 * @param {'day'|'week'|'month'} period 周期
 */
export function getKLineData(id, period = 'day') {
  const it = marketList.find((x) => x.id === Number(id)) || marketList[0]
  const base = Number(it.min_price) || 10
  const seedBase = (Number(id) || 1) * 7 + (period === 'week' ? 101 : period === 'month' ? 202 : 0)
  const rnd = (k) => seed(seedBase, k)
  // 末根收盘价 = 行情摘要近期价，与其算法保持一致
  const lastClose = Number((base * (1 + seed(Number(id) || 1, 1) * 0.6)).toFixed(2))

  // 日K = 今日分时：09:30-11:30、13:00-15:00 每 5 分钟一个点
  if (period === 'day') {
    const rows = []
    const minutes = []
    for (let m = 9 * 60 + 30; m <= 11 * 60 + 30; m += 5) minutes.push(m)
    for (let m = 13 * 60; m <= 15 * 60; m += 5) minutes.push(m)
    let price = +(lastClose * (0.985 + rnd(2) * 0.02)).toFixed(2)
    let cumPV = 0
    let cumV = 0
    minutes.forEach((m, i) => {
      // 随机游走 + 向末价缓慢收敛，末点精确锚定 lastClose
      const wobble = (rnd(i + 20) - 0.5) * 0.009
      const pull = (lastClose - price) * 0.09
      price = Math.max(0.5, +(price * (1 + wobble) + pull).toFixed(2))
      if (i === minutes.length - 1) price = lastClose
      const vol = Math.floor(100 + rnd(i + 300) * 520 + (i < 3 || i > minutes.length - 4 ? 260 : 0))
      cumPV += price * vol
      cumV += vol
      const d = new Date()
      d.setHours(Math.floor(m / 60), m % 60, 0, 0)
      rows.push({
        time: d.getTime(),
        date: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
        price,
        avg: +(cumPV / cumV).toFixed(2),
        volume: vol,
        open: price, close: price, high: price, low: price
      })
    })
    return rows
  }

  // 周K = 本周日K：本周一到今天，每天一根
  if (period === 'week') {
    const now = new Date()
    const dow = now.getDay() || 7 // 周一=1 ... 周日=7
    const monday = new Date(now)
    monday.setDate(now.getDate() - (dow - 1))
    monday.setHours(0, 0, 0, 0)
    const n = dow
    const rows = []
    let prev = +(lastClose * (0.94 + rnd(1) * 0.03)).toFixed(2)
    for (let i = 0; i < n; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      const trend = 0.004 + (rnd(i + 30) - 0.5) * 0.05
      const close = Math.max(0.5, +(prev * (1 + trend)).toFixed(2))
      const high = +(Math.max(prev, close) * (1 + rnd(i + 100) * 0.012)).toFixed(2)
      const low = +(Math.min(prev, close) * (1 - rnd(i + 200) * 0.012)).toFixed(2)
      const volume = Math.floor(300 + rnd(i + 400) * 1300)
      rows.push({
        time: d.getTime(),
        date: `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        open: prev, close, high, low, volume
      })
      prev = close
    }
    // 线性校正，使末根收盘价精确等于 lastClose
    const scale = lastClose / rows[rows.length - 1].close
    if (Math.abs(scale - 1) > 0.0001) {
      rows.forEach((r) => {
        r.open = +(r.open * scale).toFixed(2)
        r.close = +(r.close * scale).toFixed(2)
        r.high = +(r.high * scale).toFixed(2)
        r.low = +(r.low * scale).toFixed(2)
      })
    }
    return rows
  }

  // 月K = 保持原有 60 根月K逻辑不变
  const n = 60
  const start = lastClose * (0.76 + rnd(1) * 0.06)
  const rows = []
  let prev = start
  const stepMs = 30 * 86400000
  const now = Date.now()
  for (let i = 0; i < n; i++) {
    const open = prev
    const trend = 0.0016 + (rnd(i + 10) - 0.5) * 0.055
    const close = Math.max(0.5, open * (1 + trend))
    const wickUp = open * (0.004 + rnd(i + 200) * 0.018)
    const wickDn = open * (0.004 + rnd(i + 300) * 0.018)
    const high = Math.max(open, close) + wickUp
    const low = Math.max(0.1, Math.min(open, close) - wickDn)
    const volume = Math.floor(120 + rnd(i + 400) * 880 + Math.abs(trend) * 12000)
    const ts = now - (n - 1 - i) * stepMs
    const d = new Date(ts)
    const date = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    rows.push({
      time: ts,
      date,
      open: +open.toFixed(2),
      close: +close.toFixed(2),
      high: +high.toFixed(2),
      low: +low.toFixed(2),
      volume
    })
    prev = close
  }
  const scale = lastClose / rows[n - 1].close
  if (Math.abs(scale - 1) > 0.0001) {
    rows.forEach((r) => {
      r.open = +(r.open * scale).toFixed(2)
      r.close = +(r.close * scale).toFixed(2)
      r.high = +(r.high * scale).toFixed(2)
      r.low = +(r.low * scale).toFixed(2)
    })
  }
  return rows
}

/** 相关公告（对齐 affichelist） */
export const marketNotices = [
  { id: 9001, title: '关于数字起源市场交易规则的公告', describe: '为规范市场秩序，平台对交易规则进行调整，请悉知。', affiche_type: '公告', createtime: NOW - 86400, collections: [] },
  { id: 9002, title: '藏品寄售功能上线通知', describe: '现已开放藏品寄售与求购功能，欢迎体验。', affiche_type: '公告', createtime: NOW - 86400 * 3, collections: [] }
]
