/**
 * 全站 mock 数据源（复刻工程 · 不依赖原站）
 * ------------------------------------------------------------------
 * 所有字段结构严格对齐原站接口返回值（从 app-service.js 逆向提取）。
 * 图片一律用本地素材 /img/... （config.imgUrl 对 /img/ 开头原样返回）。
 * 本文件由 src/mock/request.js 的 fetch 拦截层按接口路径分发。
 */

// 本地藏品图（下载自原站 CDN）
const IMG_MONKEY = '/img/collections/collection-b.jpg' // 神猴降世·烈焰（火焰猴）
const IMG_CARD = '/img/collections/collection-a.jpg'   // 数字权益典藏卡（蓝色 DO+）
const IMG_BRAND = '/img/info/logo.png'

const NOW = Math.floor(Date.now() / 1000)

/* ============ 用户 / 鉴权 ============ */
export const userinfo = {
  id: 10752,
  token: 'mock-token-digital-origin-10752',
  nickname: '数字收藏家',
  mobile: '17587881293',
  avatar: IMG_BRAND,
  crystal_yellow: 1280,
  crystal_purple: 560,
  crystal_blue: 320,
  yellow_crystal: 1280,
  purple_crystal: 560,
  blue_crystal: 320,
  level: 3,
  is_vip: 1,
  invite_code: 'RLPM7FHDNC',
  realname: 1,
  real_name_authentication: 1,   // 实名认证态：0=未认证，1=已认证（对齐原站 userInfo.real_name_authentication）
  // 已认证态卡片右侧脱敏值（源码绑定 a.real_name / a.id_card；取自真实接口实测）
  real_name: '王*绵',
  id_card: '520******838',
  pay_password: 1,
  balance: '2680.00'
}

/* ============ 通用藏品池 ============ */
const collection = (id, name, image, code, price) => ({
  id, name, title: name,
  main_image: image, listimg: image, image, cover: image,
  collection_code: code, code,
  price, floor_price: price, price_num: price,
  total_num: 30000, has_num: 30000 - id,
  series_name: '神猴降世', series_id: 1,
  goods_type: 2,
  create_time: NOW - id * 3600,
  add_time: NOW - id * 3600,
  status: 1, is_sale: 1,
  introduce_image: '<p>数字藏品详情，全球限量发行，专属编号。</p>',
  purchase_information: '<p>购买须知：数字藏品为虚拟商品，一经售出不支持退换。</p>'
})

export const collections = [
  collection(5001, '神猴降世·烈焰典藏', IMG_MONKEY, '000861', '9.90'),
  collection(5002, '数字权益典藏卡·DO+', IMG_CARD, '001024', '19.90'),
  collection(5003, '神猴降世·觉醒典藏', IMG_MONKEY, '002156', '99.00'),
  collection(5004, 'DO+ 会员数字徽章', IMG_CARD, '003402', '29.90'),
  collection(5005, '数字起源·创世纪念', IMG_MONKEY, '000001', '199.00')
]

/* ============ 商品（潮流商场 / crystal_goods） ============ */
const goods = (id, name, image, price) => ({
  id, name, title: name,
  main_image: image, listimg: image, image,
  crystal_type: 'yellow',
  price, sell_price: price, original_price: Number(price) * 2,
  total_num: 500, has_num: 500 - id,
  sales: 120 + id, stock: 500 - id,
  status: 1, type: 1,
  create_time: NOW - id * 7200
})
export const goodsList = [
  goods(6001, '神猴降世·烈焰典藏', IMG_MONKEY, '880'),
  goods(6002, '数字权益典藏卡·DO+', IMG_CARD, '1280'),
  goods(6003, 'DO+ 会员数字徽章', IMG_CARD, '560'),
  goods(6004, '数字起源·创世纪念', IMG_MONKEY, '2680')
]

/* ============ 订单 ============ */
const order = (id, name, image, amount) => ({
  id, order_id: `DO${String(20261200000000 + id)}`,
  order_sn: `DO${String(20261200000000 + id)}`,
  name, title: name,
  main_image: image, listimg: image, image,
  price: amount, order_amount: amount, total_amount: amount, pay_amount: amount,
  num: 1, goods_num: 1,
  order_type: 1,
  status: 1, order_status: 1, pay_status: 1,
  create_time: NOW - id * 86400,
  add_time: NOW - id * 86400,
  goods: [{ id, name, main_image: image, num: 1, price: amount }],
  collection: collection(id + 4000, name, image, `0008${id}`, amount)
})
export const orders = [
  order(7001, '神猴降世·烈焰典藏', IMG_MONKEY, '9.90'),
  order(7002, '数字权益典藏卡·DO+', IMG_CARD, '19.90'),
  order(7003, 'DO+ 会员数字徽章', IMG_CARD, '29.90')
]

