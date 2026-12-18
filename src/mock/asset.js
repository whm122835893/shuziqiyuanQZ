/**
 * 资产模块统一 mock 数据源（复刻工程 · 不依赖原站）
 * ------------------------------------------------------------------
 * 覆盖 6 个页面（独立三tab资产首页 AssetsIndex 已删，改由 Mine 内嵌资产区复用 getMyAssets）：
 *   Mine(内嵌资产区)         我的藏品首页   POST /user_collection/user_collection/antMycollection
 *   AssetsDetailList         资产明细列表   detail/ids/{id} + getDetail + openbox/openBoxs + batchchangeMarketGoods
 *   AssetsCollectionDetail   藏品详情       detail/ids/{id} + changeMarketGoods
 *   AssetsSell              寄售藏品       detail/ids/{id} + show_resale_money + resale/batch_resale
 *   AssetsBoxDetail         盲盒详情       detail/ids/{id} + openbox + changeMarketGoods
 *   AssetsBoxResult         开盒结果(单)   读 localStorage openReslut
 *   AssetsBoxResultList     开盒结果(多)   读 localStorage openReslutList
 * 图片一律本地 /img/...，页面 imgUrl 对 /img/ 开头原样直出。
 */
import { ok, page } from './data'

const IMG_MONKEY = '/img/collections/collection-b.jpg' // 神猴降世·烈焰（火焰猴）
const IMG_CARD = '/img/collections/collection-a.jpg'   // 数字权益典藏卡（蓝色 DO+）
const IMG_AVATAR = '/img/info/logo.png'

const SERIES = '神猴降世'
const introHtml = '<p>每一件数字藏品都是独一无二的数字资产，拥有专属编号与上链凭证。藏品以先行者之姿，探索数字收藏新纪元。</p>'
const noticeHtml = '<p>数字藏品为虚拟商品，一经售出不支持退换。请理性收藏，注意风险。</p>'

/**
 * 资产行：types=2 藏品 / types=1 盲盒 / types=3 已出售
 * 字段对齐 Mine 内嵌资产区列表卡 + openAsset 传参（原 AssetsIndex 已删）：
 *   id/collection_id/num/sell_num/collection_code/zst_list[0](估值单价)/collection{name,listimg,total_num}
 * 同时承载明细页所需状态：status(1持有/2寄售中)、user_hash、weither_resale、is_lock、market_goods
 */
const makeRow = ({ id, name, image, code, types, num, sellNum, val, status = 1, weitherResale = 0, isLock = false, hasHash = true }) => {
  const collectionId = types === 2 ? 5000 + (id % 100) : 0
  return {
    id,
    collection_id: collectionId,
    num,
    sell_num: sellNum,
    collection_code: code,
    // 资产估值单价（源码 So 组件算法 zst_list[0] × num）
    zst_list: [val],
    status,
    user_hash: hasHash ? '0x8f2a...c91d' : '',
    weither_resale: weitherResale,
    is_lock: isLock,
    market_goods: status === 2 && !isLock ? { id: 20000 + id } : null,
    market_goods_id: status === 2 && !isLock ? 20000 + id : 0,
    from_price: Number((val * 0.8).toFixed(2)),
    collection: {
      id: collectionId || id,
      name,
      listimg: image,
      main_image: image,
      total_num: 30000,
      series_name: SERIES,
      series: { name: SERIES },
      reprice_limit: 9999,
      weither_resale: weitherResale,
      is_lock: isLock,
      introduce_image: introHtml,
      purchase_information: noticeHtml
    }
  }
}

/* ============ 我的藏品（types=2）/ 盲盒（types=1）/ 已出售（types=3） ============ */
export const MY_COLLECTIONS = [
  makeRow({ id: 8101, name: '神猴降世·烈焰典藏', image: IMG_MONKEY, code: '000861', types: 2, num: 2, sellNum: 0, val: 1288 }),
  makeRow({ id: 8102, name: '数字权益典藏卡·DO+', image: IMG_CARD, code: '001024', types: 2, num: 1, sellNum: 0, val: 268 }),
  makeRow({ id: 8103, name: '神猴降世·觉醒典藏', image: IMG_MONKEY, code: '002156', types: 2, num: 3, sellNum: 1, val: 999, status: 2 }),
  makeRow({ id: 8104, name: 'DO+ 会员数字徽章', image: IMG_CARD, code: '003402', types: 2, num: 1, sellNum: 0, val: 58, hasHash: false })
]

export const MY_BOXES = [
  makeRow({ id: 8201, name: '神猴降世·盲盒', image: IMG_MONKEY, code: 'BL0001', types: 1, num: 3, sellNum: 0, val: 199 }),
  makeRow({ id: 8202, name: '数字权益·惊喜盒', image: IMG_CARD, code: 'BL0002', types: 1, num: 1, sellNum: 0, val: 88, isLock: true })
]

