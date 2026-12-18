/**
 * 全站 mock 请求拦截层（复刻工程 · 不依赖原站）
 * ------------------------------------------------------------------
 * 原理：在应用入口 monkey-patch window.fetch。页面代码原样保留
 *   fetch(`${API}/原站路径`, ...)  ← 这就是"接口仿写"：路径形态不变
 * 拦截层识别到原站域名后，按路径查本地 mock 数据，包装成 Response 返回。
 * 非接口请求（本地静态资源等）放行给原生 fetch。
 *
 * 效果：断网 / 屏蔽原站域名后，全站仍有数据、能交互。
 */
import * as D from './data'
import { MOCK_LIST as PRODUCT_LIST } from './product'
import {
  getRoutineOrders, getOrderById, getVipOrders, getVipOrderById,
  CONSIGN_ORDERS, BEG_ORDERS, getBegOrderDetail, ENTRUST_ORDERS,
  getEntrustBuyDetail, getEntrustSellDetail, COMPOUND_ORDERS
} from './order'
import {
  getMyAssets, getAssetDetailById, getAssetSubList, getResaleConfig,
  openBoxOne, openBoxAll, resaleSubmit, changeMarketGoods
} from './asset'
import { getMarketCollectionDetail, getMarketDetail, getMarketTradeLimit, getTopCount, getTradingInformation } from './market'
import { getBoxDetail, getMarketBoxDetail, BOX_IDS } from './box'
import { getTeamList } from './team'

// 接口路径特征（命中即拦截）：复刻工程全部走相对 /api，零原站域名依赖
const isApiUrl = (url) => {
  const u = String(url || '')
  return u.includes('/api/')
}

// 从接口 URL 里抽出路径，如 /api/user/login → /user/login
const toPath = (url) => {
  try {
    const u = new URL(url, location.origin)
    let p = u.pathname
    const i = p.indexOf('/api/')
    if (i >= 0) p = p.slice(i + 4) // 去掉 /api
    return p.replace(/\/+$/, '') || '/'
  } catch { return String(url).split('?')[0] }
}

// 尝试解析请求体（供需要按参数返回的接口使用）
const bodyOf = (init) => {
  try { return JSON.parse(init?.body || '{}') } catch { return {} }
}

/**
 * 路由表：路径 → mock 响应（或 (body, path) => 响应）
 * 顺序：精确匹配优先，之后前缀匹配（带 ids 的动态路径）。
 */
