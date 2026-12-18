/**
 * 首发资产购买流程 mock（默认启用）
 * ------------------------------------------------------------------
 * 主角藏品：神猴降世·烈焰典藏（首发资产「正在抢购」的那件）。
 * 串起完整购买闭环：
 *   1) 首发列表点卡片     → /pages/product/detail/collection/index?id=9001&batch_id=5
 *   2) 藏品详情页展示     → GET /box/collection/ProductDetail/ids/9001?batch_id=5
 *   3) 立即购买 → 确认订单 → 复用同一详情接口 + GET /index/getPaymentList
 *   4) 确认订单点立即购买 → POST /order/pay/CreateOrder → 生成订单
 *   5) 下单成功 → 跳订单详情展示新订单
 *
 * 页面默认走本 mock（?real=1 才走真实接口）；运行时零原站请求。
 * 图片全部本地素材。
 */

const NOW = Math.floor(Date.now() / 1000)
const PAST = 1767196800      // 2026-01-01
const FUTURE = 1830268799    // 2027-12-31

export const IMG = {
  monkey: '/img/collections/collection-b.jpg',
  card: '/img/collections/collection-a.jpg',
  avatar: '/img/info/logo.png',
}

/** 主角藏品：字段同时满足「详情页」与「确认订单页」消费 */
export const PURCHASE_ID = 9001
export const BATCH_ID = 5

export const product = {
  id: PURCHASE_ID,
  name: '神猴降世·烈焰典藏',
  title: '神猴降世·烈焰典藏',
  main_image: IMG.monkey,
  listimg: IMG.monkey,
  image: IMG.monkey,
  price: '9.90',
  total_num: 30000,
  has_num: 12000,
  purchasing_num: 5,          // 单个 id 限购 5 份
  goods_type: 2,              // COLLECTION
  release_time: 1796897880,   // 2026-12-10 18:18
  collection_code: '000861',
  series: { id: 1, name: '神猴降世' },
  series_name: '神猴降世',
  publisher: {
    user: { nickname: '数字起源官方', avatar: IMG.avatar }
  },
  introduce_image:
    '<p>「神猴降世·烈焰典藏」为数字起源首发限定藏品，以东方神话神猴为原型，' +
    '采用数字艺术精心铸造，全球限量 30000 份，每一份均拥有唯一链上编号。</p>',
  purchase_information:
    '<p>1. 本藏品为虚拟数字商品，一经购买不支持退换；</p>' +
    '<p>2. 购买成功后藏品将自动发放至「我的」藏品；</p>' +
    '<p>3. 单个账号限购 5 份；</p>' +
    '<p>4. 请理性收藏，注意防范风险。</p>',
  batch: { id: BATCH_ID, start_time: PAST, end_time: FUTURE, open_draw: 0 },
}

/** 下单成功返回的订单（下单后跳订单详情展示） */
export const createdOrder = {
  id: 99001,
  order_id: 'DO99001',
  order_sn: 'DO2026121299001',
  order_type: 1,              // 平台订单
  order_status: 2,            // 已完成
  status: 2,
  createtime: NOW,
  price: '9.90',
  num: 1,
  total_price: '9.90',
  collection_code: ['000861'],
  goods_name: '神猴降世·烈焰典藏',
  goods_cover_image: IMG.monkey,
  collection: { ...product },
}

/** 下单接口成功响应 */
export const createOrderResult = {
  code: 1,
  msg: '下单成功',
  data: { ...createdOrder, order_id: createdOrder.order_sn },
}

/**
 * 首发三件藏品的目录（状态字段对齐 src/mock/product.js 的 MOCK_LIST），
 * 供详情页按 id 取对应数据，保证列表状态与详情状态一致：
 *   9001 烈焰典藏  has_num>0   → 正在抢购 → 立即购买
 *   9002 DO+典藏卡 start 在未来 → 敬请期待 → 发售倒计时
 *   9003 觉醒典藏  has_num=0   → 已售罄   → 已售罄按钮（不可下单）
 */
const CATALOG = {
  9001: {
    name: '神猴降世·烈焰典藏', image: IMG.monkey, price: '9.90',
    total_num: 30000, has_num: 12000, release_time: 1796897880,
    batch: { id: 5, start_time: PAST, end_time: FUTURE, open_draw: 0 },
  },
  9002: {
    name: '数字权益典藏卡·DO+', image: IMG.card, price: '19.90',
    total_num: 5000, has_num: 5000, release_time: 1800000000,
    batch: { id: 6, start_time: 1800000000, end_time: FUTURE, open_draw: 0 },
  },
  9003: {
    name: '神猴降世·觉醒典藏', image: IMG.monkey, price: '99.00',
    total_num: 1000, has_num: 0, release_time: PAST,
    batch: { id: 7, start_time: PAST, end_time: FUTURE, open_draw: 0 },
  },
}

/**
 * 按首发列表 id 返回对应藏品的详情数据（mock）。
 * - 主角 9001 直接复用完整 product，保证既有购买流程不变。
 * - 其余藏品以 product 为字段模板，覆盖名称/图/价格/数量/库存/batch，
 *   并生成对应的藏品故事文案（限量数字跟随各自 total_num）。
 */
export function getProductById(id) {
  const pid = Number(id)
  const meta = CATALOG[pid]
  if (!meta || pid === PURCHASE_ID) return { ...product }
  const intro =
    `<p>「${meta.name}」为数字起源首发限定藏品，采用数字艺术精心铸造，` +
    `全球限量 ${meta.total_num} 份，每一份均拥有唯一链上编号。</p>`
  return {
    ...product,
    id: pid,
    name: meta.name,
    title: meta.name,
    main_image: meta.image,
    listimg: meta.image,
    image: meta.image,
    price: meta.price,
    total_num: meta.total_num,
    has_num: meta.has_num,
    release_time: meta.release_time,
    batch: { ...product.batch, ...meta.batch },
    introduce_image: intro,
  }
}
