/**
 * 盲盒详情 mock 数据源（复刻工程 · 零原站依赖）
 * ------------------------------------------------------------------
 * 对应原站 GET /box/blind_box/BoxDetail/ids/{id}（首发资产盲盒卡片点进）
 * 字段严格对齐 BoxDetail.vue 模板：
 *   id / name / main_image / series{name} / total_num / price / has_num /
 *   release_time / end_time / introduce_image / purchase_information
 * 状态机（页面 bo）：has_num==0→已售罄；now<release_time→发售倒计时；now>end_time→已售罄；否则立即购买。
 * 图片全部用本地 /img/...，不拼原站 CDN。
 */

const IMG_MONKEY = '/img/collections/collection-b.jpg'     // 火焰猴封面
const IMG_COVER = '/img/product/shenhou-cover.jpg'          // 神猴降世盲盒封面
const NOW = Math.floor(Date.now() / 1000)

/**
 * 盲盒列表（在售 / 售罄 / 未开始 三种状态各一，覆盖页面三个按钮态）
 * release_time 用过去时间保证默认 in 售卖态；end_time 用未来时间（2027 年底）
 */
export const BOX_LIST = [
  {
    id: 9101,
    name: '神猴降世·星耀盲盒',
    main_image: IMG_COVER,
    series: { name: '神猴降世' },
    total_num: 500,
    price: '99.00',
    has_num: 128,
    release_time: 1767196800,   // 2026-01-01 已发售
    end_time: 1830268799,        // 2027-12-31
    introduce_image: '<p>每一份盲盒均内含一枚限量数字藏品，来自神猴降世系列。开启未知，遇见属于你的那份惊喜。</p><p>盲盒内藏品随机发放，稀有款概率以官方公示为准。</p>',
    purchase_information: '<p>1. 购买后可在「我的资产」中查看并开启盲盒；<br>2. 盲盒一经售出，不支持退款；<br>3. 藏品随机发放，以实际开盒结果为准。</p>'
  },
  {
    id: 9102,
    name: '数字权益·水晶盲盒',
    main_image: IMG_MONKEY,
    series: { name: '数字权益' },
    total_num: 1000,
    price: '49.00',
    has_num: 0,                  // 已售罄
    release_time: 1767196800,
    end_time: 1830268799,
    introduce_image: '<p>数字权益系列水晶盲盒，内含随机数字权益藏品，限量发行。</p>',
    purchase_information: '<p>1. 盲盒一经售出不支持退款；<br>2. 藏品随机发放，以实际开盒结果为准。</p>'
  },
  {
    id: 9103,
    name: 'DO+ 会员·星耀盲盒',
    main_image: IMG_MONKEY,
    series: { name: 'DO+ 会员' },
    total_num: 300,
    price: '199.00',
    has_num: 300,
    release_time: 1830268800,    // 2028-01-01 未开始 → 发售倒计时
    end_time: 1893456000,
    introduce_image: '<p>DO+ 会员专属星耀盲盒，内含会员限定数字藏品，敬请期待。</p>',
    purchase_information: '<p>1. 发售前可预览，发售后方可购买；<br>2. 盲盒一经售出不支持退款。</p>'
  }
]

/** 盲盒 id 集合（供确认订单页判断是否盲盒） */
export const BOX_IDS = BOX_LIST.map((x) => x.id)

/** 按 id 精确取盲盒详情；无 id / 未命中用默认第一条（在售态） */
export function getBoxDetail(id) {
  return BOX_LIST.find((x) => x.id === Number(id)) || BOX_LIST[0]
}

/**
 * 确认订单页商品数据：盲盒 → 盲盒数据并标注 goods_type='BOX'；否则走藏品 purchase.js。
 * 字段对齐 OrderSubmit 模板：name/listimg/price/total_num/has_num/release_time/batch/purchasing_num
 */
export function getBoxProductForOrder(id) {
  const b = getBoxDetail(id)
  return {
    ...b,
    title: b.name,
    listimg: b.main_image,
    image: b.main_image,
    purchasing_num: 0,
    goods_type: 'BOX',
    batch: { id: b.id, start_time: b.release_time, end_time: b.end_time, open_draw: 0 }
  }
}

/** 盲盒列表（供列表页/后续扩展） */
export const boxList = BOX_LIST.map((b) => ({
  id: b.id,
  name: b.name,
  listimg: b.main_image,
  price: b.price,
  total_num: b.total_num,
  has_num: b.has_num,
  release_time: b.release_time,
  goods_type: 3,   // BOX
  batch: { start_time: b.release_time, end_time: b.end_time, open_draw: 0 }
}))

/**
 * 市场盲盒详情（对齐 MarketBoxDetail.vue 模板，复刻工程 · 零原站依赖）
 * 接口：POST /market/market/MarketDetail/ids/{id}（与藏品详情同路径，盲盒 id 走本函数）
 *   info:{ id, price, goods_type, product:{ name, main_image, total_num, series{name},
 *          series_name, collectionlist[{id,name,listimg}], introduce_image, purchase_information } }
 * 说明：
 *  - price 为市场寄售价（略高于首发价），区别于首发资产页原价；
 *  - 任意 id（含市场挂单列表传来的挂单 id）均返回一份盲盒详情，保证从挂单列表点进来有数据；
 *  - 图片全部本地 /img/...，不拼原站 CDN。
 */
const MARKET_BOX_INCLUDES = ['/img/collections/collection-a.jpg', '/img/collections/collection-b.jpg']

export function getMarketBoxDetail(id) {
  const b = getBoxDetail(id)                       // 未命中 id 时默认第一条（在售态）
  const listingId = Number(id) || b.id             // 市场挂单 id 原样透传，供下单链路使用
  const seriesName = b.series?.name || '盲盒系列'
  const basePrice = Number(b.price) || 99
  return {
    id: listingId,
    price: (basePrice * 1.15).toFixed(2),
    goods_type: 1,
    product: {
      id: b.id,
      name: b.name,
      main_image: b.main_image,
      listimg: b.main_image,
      total_num: b.total_num,
      series: { name: seriesName },
      series_name: seriesName,
      is_like: 0,
      collectionlist: [
        { id: 1, name: `${seriesName}·典藏款`, listimg: MARKET_BOX_INCLUDES[0] },
        { id: 2, name: `${seriesName}·隐藏款`, listimg: MARKET_BOX_INCLUDES[1] }
      ],
      introduce_image: b.introduce_image || '<p>每一份盲盒均内含一枚限量数字藏品，开启未知，遇见惊喜。</p>',
      purchase_information: b.purchase_information || '<p>1. 盲盒一经售出不支持退款；<br>2. 藏品随机发放，以实际开盒结果为准。</p>'
    }
  }
}
