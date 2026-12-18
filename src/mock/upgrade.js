/**
 * 藏品升级活动 mock 数据（默认启用，用于替代空数据的真实接口）
 * 场景：用「一件藏品」作为材料，升级为目标藏品
 *   材料：神猴降世·烈焰 / 数字权益典藏卡
 *   目标：神猴降世·觉醒典藏
 *
 * 字段结构严格对齐原站接口（POST JSON + token）：
 *   /Synthesis/upCollectionList  → { list[] }          可升级活动列表
 *   /synthesis/playInfo          → { rule_hc_result[], rule_text[] }  目标藏品/材料规则
 *   /synthesis/selectCollection  → { userHaveCollectionList[], needBuyCollectionList[] }
 *   /synthesis/collectionUpNow   → { dscj_status }      1=升级成功
 *   /synthesis/recordList        → { data[], total, last_page, per_page }  升级记录(type:2)
 *
 * 图片用本地素材：public/img/collections/
 */

export const IMG = {
  monkey: '/img/collections/collection-b.jpg',   // 神猴降世·烈焰（火焰猴）
  card: '/img/collections/collection-a.jpg',     // 数字权益典藏卡（蓝色 DO+ 卡）
}

// 活动起止（秒级时间戳，覆盖当前时间 → 状态「进行中」）
const START = 1767196800 // 2026-01-01
const END = 1830268799   // 2027-12-31

// 相对当前时间的记录时间（秒）
const NOW = Math.floor(Date.now() / 1000)

/**
 * /Synthesis/upCollectionList {page,list_rows} → data.list[]
 * 列表页按 a.play_info.start_time/end_time 判断状态
 */
export const activityList = [
  {
    id: 301,
    play_id: 301,
    name: '神猴降世·觉醒升级',
    main_image: IMG.monkey,
    classify: 'regular',
    grp: '',
    play_info: { start_time: START, end_time: END },
  },
]

/**
 * 目标藏品（rule_hc_result）
 */
export const targetInfo = {
  type: 'C',
  info: {
    id: 301,
    name: '神猴降世·觉醒典藏',
    main_image: IMG.monkey,
    total_num: 888,
  },
}

/**
 * /synthesis/playInfo → data
 * rule_text[0].collectionInfo[0].name 作为选择器标题
 */
export const playInfo = {
  image: IMG.monkey,
  title: '神猴降世·觉醒典藏',
  description:
    '消耗 1 件指定藏品，即可升级为限定藏品「神猴降世·觉醒典藏」。升级成功后，原材料藏品将被销毁，请谨慎操作。',
  batch_enabled: 0,
  rule_hc_result: [targetInfo],
  rule_text: [
    {
      rule_id: 1,
      number: 1,
      collection_ids: '9001,9002',
      name: '升级材料',
      collectionInfo: [{ name: '请选择升级藏品' }],
    },
  ],
}

/**
 * 可作为升级材料的持仓藏品
 */
export const collections = {
  A: {
    id: 9001,
    collection_code: '000861',
    name: '神猴降世·烈焰',
    main_image: IMG.monkey,
    listimg: IMG.monkey,
    total_num: 1000,
    day: 30,
  },
  B: {
    id: 9002,
    collection_code: '001024',
    name: '数字权益典藏卡',
    main_image: IMG.card,
    listimg: IMG.card,
    total_num: 500,
    day: 15,
  },
}

/**
 * /synthesis/selectCollection → data
 */
export const selectCollection = {
  userHaveCollectionList: [collections.A, collections.B],
  needBuyCollectionList: [],
}

/**
 * /synthesis/collectionUpNow → data.dscj_status（1=成功）
 */
export const collectionUpNow = { code: 1, data: { dscj_status: 1 } }

/**
 * /synthesis/recordList {type:2} → 升级记录
 */
export const recordList = [
  {
    id: 5001,
    result_status: 1,
    create_time: NOW - 3600,
    result: [{ name: '神猴降世·觉醒典藏', main_image: IMG.monkey }],
    consume: [{ name: '神猴降世·烈焰', main_image: IMG.monkey }],
  },
  {
    id: 5002,
    result_status: 0,
    create_time: NOW - 86400,
    result: [],
    consume: [{ name: '数字权益典藏卡', main_image: IMG.card }],
  },
  {
    id: 5003,
    result_status: 1,
    create_time: NOW - 172800,
    result: [{ name: '神猴降世·觉醒典藏', main_image: IMG.monkey }],
    consume: [{ name: '神猴降世·烈焰', main_image: IMG.monkey }],
  },
]
