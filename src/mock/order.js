/**
 * 订单模块 mock（复刻工程 · 不依赖原站）
 * ------------------------------------------------------------------
 * 页面：OrderList.vue（订单列表 8 tab）/ OrderDetail.vue（常规订单详情）
 *      MemberOrders.vue（会员订单列表）/ MemberOrderDetail.vue（会员订单详情）
 * 原站接口：
 *   POST /order/order/orderList          常规交易列表 {status,page,list_rows}
 *   GET  /order/order/orderDetail/ids/{id}  常规订单详情
 *   POST /order.order/vipOrderList       会员订单列表 {page,status}
 *   GET  /order.order/vipOrderDetail?order_id=  会员订单详情
 *   POST /order/order/myConsignment / market/trade/begBuyOrderList / entrustOrderList / synthesis/recordList
 *
 * 数据全部本地 mock，字段与页面模板一一对应（旧 data.js 的 order() 字段对不上页面，已弃用）。
 * 图片一律走 /img/ 本地资源，不拼原站 CDN。
 */

const NOW = Math.floor(Date.now() / 1000)
const COVER = '/img/collections/collection-a.jpg'
const COVER2 = '/img/collections/collection-b.jpg'
const COVER3 = '/img/product/shenhou-cover.jpg'

/* ============ 常规交易订单（覆盖各状态 chip，字段对齐订单列表卡片 + 详情） ============ */
// order_status: 1待支付 2已完成 3已取消 5待退款 6已退款 7藏品转入中
const mkOrder = (id, name, cover, amount, status, code) => ({
  id,
  order_id: `DO${20261200000000 + id}`,
  order_sn: `DO${20261200000000 + id}`,
  goods_name: name,
  name,
  goods_cover_image: cover,
  main_image: cover,
  listimg: cover,
  price: amount,
  total_price: amount,
  num: 1,
  order_status: status,
  status,
  order_type: 1,
  collection_code: [code],
  createtime: NOW - (id - 7100) * 3600,
  create_time: NOW - (id - 7100) * 3600,
  pay_time: status === 1 ? 0 : NOW - (id - 7100) * 3600 + 120,
  surplus_time_text: status === 1 ? 1780 : 0,
  auto_cancel_time: Date.now() + 1780 * 1000
})

export const ROUTINE_ORDERS = [
  mkOrder(7101, '神猴降世·烈焰典藏', COVER, '9.90', 1, '#000861'),
  mkOrder(7102, '神猴降世·觉醒典藏', COVER3, '99.00', 2, '#002156'),
  mkOrder(7103, '数字权益典藏卡·DO+', COVER2, '19.90', 7, '#000812'),
  mkOrder(7104, '数字起源·创世纪念', COVER, '199.00', 3, '#000001'),
  mkOrder(7105, 'DO+ 会员数字徽章', COVER2, '29.90', 6, '#000933'),
  mkOrder(7106, '神猴降世·星耀申购典藏', COVER3, '88.00', 2, '#000456')
]

/** 常规列表：status 0=全部，其余按 order_status 过滤 */
export function getRoutineOrders(status = 0) {
  return Number(status) === 0 ? ROUTINE_ORDERS : ROUTINE_ORDERS.filter((o) => o.order_status === Number(status))
}

/** 常规详情：按 id 精确取，找不到回退第一条 */
export function getOrderById(id) {
  const n = Number(id)
  return ROUTINE_ORDERS.find((o) => o.id === n || o.order_id === String(id)) || ROUTINE_ORDERS[0]
}

/* ============ 会员订单（字段对齐会员订单列表/详情模板） ============ */
const mVip = (id, name, days, amount, status) => ({
  id,
  order_id: `VIP${20261200000000 + id}`,
  order_sn: `VIP${20261200000000 + id}`,
  goods_name: name,
  effective_days: days,
  total_price: amount,
  order_status: status,
  status,
  createtime: NOW - (id - 7200) * 86400,
  pay_time: status === 1 ? 0 : NOW - (id - 7200) * 86400 + 60,
  activated_at: status === 1 ? 0 : NOW - (id - 7200) * 86400 + 60,
  vip_end_time: NOW - (id - 7200) * 86400 + 60 + days * 86400,
  surplus_time_text: status === 1 ? 1650 : 0
})

