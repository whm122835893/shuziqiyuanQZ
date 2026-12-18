/**
 * 首发资产（发售日历）mock 数据 —— 兜底用
 * 场景：真实接口 GET /box/blind_box/list 后端数据源空了（code:1 data:[]）
 *       本 mock 只在接口返回空/失败时启用；接口恢复后自动切回真实数据，无需改代码。
 *
 * 字段结构严格对齐原站 getProductList() 返回的商品对象：
 *   id / name / listimg / price / total_num / has_num / release_time / goods_type / batch{...}
 * 状态机（源码 bo）：has_num==0→已售罄；now<batch.start_time→敬请期待；
 *                   now>batch.end_time→已售罄；否则 正在抢购
 * 抽签类 batch.open_draw → 已结束/已抽签/进行中/未开始
 *
 * 图片用本地素材：public/img/collections/
 */

export const IMG = {
  monkey: '/img/collections/collection-b.jpg', // 神猴降世·烈焰（火焰猴）
  card: '/img/collections/collection-a.jpg',   // 数字权益典藏卡（蓝色 DO+ 卡）
}

// 覆盖当前时间（2026-12-12）的时间戳
const PAST = 1767196800      // 2026-01-01 00:00:00
const FUTURE = 1830268799    // 2027-12-31 23:59:59
const LATER = 1800000000     // 2027-01-15 左右

export const MOCK_LIST = [
  // 0) 盲盒商品（goods_type=1，点进 BoxDetail 盲盒详情页；数据同源 src/mock/box.js 9101）
  {
    id: 9101,
    name: '神猴降世·星耀盲盒',
    listimg: '/img/product/shenhou-cover.jpg',
    price: '99.00',
    total_num: 500,
    has_num: 128,
    release_time: 1767196800,   // 2026-01-01 已发售
    goods_type: 1,              // BOX → 点进 BoxDetail
    batch: { id: 9, start_time: 1767196800, end_time: 1830268799, open_draw: 0 },
  },
  // 1) 正在抢购：发售时间已过、批次未结束、有余量
  {
    id: 9001,
    name: '神猴降世·烈焰典藏',
    listimg: IMG.monkey,
    price: '9.90',
    total_num: 30000,
    has_num: 12000,
    release_time: 1796897880,   // 2026-12-10 18:18
    goods_type: 2,              // 藏品（非 BOX，点击进 CollectionDetail）
    batch: { id: 5, start_time: PAST, end_time: FUTURE, open_draw: 0 },
  },
  // 2) 敬请期待：发售时间在未来
  {
    id: 9002,
    name: '数字权益典藏卡·DO+',
    listimg: IMG.card,
    price: '19.90',
    total_num: 5000,
    has_num: 5000,
    release_time: LATER,
    goods_type: 2,
    batch: { id: 6, start_time: LATER, end_time: FUTURE, open_draw: 0 },
  },
  // 3) 已售罄：无余量
  {
    id: 9003,
    name: '神猴降世·觉醒典藏',
    listimg: IMG.monkey,
    price: '99.00',
    total_num: 1000,
    has_num: 0,
    release_time: PAST,
    goods_type: 2,
    batch: { id: 7, start_time: PAST, end_time: FUTURE, open_draw: 0 },
  },
  // 4) 申购中：抽签类（open_draw=1），按签期显示「进行中」
  {
    id: 9004,
    name: '神猴降世·星耀申购典藏',
    listimg: IMG.monkey,
    price: '199.00',
    total_num: 1000,
    has_num: 1000,
    release_time: 1796868000,   // 2026-12-10 10:00
    goods_type: 2,
    batch: {
      id: 8,
      start_time: 1796868000,
      end_time: 1798192800,
      open_draw: 1,
      sign_up_start_time: 1796868000,
      sign_up_end_time: 1797760800,
      draw_time: 1797904800
    },
  },
]