export const SOLD_ASSETS = [
  makeRow({ id: 8301, name: '数字起源·创世纪念', image: IMG_MONKEY, code: '000001', types: 3, num: 1, sellNum: 0, val: 1999, status: 3 })
]

// 盲盒内含藏品（AssetsBoxDetail 的 collection_list）
const BOX_CONTENTS = [
  { name: '神猴降世·烈焰典藏', main_image: IMG_MONKEY, listimg: IMG_MONKEY, collection_code: '000861', total_num: 30000 },
  { name: '数字权益典藏卡·DO+', main_image: IMG_CARD, listimg: IMG_CARD, collection_code: '001024', total_num: 30000 },
  { name: 'DO+ 会员数字徽章', main_image: IMG_CARD, listimg: IMG_CARD, collection_code: '003402', total_num: 30000 }
]

const ALL_ROWS = [...MY_COLLECTIONS, ...MY_BOXES, ...SOLD_ASSETS]

/** 按资产行 id / collection.id / 子项 id 定位（子项 id = 资产行 id×100+i） */
const findRow = (key) => {
  const k = Number(key)
  return ALL_ROWS.find((r) => Number(r.id) === k || Number(r.collection.id) === k)
    || ALL_ROWS.find((r) => Math.floor(k / 100) === Number(r.id))
    || MY_COLLECTIONS[0]
}

/** 我的藏品首页按 tab 过滤（types=2/1/3） */
export const getMyAssets = (types) => {
  const rows = types === 1 ? MY_BOXES : types === 3 ? SOLD_ASSETS : MY_COLLECTIONS
  return page(rows, 20)
}

/** 由资产行 id 生成明细（detail/ids/{id} 精确取数，供 3 个详情页共用） */
export const getAssetDetailById = (id) => {
  const row = findRow(id)
  const isBox = row.collection_id === 0 || MY_BOXES.some((b) => b.id === row.id)
  const detail = {
    id: row.id,
    collection_id: row.collection_id,
    collection_code: row.collection_code,
    type: isBox ? 1 : 2,
    status: row.status,
    user_hash: row.user_hash,
    weither_resale: row.weither_resale,
    is_lock: row.is_lock,
    market_goods: row.market_goods,
    market_goods_id: row.market_goods_id,
    blind_box_id: isBox ? 9101 : undefined,
    from_price: row.from_price,
    num: row.num,
    sell_num: row.sell_num,
    user: { avatar: IMG_AVATAR, nickname: '数字收藏家' },
    product: {
      ...row.collection,
      id: row.collection.id,
      hasNum: row.num,
      saling_num: row.sell_num,
      batch_up: row.sell_num,
      // 盲盒才有内含藏品列表
      collection_list: isBox ? BOX_CONTENTS : undefined
    }
  }
  return ok(detail)
}

/**
 * 资产明细列表 getDetail：返回 collection 汇总 + 子藏品列表
 * 子列表 status：1 持有 / 2 寄售中；is_link/is_lock 控制批量选择
 */
export const getAssetSubList = (id, types) => {
  const row = findRow(id)
  const list = []
  for (let i = 0; i < row.num; i++) {
    const resale = i < row.sell_num
    list.push({
      id: row.id * 100 + i,
      collection_code: row.collection_code,
      from_price: row.from_price,
      status: resale ? 2 : 1,
      is_link: 1,
      is_lock: row.is_lock ? 1 : 0,
      market_goods: resale ? { id: 20000 + row.id * 100 + i } : null
    })
  }
  return ok({
    collection: {
      id: row.collection.id,
      num: row.num,
      saling_num: row.sell_num,
      listimg: row.collection.listimg,
      batch_up: row.sell_num,
      weither_resale: row.weither_resale
    },
    list: page(list, 30)
  })
}

/** 寄售费率配置 show_resale_money */
export const getResaleConfig = (id) => ok({
  pay_platform_service_rate: 0.02,
  share_proportion_rate: 0.01,
  low_price: 80,
  low_price_text: '当前地板价 80 元',
  last_deal_price: 128,
  price_price_ratio: 80
})

/** 开盒结果（openbox 单个 / openBoxs 批量），字段对齐结果页的 main_image/name/collection_code */
const openResult = (i = 0) => ({
  id: 910100 + i,
  name: BOX_CONTENTS[i % BOX_CONTENTS.length].name,
  main_image: BOX_CONTENTS[i % BOX_CONTENTS.length].main_image,
  listimg: BOX_CONTENTS[i % BOX_CONTENTS.length].main_image,
  collection_code: BOX_CONTENTS[i % BOX_CONTENTS.length].collection_code
})
export const openBoxOne = () => ok(openResult(0))
export const openBoxAll = () => ok([openResult(0), openResult(1), openResult(2)])

/** 寄售提交 / 下架：统一返回成功 */
export const resaleSubmit = () => ok({ password_error: 0 })
export const changeMarketGoods = () => ok({})