/* ============ 公告（统一数据源 src/mock/notice.js） ============ */
import { NOTICE_LIST as noticeList, getNoticeById as getNoticeByIdFn } from './notice'
export const notices = noticeList
export const getNoticeById = getNoticeByIdFn

/* ============ 团队 ============ */
export const teamInfo = {
  // 侧栏「我的团队」分流字段（对齐原站 team_info：my_join_team_id / is_team_leader / apply_team_status）
  // 默认未加入团队、非团队长、未申请 → 落到开通页（原站三分支的 else 支）
  apply_team_status: 0,
  team_info: {
    id: 9001, name: '数字起源先锋队', level: 2, level_name: '精英团队',
    member_count: 128, max_member: 200, create_time: NOW - 30 * 86400,
    captain: '数字收藏家', notice: '欢迎加入数字起源先锋队', status: 1,
    my_join_team_id: 0, is_team_leader: 0, apply_team_status: 0
  },
  user_count_info: [
    { id: 1, nickname: '数字收藏家', avatar: IMG_BRAND, level: 3, role: '队长', join_time: NOW - 30 * 86400 },
    { id: 2, nickname: '藏友小李', avatar: IMG_BRAND, level: 2, role: '队员', join_time: NOW - 20 * 86400 },
    { id: 3, nickname: '数字玩家', avatar: IMG_BRAND, level: 1, role: '队员', join_time: NOW - 10 * 86400 }
  ]
}
export const teamList = [
  { id: 9001, name: '数字起源先锋队', level: 2, member_count: 128, max_member: 200, status: 1, captain: '数字收藏家' },
  { id: 9002, name: '数藏联盟', level: 1, member_count: 56, max_member: 100, status: 0, captain: '联盟长' }
]

/* ============ 邀请 ============ */
export const inviteInfo = {
  all_member_count: 36,
  invite_count: 36,
  invite_code: 'RLPM7FHDNC',
  invite_num: 36,
  reward_crystal: 1280,
  my_list: [
    { id: 1, nickname: '藏友小李', avatar: IMG_BRAND, mobile: '138****6622', create_time: NOW - 86400, level: 2 },
    { id: 2, nickname: '数字玩家', avatar: IMG_BRAND, mobile: '159****3391', create_time: NOW - 172800, level: 1 },
    { id: 3, nickname: '数藏爱好者', avatar: IMG_BRAND, mobile: '186****7788', create_time: NOW - 259200, level: 1 }
  ]
}

/* ============ 签到 ============ */
export const signInfo = {
  data: Array.from({ length: 7 }, (_, i) => ({
    day: i + 1,
    status: i < 4 ? 2 : (i === 4 ? 1 : 0),
    reward: 10 * (i + 1),
    reward_name: `${10 * (i + 1)} 水晶`,
    image: '/img/lottery/crystal-yellow.png'
  })),
  continuous_days: 4,
  signed_days: 4,
  total_days: 7,
  reward: 10,
  crystal: '/img/lottery/crystal-yellow.png'
}

/* ============ 抽奖（统一走 src/mock/lottery.js） ============ */
import {
  lotteryInfo as _lotteryInfo,
  prizeList as _lotteryPrizes,
  statistics as _lotteryStatistics,
  records as _lotteryRecords,
  drawPrizes as _drawPrizes
} from './lottery'
export const lotteryInfo = _lotteryInfo
export const lotteryPrizes = _lotteryPrizes
export const lotteryStatistics = _lotteryStatistics
export const lotteryRecords = _lotteryRecords
export const drawPrizes = _drawPrizes

/* ============ 地址 ============ */
export const addressList = [
  { id: 1, name: '数字收藏家', mobile: '17587881293', province: '广东省', city: '深圳市', district: '南山区', detail: '科技园南区 1 栋', address: '广东省深圳市南山区科技园南区 1 栋', is_default: 1 },
  { id: 2, name: '数字收藏家', mobile: '17587881293', province: '北京市', city: '北京市', district: '朝阳区', detail: '建国路 88 号', address: '北京市朝阳区建国路 88 号', is_default: 0 }
]

/* ============ 会员 ============ */
export const vipList = [
  { id: 1, name: '月度会员', level: 1, price: '30', days: 30, status: 1, rights: ['专属折扣', '优先购'] },
  { id: 2, name: '年度会员', level: 2, price: '298', days: 365, status: 1, rights: ['专属折扣', '优先购', '专属客服'] }
]
export const vipReward = { reward_amount: 10, reward_crystal_type: 2, reward_name: '水晶 x10', can_claim: 1 }