const EXACT = {
  // ---- 鉴权 ----
  '/user/login': (b) => D.ok({ userinfo: D.userinfo }),
  '/user/LoginForMobile': (b) => D.ok({ userinfo: D.userinfo }),
  '/user/register': (b) => D.ok({ userinfo: D.userinfo }),
  '/user/resetpwd': () => D.okEmpty(),
  '/sms/send': () => D.okEmpty(),
  '/user/getUserInfo': () => D.ok(D.userinfo),
  '/user/profile': (b) => D.ok({ ...D.userinfo, ...b }),

  // ---- 配置 / 支付 ----
  '/index/getConfigV2': (b) => {
    const keys = String(b.key || '').split(',')
    const data = {}
    keys.forEach((k) => {
      if (!k) return
      if (k === 'sharebg') data[k] = { value: '/img/invite/friends/invite-sharebg.png' }
      else if (k === 'h5_invite_url') data[k] = { value: '/#/pages/invite/index' }
      else if (k === 'aboutus') data[k] = { value: D.aboutus }
      else if (k === 'usageterms' || k === 'privacy_agreement') data[k] = { value: D.agreement }
      else data[k] = { value: '' }
    })
    return D.ok(data)
  },
  '/index/getConfig': () => D.ok({}),
  '/index/getPaymentList': () => D.ok(D.paymentList),

  // ---- 公告 ----
  '/index/afficheList': () => D.ok(D.page(D.notices, 20)),

  // ---- 首发资产 / 商品（统一用 product.js 的 MOCK_LIST，与详情页状态一致） ----
  '/box/blind_box/list': () => D.ok(PRODUCT_LIST),

  // ---- 市场商品详情 / 求购委托限价（求购页、委托页、挂单列表页 fetch 兜底） ----
  '/market/market/marketGoodsDetail': (b) => D.ok(getMarketDetail(b.id, b.type ?? 2)),
  '/market/trade/collectionDetail': (b) => D.ok(getMarketTradeLimit(b.collection_id || b.id)),
  '/market/trade/check_nums': () => D.ok(getTopCount()),
  // 交易详情（行情/K线页）成交明细：返回 info + list
  '/market/trade/tradingInformation': (b) => D.ok(getTradingInformation(b.goods_id || b.id, b.page || 1)),

  // ---- 潮流商场 / 兑换 ----
  '/crystal_goods/list': () => D.ok(D.page(D.goodsList, 20)),
  '/crystal_goods/exchangeRecord': () => D.ok(D.page(D.orders, 15)),
  '/user/exchange_list': () => D.ok(D.goodsList),

  // ---- 资产（统一数据源 src/mock/asset.js）----
  // 我的藏品首页：按 types 分页（2藏品 / 1盲盒 / 3已出售）
  '/user_collection/user_collection/antMycollection': (b) => D.ok(getMyAssets(b.types ?? 2)),
  // 资产明细列表
  '/user_collection/user_collection/getDetail': (b) => getAssetSubList(b.collection_id || b.id, b.types),
  // 寄售费率配置
  '/user_collection/user_collection/show_resale_money': (b) => getResaleConfig(b.user_collection_id),
  // 开盒（单 / 批量）
  '/user_collection/user_collection/openbox': () => openBoxOne(),
  '/user_collection/user_collection/openBoxs': () => openBoxAll(),
  // 寄售提交（单个 / 批量）
  '/user_collection/user_collection/resale': () => resaleSubmit(),
  '/user_collection/user_collection/batch_resale': () => resaleSubmit(),
  // 下架（单个 / 批量）
  '/market/market/changeMarketGoods': () => changeMarketGoods(),
  '/market/market/batchchangeMarketGoods': () => changeMarketGoods(),

  // ---- 订单（统一数据源 src/mock/order.js） ----
  // 常规交易列表：按 status 过滤（0=全部）
  '/order/order/orderList': (b) => D.ok(D.page(getRoutineOrders(b.status ?? 0), 30)),
  // 寄售 / 求购 / 委托 / 合成 记录
  '/order/order/myConsignment': () => D.ok(D.page(CONSIGN_ORDERS, 30)),
  '/market/trade/begBuyOrderList': () => D.ok(D.page(BEG_ORDERS, 30)),
  '/market/trade/entrustOrderList': () => D.ok(D.page(ENTRUST_ORDERS, 30)),
  // 合成订单记录（合成 tab → 材料详情 → 去查看我的藏品 → 三tab资产首页）
  '/card/compound/recordList': () => D.ok(D.page(COMPOUND_ORDERS, 30)),
  // 会员订单列表：按 status 过滤
  '/order.order/vipOrderList': (b) => D.ok(D.page(getVipOrders(b.status ?? 0), 30)),
  // 会员订单详情（页面级 useMock 已按 order_id 精确取数；此处为 fetch 兜底，返回第一条）
  '/order.order/vipOrderDetail': () => D.ok(D.VIP_ORDERS[0]),
  // 申购订单列表（申购订单 tab）
  '/order/order/drawOrderList': () => D.ok(D.page(D.shenbuy.drawOrderList, 30)),
  // 求购订单详情（页面级 useMock 已按 order_id 精确取数；此处为 fetch 兜底）
  '/market/trade/begBuyOrderInfo': (b) => D.ok(getBegOrderDetail(b.order_id)),
  // 委托买 / 委托卖订单详情（页面级 useMock 已精确取数；此处为 fetch 兜底）
  '/market/trade/entrustOrderInfo': (b) => D.ok(getEntrustBuyDetail(b.order_id)),
  '/order/order/saleMarketOrderDetail': (b) => D.ok(getEntrustSellDetail(b.order_id)),
  // 申购订单详情
  '/order/order/drawOrderDetail': (b) => D.ok(D.shenbuy.getShenBuyOrderDetail(b?.order_id)),
  // 申购码（详情页 drawMyCode）
  '/drawbuy/mycode': () => D.ok(D.shenbuy.codeInfo),
  '/drawbuy/drawMyCode': () => D.ok(D.shenbuy.codeInfo),
  '/order.order/vipList': () => D.ok(D.vipList),

  // ---- 会员 ----
  '/user/index': () => D.ok({ vip_info: { level: 2, name: '年度会员', expire_time: Math.floor(Date.now() / 1000) + 86400 * 300 }, list: D.vipList }),
  '/user/vipRewardInfo': () => D.ok(D.vipReward),
  '/user/get_vip_reward': () => D.ok({ ...D.vipReward }),

  // ---- 邀请 ----
  '/user/my_invite_info': () => D.ok(D.inviteInfo),
  '/user/ranking': () => D.ok({ data: { my_list: D.inviteInfo.my_list, rank: 8 } }),

  // ---- 团队 ----
  '/user/team_list': (b) => D.ok(getTeamList(b)),
  '/user/my_team_info': () => D.ok(D.teamInfo),

  // ---- 签到 ----
  '/sign/index': () => D.ok(D.signInfo),
  '/sign/start': () => D.ok({ ...D.signInfo, reward: 10 }),

  // ---- 抽奖（统一数据源 src/mock/lottery.js） ----
  '/lottery/info': () => D.ok(D.lotteryInfo),
  // status:1 → 幸运奖池（Activity 页）；否则 → 中奖统计（Record 页）
  '/lottery/statistics': (b) => D.ok(Number(b.status) === 1 ? D.lotteryPrizes : D.lotteryStatistics),
  '/lottery/record': () => D.ok(D.page(D.lotteryRecords, 15)),
  '/lottery/start': (b) => D.ok(D.drawPrizes(Math.max(1, Math.min(5, Number(b.number) || 1)))),

  // ---- 地址 ----
  '/user/address_list': () => D.ok(D.addressList),

  // ---- 合成 ----
  '/synthesis/themeinfo': () => D.ok(D.synth.themeinfo),
  '/synthesis/material': () => D.ok(D.synth.material),
  '/synthesis/playInfo': () => D.ok(D.synth.playInfo),
  '/synthesis/selectCollection': () => D.ok(D.synth.collections),
  '/synthesis/recordList': (b) => D.ok(D.page(
    Number(b.type) === 2 ? D.upgrade.recordList : []
  )),
  '/synthesis/recordInfo': () => D.ok(D.synth.recordInfo),

  // ---- 升级活动（page 层已默认走 mock，此处为 fetch 兜底） ----
  '/Synthesis/upCollectionList': () => D.ok({ list: D.upgrade.activityList }),
  '/synthesis/collectionUpNow': () => D.ok(D.upgrade.collectionUpNow.data),

  // ---- 基础潮玩 / 寄存 ----
  '/pledge/activityDetail': () => D.ok({ id: 1, name: '数字潮玩寄存计划', image: D.IMG_MONKEY, status: 1, unlocked: 0, content: '<p>寄存数字潮玩，解锁专属权益。</p>' }),

  // ---- 订单聚合里用到的 card / market 空列表（卡牌体系已删） ----
  '/card/card/packOrders': () => D.ok(D.page([])),
  '/card/card/shippingOrders': () => D.ok(D.page([])),
  '/card/market/myTrades': () => D.ok(D.page([])),
}