export const VIP_ORDERS = [
  mVip(7201, '年度会员', 365, '298.00', 1),
  mVip(7202, '月度会员', 30, '30.00', 2),
  mVip(7203, '年度会员', 365, '298.00', 7),
  mVip(7204, '季度会员', 90, '88.00', 3),
  mVip(7205, '月度会员', 30, '30.00', 6),
  mVip(7206, '年度会员', 365, '298.00', 2)
]

export function getVipOrders(status = 0) {
  return Number(status) === 0 ? VIP_ORDERS : VIP_ORDERS.filter((o) => o.order_status === Number(status))
}

export function getVipOrderById(id) {
  const n = Number(id)
  return VIP_ORDERS.find((o) => o.id === n || o.order_id === String(id)) || VIP_ORDERS[0]
}

/* ============ 其他 tab（寄售/求购/委托/合成）列表数据 ============ */
/* 寄售订单：原站本账号真实藏品为「10元京东E卡」（collection_id=14），封面 collection-a.jpg
 * 角标 chips：全部0/寄售中1/已成交2(已出售)/已取消3；卡片显示商品名 + 编号(#) + 价格 */
export const CONSIGN_ORDERS = [
  { id: 1, goods_name: '10元京东E卡', goods_cover_image: COVER, collection_code: '2265', order_status: 2, total_price: '10', createtime: 1797045240, order_sn: 'CO2026120001' },
  { id: 2, goods_name: '10元京东E卡', goods_cover_image: COVER, collection_code: '9769', order_status: 2, total_price: '10', createtime: 1797045240, order_sn: 'CO2026120002' },
  { id: 3, goods_name: '10元京东E卡', goods_cover_image: COVER, collection_code: '3188', order_status: 1, total_price: '10', createtime: 1797042720, order_sn: 'CO2026120003' },
  { id: 4, goods_name: '10元京东E卡', goods_cover_image: COVER, collection_code: '7742', order_status: 3, total_price: '10', createtime: 1796976480, order_sn: 'CO2026120004' }
]
export const BEG_ORDERS = [
  { id: 1, goods_name: '神猴降世·烈焰典藏', goods_cover_image: COVER, order_status: 2, total_price: '8.80', createtime: NOW - 3600, order_sn: 'BG2026120001' },
  { id: 2, goods_name: '数字起源·创世纪念', goods_cover_image: COVER, order_status: 4, total_price: '188.00', createtime: NOW - 86400, order_sn: 'BG2026120002' }
]

/* 求购订单详情（页面 BegDetail.vue，接口 POST /market/trade/begBuyOrderInfo {order_id}）
 * 状态枚举（页面 STATUS）：1待支付 2求购中 3求购成功 4已取消 5退款中 6已退款
 * 字段对齐模板：order_id/order_sn/total_price/number/sale_number/pay_way/createtime/
 *   surplus_time_text/auto_cancel_time/goods_image/goods_name/series_name/order_status/pay_time/updatetime */
const BEG_DETAILS = [
  { id: 1, order_id: 1, order_sn: 'QG20261200000001', total_price: '8.80', number: 1, sale_number: 1,
    pay_way: 'huifu', createtime: NOW - 3600, pay_time: NOW - 3500, updatetime: NOW - 1800,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER, goods_name: '神猴降世·烈焰典藏',
    series_name: '神猴降世系列', order_status: 2 },
  { id: 2, order_id: 2, order_sn: 'QG20261200000002', total_price: '188.00', number: 2, sale_number: 0,
    pay_way: 'huifu', createtime: NOW - 86400, pay_time: 0, updatetime: NOW - 86000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER3, goods_name: '数字起源·创世纪念',
    series_name: '创世纪念系列', order_status: 4 },
  { id: 3, order_id: 3, order_sn: 'QG20261200000003', total_price: '66.00', number: 1, sale_number: 0,
    pay_way: 'huifu', createtime: NOW - 120, pay_time: 0, updatetime: 0,
    surplus_time_text: 1780, auto_cancel_time: Math.floor(Date.now() / 1000) + 1780,
    goods_image: COVER2, goods_name: 'DO+ 会员数字徽章', series_name: 'DO+ 会员系列', order_status: 1 },
  { id: 4, order_id: 4, order_sn: 'QG20261200000004', total_price: '39.90', number: 3, sale_number: 3,
    pay_way: 'yibao', createtime: NOW - 172800, pay_time: NOW - 172700, updatetime: NOW - 86000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER, goods_name: '神猴降世·生肖典藏',
    series_name: '生肖典藏系列', order_status: 3 },
  { id: 5, order_id: 5, order_sn: 'QG20261200000005', total_price: '128.00', number: 1, sale_number: 1,
    pay_way: 'rmb', createtime: NOW - 259200, pay_time: NOW - 259100, updatetime: NOW - 100000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER3, goods_name: '神猴降世（优先批次）',
    series_name: '数字起源系列', order_status: 5 },
  { id: 6, order_id: 6, order_sn: 'QG20261200000006', total_price: '19.90', number: 2, sale_number: 0,
    pay_way: 'huifu', createtime: NOW - 345600, pay_time: NOW - 345500, updatetime: NOW - 200000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER2, goods_name: '数字权益·水晶徽记',
    series_name: '数字权益系列', order_status: 6 }
]