/* ============ 支付方式 ============ */
export const paymentList = [
  { id: 1, name: '水晶余额', type: 'crystal', icon: '/img/lottery/crystal-yellow.png', selected: true },
  { id: 2, name: '微信支付', type: 'wechat', icon: '/img/common/WX.png', selected: false },
  { id: 3, name: '支付宝', type: 'alipay', icon: '/img/huifu.png', selected: false }
]

/* ============ 合成（复用已有 mock） ============ */
import { themeinfo, material, playInfo, collections as synthCollections, recordInfo } from './synthesis'
/* ============ 升级活动（复用已有 mock） ============ */
import {
  activityList as upgradeActivityList,
  playInfo as upgradePlayInfo,
  selectCollection as upgradeSelectCollection,
  collectionUpNow as upgradeCollectionUpNow,
  recordList as upgradeRecordList
} from './upgrade'

/* ============ 市场详情 ============ */
export const marketDetail = {
  product: { ...collection(5001, '神猴降世·烈焰典藏', IMG_MONKEY, '000861', '9.90') },
  collection_list: collections.slice(0, 3),
  introduce_image: '<p>神猴降世系列盲盒，限量发行。</p>',
  purchase_information: '<p>购买须知：虚拟商品不支持退换。</p>',
  price: '9.90', stock: 120, sales: 880,
  name: '神猴降世·烈焰典藏', main_image: IMG_MONKEY
}

/* ============ 分页工具（page 定义在文件末尾并导出） ============ */

/** 成功响应 */
export const ok = (data, msg = '成功') => ({ code: 1, msg, data })
/** 空成功 */
export const okEmpty = (msg = '成功') => ({ code: 1, msg, data: null })
/** 分页响应（列表接口用） */
export const page = (list, perPage = 30) => ({ data: list, per_page: perPage, last_page: 1, current_page: 1, total: list.length })

// 导出合成数据供路由表使用
export const synth = { themeinfo, material, playInfo, collections: synthCollections, recordInfo }

// 导出升级活动数据供拦截层使用
export const upgrade = {
  activityList: upgradeActivityList,
  playInfo: upgradePlayInfo,
  selectCollection: upgradeSelectCollection,
  collectionUpNow: upgradeCollectionUpNow,
  recordList: upgradeRecordList
}

/* ============ 首发购买流程（复用已有 mock） ============ */
import { product as purchaseProduct, createdOrder as purchaseOrder } from './purchase'
export const purchase = { product: purchaseProduct, createdOrder: purchaseOrder }

/* ============ 系统配置富文本（getConfigV2） ============ */
// 关于我们：原站实测文案（pages/setting/about，key=aboutus）
export const aboutus = '<p>秉承“响应国家文化数字化战略”的宗旨，将传统文化和数字艺术相结合，为传统文化艺术进行数字经济赋能。</p><p>数字起源致力于打造可信的数字艺术收藏与交易平台，让每一份数字藏品都拥有独一无二的权属记录与文化价值。</p>'
// 用户协议 / 隐私政策兜底文案（RichText?key=...）
export const agreement = '<p>数字起源平台协议内容。使用本平台前，请仔细阅读并同意以下条款：本平台提供的数字藏品为虚拟数字商品，不具备法定货币属性；购买后不支持退换；请勿用于任何非法用途。</p>'

/* ============ 藏品申购流程 ============ */
import {
  product as shenbuyProduct, codeInfo as shenbuyCodeInfo,
  drawOrderList as shenbuyDrawOrderList, drawOrderDetail as shenbuyDrawOrderDetail,
  getShenBuyOrderDetail
} from './shenbuy'
export const shenbuy = {
  product: shenbuyProduct,
  codeInfo: shenbuyCodeInfo,
  drawOrderList: shenbuyDrawOrderList,
  drawOrderDetail: shenbuyDrawOrderDetail,
  getShenBuyOrderDetail
}

/* ============ 订单（统一数据源 order.js，供拦截层兜底引用） ============ */
export { VIP_ORDERS, ROUTINE_ORDERS, BEG_ORDERS, getBegOrderDetail, ENTRUST_ORDERS, getEntrustBuyDetail, getEntrustSellDetail } from './order'

/* ============ 资产（统一数据源 asset.js，供拦截层兜底引用） ============ */
export {
  MY_COLLECTIONS, MY_BOXES, SOLD_ASSETS,
  getMyAssets, getAssetDetailById, getAssetSubList, getResaleConfig,
  openBoxOne, openBoxAll, resaleSubmit, changeMarketGoods
} from './asset'

export { IMG_MONKEY, IMG_CARD }
