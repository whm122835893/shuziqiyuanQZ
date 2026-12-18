/**
 * 藏品申购全链路 mock（默认启用，页面 ?real=1 才走真实接口）
 * ------------------------------------------------------------------
 * 场景：首发日历第四件「申购中」藏品，采用摇号中签机制。
 * 链路：
 *   1) 首发列表「申购中」卡 → 详情页（open_draw=1 渲染申购区）
 *   2) 详情页「立即申购」 → 确认订单（isShenBuy=true，用 draw_price）
 *   3) 点「确认申购」 → 生成申购订单 → 申购订单详情（展示中签/未中签码）
 *   4) 详情页「申购规则」→ shenRules 页（读 localStorage.shenRules）
 *   5) 我的订单 → 申购订单 tab → 申购订单列表 → 详情
 *
 * 字段严格对齐原站 app-service.js（组件 ko / Sr / Lr / Eo）。
 * 图片全部本地素材。运行时零原站请求。
 */

const NOW = Math.floor(Date.now() / 1000)
export const IMG = { monkey: '/img/collections/collection-b.jpg', avatar: '/img/info/logo.png' }

export const SHENBUY_ID = 9004
export const SHENBUY_BATCH_ID = 8

// 申购时间线（秒级时间戳，对齐原站 batch 字段与首发列表）
// 2026-12-10 10:00 开始 / 12-20 18:00 结束 / 12-22 10:00 开奖 / 12-25 18:00 结束
// 当前 2026-12-12 处于「申购进行中」
export const SIGN_UP_START = 1796868000
export const SIGN_UP_END = 1797760800
export const DRAW_TIME = 1797904800
export const END_TIME = 1798192800

/**
 * 申购藏品详情。原站详情页 ko 从 product.batch 读所有申购字段，
 * 所以申购字段既放 batch 内，也平铺一份到顶层，方便各页消费。
 */
export const product = {
  id: SHENBUY_ID,
  name: '神猴降世·星耀申购典藏',
  title: '神猴降世·星耀申购典藏',
  main_image: IMG.monkey,
  listimg: IMG.monkey,
  image: IMG.monkey,
  price: '199.00',
  draw_price: '88.00',
  total_num: 1000,
  has_num: 1000,
  purchasing_num: 5,
  goods_type: 2,
  release_time: 1796868000,
  collection_code: '009004',
  series: { id: 1, name: '神猴降世' },
  series_name: '神猴降世',
  publisher: { user: { nickname: '数字起源官方', avatar: IMG.avatar } },
  introduce_image:
    '<p>「神猴降世·星耀申购典藏」为数字起源重磅申购藏品，采用摇号中签机制公平发行，' +
    '全球限量 1000 份，申购价格 88 元/份，每个账号最多申购 5 份。</p>',
  purchase_information:
    '<p>1. 申购采用摇号中签机制，中签结果将于申购结束后统一公布；</p>' +
    '<p>2. 申购时需确保账户余额充足，未中签金额将全额原路退回；</p>' +
    '<p>3. 单个账号限申购 5 份，按实名信息计算；</p>' +
    '<p>4. 退款将在申购结束后 1-3 个工作日内完成。</p>',
  apply_rule:
    '<p>申购采用摇号中签机制，中签结果将于申购结束后统一公布，请留意账户通知。' +
    '未中签的申购金额将全额原路退回。</p>',
  batch: {
    id: SHENBUY_BATCH_ID,
    start_time: 1796868000,
    end_time: END_TIME,
    open_draw: 1,              // 申购/抽签类标识
    draw_price: '88.00',
    max_buy_draw_num: 5,
    can_buy_draw_num: 5,
    draw_exchange_limit: 10,   // 申购码兑换上限
    collection_exchange_num: 0,
    draw_invite_limit: 5,      // 邀请好友助力上限
    share_num: 2,
    sign_up_start_time: SIGN_UP_START,
    sign_up_end_time: SIGN_UP_END,
    draw_time: DRAW_TIME
  }
}

/** 申购码（详情页 drawMyCode）：已提交 2 个申购申请，1 中签 1 未中签 */
export const codeInfo = {
  my_code: [
    { id: 1, code: '88234567', whether: 1 }, // 1 中签
    { id: 2, code: '88234568', whether: 0 }  // 0 未中签
  ],
  whether_res: 1
}

/** 申购订单列表（/order/order/drawOrderList） */
export const drawOrderList = [
  {
    id: 40018,
    order_id: 40018,
    order_sn: 'SG20261210888840018',
    order_type: 3,
    order_status: 2,
    order_status_text: '已中签',
    createtime: NOW - 7200,
    num: 2,
    price: '88.00',
    total_price: '176.00',
    pay_way: 'huifu',
    goods_name: '神猴降世·星耀申购典藏',
    goods_cover_image: IMG.monkey,
    icon: '/img/huifu.png',
    collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey }
  },
  {
    id: 40019,
    order_id: 40019,
    order_sn: 'SG20261210888840019',
    order_type: 3,
    order_status: 1,
    order_status_text: '申购中',
    createtime: NOW - 86400,
    num: 1,
    price: '88.00',
    total_price: '88.00',
    pay_way: 'huifu',
    goods_name: '神猴降世·星耀申购典藏',
    goods_cover_image: IMG.monkey,
    icon: '/img/huifu.png',
    collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey }
  },
  {
    id: 40020,
    order_id: 40020,
    order_sn: 'SG20261210888840020',
    order_type: 3,
    order_status: 3,
    order_status_text: '未中签',
    createtime: NOW - 172800,
    num: 3,
    price: '88.00',
    total_price: '264.00',
    pay_way: 'huifu',
    goods_name: '神猴降世·星耀申购典藏',
    goods_cover_image: IMG.monkey,
    icon: '/img/huifu.png',
    collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey }
  }
]