/** 按 id 取求购订单详情；无 id / 未命中默认第一条 */
export function getBegOrderDetail(id) {
  return BEG_DETAILS.find((x) => x.id === Number(id)) || BEG_DETAILS[0]
}
export const ENTRUST_ORDERS = [
  { id: 1, goods_name: '神猴降世·觉醒典藏', goods_cover_image: COVER3, order_status: 2, total_price: '95.00', createtime: NOW - 3600, order_sn: 'EN2026120001' },
  { id: 2, goods_name: 'DO+ 会员数字徽章', goods_cover_image: COVER2, order_status: 6, total_price: '28.00', createtime: NOW - 86400, order_sn: 'EN2026120002' }
]

/* ===== 委托买订单详情（页面 EntrustBuyDetail.vue，接口 POST /market/trade/entrustOrderInfo） =====
 * 状态枚举 Ke：1待支付 2委托购买中 3委托成功 4已取消 5退款中 6已退款 7待生成订单 8退款失败 9订单创建中
 * 字段对齐模板：order_id/order_sn/total_price/number/sale_number/pay_way/createtime/
 *   surplus_time_text/auto_cancel_time/goods_image/goods_name/series_name/order_status/pay_time/updatetime */
const ENTRUST_BUY_DETAILS = [
  { id: 1, order_id: 1, order_sn: 'WT20261200000001', total_price: '95.00', number: 1, sale_number: 0,
    pay_way: 'huifu', createtime: NOW - 3600, pay_time: 0, updatetime: 0,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER3, goods_name: '神猴降世·觉醒典藏',
    series_name: '神猴降世系列', order_status: 2 },
  { id: 2, order_id: 2, order_sn: 'WT20261200000002', total_price: '28.00', number: 1, sale_number: 1,
    pay_way: 'yibao', createtime: NOW - 86400, pay_time: NOW - 86300, updatetime: NOW - 86000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER2, goods_name: 'DO+ 会员数字徽章',
    series_name: 'DO+ 会员系列', order_status: 3 },
  { id: 3, order_id: 3, order_sn: 'WT20261200000003', total_price: '66.00', number: 2, sale_number: 0,
    pay_way: 'huifu', createtime: NOW - 120, pay_time: 0, updatetime: 0,
    surplus_time_text: 1780, auto_cancel_time: Math.floor(Date.now() / 1000) + 1780,
    goods_image: COVER, goods_name: '数字权益典藏卡·DO+', series_name: '数字权益系列', order_status: 1 },
  { id: 4, order_id: 4, order_sn: 'WT20261200000004', total_price: '128.00', number: 1, sale_number: 0,
    pay_way: 'huifu', createtime: NOW - 172800, pay_time: NOW - 172700, updatetime: NOW - 80000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER, goods_name: '神猴降世（优先批次）',
    series_name: '数字起源系列', order_status: 7 },
  { id: 5, order_id: 5, order_sn: 'WT20261200000005', total_price: '39.90', number: 1, sale_number: 1,
    pay_way: 'rmb', createtime: NOW - 259200, pay_time: NOW - 259100, updatetime: NOW - 100000,
    surplus_time_text: 0, auto_cancel_time: 0, goods_image: COVER3, goods_name: '神猴降世·生肖典藏',
    series_name: '生肖典藏系列', order_status: 8 }
]
/** 按 id 取委托买详情；无 id / 未命中默认第一条 */
export function getEntrustBuyDetail(id) {
  return ENTRUST_BUY_DETAILS.find((x) => x.id === Number(id)) || ENTRUST_BUY_DETAILS[0]
}