// 前缀匹配（动态 ids 路径 + 提交类操作）
const PREFIX = [
  // 公告详情：按 id 精确取数（统一数据源 notice.js）
  [/^\/index\/afficheDetail\/ids\//, (b, p) => D.ok(D.getNoticeById(p.split('/').pop()))],
  [/^\/box\/blind_box\/BoxDetail\/ids\//, (b, p) => D.ok(getBoxDetail(p.split('/').pop()))],
  [/^\/box\/blind_box\/ProductDetail\/ids\//, () => D.ok(D.collections[0])],
  // 首发藏品详情：9001→购买主角 / 9004→申购藏品 / 其余→通用藏品
  [/^\/box\/collection\/ProductDetail\/ids\//, (b, p) => {
    if (String(p).includes('9004')) return D.ok(D.shenbuy.product)
    if (String(p).includes('9001')) return D.ok(D.purchase.product)
    return D.ok(D.collections[0])
  }],
  // 市场详情同路径：盲盒 id（9101~9103）走盲盒数据源，其余走藏品数据源
  [/^\/market\/market\/MarketDetail\/ids\//, (b, p) => {
    const detailId = p.split('/').pop()
    return D.ok(BOX_IDS.includes(Number(detailId)) ? getMarketBoxDetail(detailId) : getMarketCollectionDetail(detailId))
  }],
  // 资产详情（藏品/盲盒/寄售 共用）：按 id 精确取数（统一数据源 asset.js）
  [/^\/user_collection\/user_collection\/detail\/ids\//, (b, p) => getAssetDetailById(p.split('/').pop())],
  // 常规订单详情：按 id 精确取数；刚下单生成的订单（99001）→ 购买成功结果
  [/^\/order\/order\/orderDetail\/ids\//, (b, p) =>
    D.ok(String(p).includes('99001') ? D.purchase.createdOrder : getOrderById(p.split('/').pop()))],
  [/^\/order\/order\/MarketOrderDetail\/ids\//, (b, p) => D.ok(getOrderById(p.split('/').pop()))],
  [/^\/user\/address_detail/, () => D.ok(D.addressList[0])],
]

// 提交 / 操作类：一律返回成功（路径含这些关键词）
const ACTION_KEYWORDS = [
  '/user/edit_address', '/user/delUserAddress', '/user/setPayPassword', '/user/delAccount',
  '/user/RealAuthentication', '/user/bind_invite_user', '/user/bind_join_team', '/user/join_team',
  '/user/apply_team_leader', '/user/updateTeamName', '/user/team_upgrade', '/user/quit_team',
  '/user/handle_sure_exchange', '/user/get_vip_reward',
  '/order/order/', '/order/pay/', '/market/trade/', '/market/market/',
  '/card/card/', '/pledge/', '/synthesis/synthesizeNow', '/synthesis/collectionUpNow'
]

function resolve(path, body, method) {
  // 1) 精确匹配
  if (EXACT[path]) {
    const h = EXACT[path]
    return typeof h === 'function' ? h(body, path) : h
  }
  // 2) 前缀匹配
  for (const [re, handler] of PREFIX) {
    if (re.test(path)) return handler(body, path)
  }
  // 3) 操作类 → 成功
  if (ACTION_KEYWORDS.some((k) => path.startsWith(k))) {
    return D.ok({ order_id: `DO${Date.now()}`, ...body })
  }
  // 4) 兜底：GET 返回空分页，其它返回成功（保证页面不白屏、不报错）
  if (method === 'GET') return D.ok(D.page([]))
  return D.okEmpty()
}

/** 构造一个可被 .json() / .text() 消费的 Response */
const jsonResponse = (data) => new Response(JSON.stringify(data), {
  status: 200,
  statusText: 'OK',
  headers: { 'Content-Type': 'application/json;charset=UTF-8' }
})

let installed = false

/** 安装拦截层（幂等，在应用入口调用一次） */
export function installMockFetch() {
  if (installed) return
  installed = true
  const nativeFetch = window.fetch.bind(window)
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input?.url || String(input))
    if (!isApiUrl(url)) return nativeFetch(input, init)
    const path = toPath(url)
    const method = (init?.method || (typeof input !== 'string' ? input?.method : 'GET') || 'GET').toUpperCase()
    const body = bodyOf(init)
    // 同步返回 Promise<Response>，保持与原生 fetch 一致
    return Promise.resolve(jsonResponse(resolve(path, body, method)))
  }
  if (typeof window !== 'undefined') window.__MOCK_FETCH_INSTALLED__ = true
}

export default { installMockFetch }