/** 申购订单列表按状态过滤（tab chips：0=全部 1=申购中 2=已中签 3=未中签 4=已退款） */
export function getDrawOrders(status = 0) {
  const arr = drawOrderList
  return Number(status) === 0 ? arr : arr.filter((o) => o.order_status === Number(status))
}

/** 申购订单详情（/order/order/drawOrderDetail）：items 展示每个申购码中签状态 */
export const drawOrderDetail = {
  order_id: 40018,
  order_sn: 'SG20261210888840018',
  order_type: 3,
  order_status: 2,
  order_status_text: '已中签',
  createtime: NOW - 7200,
  price: '88.00',
  num: 2,
  total_price: '176.00',
  pay_way: 'huifu',
  refund_price: '0',
  icon: '/img/huifu.png',
  collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
  items: [
    { id: 1, code: '88234567', status: 1, status_text: '申购成功' },
    { id: 2, code: '88234568', status: 0, status_text: '申购失败' }
  ]
}

/** 申购下单成功响应（复用 CreateOrder 路径，返回申购订单 id） */
export const createDrawOrderResult = {
  code: 1,
  msg: '申购成功',
  data: { ...drawOrderDetail, order_id: 40018 }
}

/**
 * 申购订单详情按 id 取数（页面级 useMock 与拦截层共用）。
 * 状态覆盖 1待支付/2已完成(已中签)/3订单已取消/4已退款/5转入中/6待退款。
 * items 为每个申购码的中签状态：0失败(红)/1成功(绿)/默认(深灰)。
 * 字段严格对齐详情页模板（ShenBuyDetail.vue）：order_sn/order_type/order_status/
 * order_status_text/createtime/price/num/total_price/pay_way/refund_price/icon/
 * collection{name,main_image}/items[{id,code,status,status_text}]。图片全本地。
 */
const SHEN_DETAILS = [
  {
    order_id: 40018, order_sn: 'SG20261210888840018', order_type: 3,
    order_status: 2, order_status_text: '已完成', createtime: NOW - 7200,
    price: '88.00', num: 2, total_price: '176.00', pay_way: 'huifu', refund_price: '0',
    icon: '/img/huifu.png', collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
    items: [
      { id: 1, code: '88234567', status: 1, status_text: '申购成功' },
      { id: 2, code: '88234568', status: 0, status_text: '申购失败' }
    ]
  },
  {
    order_id: 40019, order_sn: 'SG20261210888840019', order_type: 3,
    order_status: 1, order_status_text: '待支付', createtime: NOW - 300,
    price: '88.00', num: 1, total_price: '88.00', pay_way: 'huifu', refund_price: '0',
    icon: '/img/huifu.png', collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
    items: [{ id: 1, code: '88234569', status: 2, status_text: '待开奖' }]
  },
  {
    order_id: 40020, order_sn: 'SG20261210888840020', order_type: 3,
    order_status: 4, order_status_text: '已退款', createtime: NOW - 172800,
    price: '88.00', num: 3, total_price: '264.00', pay_way: 'huifu', refund_price: '264.00',
    icon: '/img/huifu.png', collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
    items: [
      { id: 1, code: '88234570', status: 0, status_text: '申购失败' },
      { id: 2, code: '88234571', status: 0, status_text: '申购失败' },
      { id: 3, code: '88234572', status: 0, status_text: '申购失败' }
    ]
  },
  {
    order_id: 40021, order_sn: 'SG20261210888840021', order_type: 3,
    order_status: 5, order_status_text: '转入中', createtime: NOW - 3600,
    price: '88.00', num: 1, total_price: '88.00', pay_way: 'huifu', refund_price: '0',
    icon: '/img/huifu.png', collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
    items: [{ id: 1, code: '88234573', status: 1, status_text: '申购成功' }]
  },
  {
    order_id: 40022, order_sn: 'SG20261210888840022', order_type: 3,
    order_status: 6, order_status_text: '待退款', createtime: NOW - 86400,
    price: '88.00', num: 2, total_price: '176.00', pay_way: 'huifu', refund_price: '176.00',
    icon: '/img/huifu.png', collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
    items: [
      { id: 1, code: '88234574', status: 0, status_text: '申购失败' },
      { id: 2, code: '88234575', status: 0, status_text: '申购失败' }
    ]
  },
  {
    order_id: 40023, order_sn: 'SG20261210888840023', order_type: 3,
    order_status: 3, order_status_text: '订单已取消', createtime: NOW - 259200,
    price: '88.00', num: 1, total_price: '88.00', pay_way: 'huifu', refund_price: '0',
    icon: '/img/huifu.png', collection: { name: '神猴降世·星耀申购典藏', main_image: IMG.monkey },
    items: [{ id: 1, code: '88234576', status: 2, status_text: '已取消' }]
  }
]

/** 按 order_id 取申购订单详情，找不到回退第一条（避免详情空白） */
export function getShenBuyOrderDetail(id) {
  return SHEN_DETAILS.find((o) => o.order_id === Number(id)) || SHEN_DETAILS[0]
}