/* ===== 委托卖订单详情（页面 EntrustSellDetail.vue，接口 POST /order/order/saleMarketOrderDetail） =====
 * 状态枚举 Je：1寄售中 2已售出 3已下架 4支付中
 * 字段对齐模板：id/order_sn/price/createtime/goods_cover_image/goods_name/user_collection{collection_code}/status */
const ENTRUST_SELL_DETAILS = [
  { id: 1023, order_sn: 'JS20261200000001', price: '268.00', createtime: NOW - 3600,
    goods_cover_image: COVER3, goods_name: '神猴降世·觉醒典藏',
    user_collection: { collection_code: '#14487/30000' }, status: 1 },
  { id: 1024, order_sn: 'JS20261200000002', price: '19.90', createtime: NOW - 86400,
    goods_cover_image: COVER2, goods_name: 'DO+ 会员数字徽章',
    user_collection: { collection_code: '#00312/2000' }, status: 2 },
  { id: 1025, order_sn: 'JS20261200000003', price: '8.80', createtime: NOW - 172800,
    goods_cover_image: COVER, goods_name: '神猴降世·烈焰典藏',
    user_collection: { collection_code: '#00861/30000' }, status: 3 },
  { id: 1026, order_sn: 'JS20261200000004', price: '199.00', createtime: NOW - 3600,
    goods_cover_image: COVER, goods_name: '数字起源·创世纪念',
    user_collection: { collection_code: '#00001/500' }, status: 4 }
]
/** 按 id 取委托卖详情；无 id / 未命中默认第一条 */
export function getEntrustSellDetail(id) {
  return ENTRUST_SELL_DETAILS.find((x) => x.id === Number(id)) || ENTRUST_SELL_DETAILS[0]
}

/* ============ 合成订单（申购/订单页「合成」tab，原站 /card/compound/recordList） ============
 * 原站卡片字段：name / number / image / collection_code / total_num / method
 * 卡片点击弹「材料详情」→ 底部按钮「去查看我的藏品」跳三tab资产首页 assets/index
 * materials：合成消耗的材料（detail-item：detail-img/detail-name/detail-code/detail-method）
 */
export const COMPOUND_ORDERS = [
  {
    id: 1, name: '神猴降世·烈焰典藏', image: COVER, number: 1,
    collection_code: '#000861', total_num: 2, method: '合成',
    goods_name: '神猴降世·烈焰典藏', goods_cover_image: COVER, num: 1,
    order_status: 2, status_text: '已完成', createtime: NOW - 3600,
    materials: [
      { image: COVER, name: '神猴降世·炽焰', collection_code: '#000812', method: '消耗 ×1' },
      { image: COVER2, name: '数字权益典藏卡·DO+', collection_code: '#000433', method: '消耗 ×1' }
    ]
  },
  {
    id: 2, name: '数字权益典藏卡·DO+', image: COVER2, number: 1,
    collection_code: '#000433', total_num: 2, method: '合成',
    goods_name: '数字权益典藏卡·DO+', goods_cover_image: COVER2, num: 1,
    order_status: 2, status_text: '已完成', createtime: NOW - 86400,
    materials: [
      { image: COVER3, name: '神猴降世·觉醒', collection_code: '#000927', method: '消耗 ×1' },
      { image: COVER, name: '神猴降世·烈焰', collection_code: '#000860', method: '消耗 ×1' }
    ]
  },
  {
    id: 3, name: '神猴降世·觉醒典藏', image: COVER3, number: 1,
    collection_code: '#000927', total_num: 3, method: '合成',
    goods_name: '神猴降世·觉醒典藏', goods_cover_image: COVER3, num: 1,
    order_status: 1, status_text: '待生成订单', createtime: NOW - 172800,
    materials: [
      { image: COVER, name: '神猴降世·烈焰', collection_code: '#000859', method: '消耗 ×1' },
      { image: COVER2, name: 'DO+ 数字徽章', collection_code: '#000432', method: '消耗 ×1' },
      { image: COVER3, name: '火焰之心碎片', collection_code: '#000101', method: '消耗 ×1' }
    ]
  }
]

export default {
  ROUTINE_ORDERS, getRoutineOrders, getOrderById,
  VIP_ORDERS, getVipOrders, getVipOrderById,
  CONSIGN_ORDERS, BEG_ORDERS, getBegOrderDetail, ENTRUST_ORDERS,
  getEntrustBuyDetail, getEntrustSellDetail, COMPOUND_ORDERS
}
