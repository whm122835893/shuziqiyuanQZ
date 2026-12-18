/**
 * 合成活动 mock 数据（默认启用，用于替代空数据的真实接口）
 * 场景：用「两件藏品」合成一件目标藏品
 *   材料A：神猴降世·烈焰（collection-b.jpg）
 *   材料B：数字权益典藏卡（collection-a.jpg）
 *   目标：神猴降世·觉醒典藏
 *
 * 字段结构严格对齐原站接口（POST JSON + token）：
 *   /synthesis/themeinfo          → { play[] }
 *   /synthesis/material           → [{ play_id, grp, ... }]
 *   /synthesis/playInfo           → { image, title, description, rule_hc_result[], rule_text[], ... }
 *   /synthesis/selectCollection   → { userHaveCollectionList[], needBuyCollectionList[] }
 *   /synthesis/synthesizeNow      → { records[] }
 *   /synthesis/recordInfo         → { result[], consume[] }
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

// play_id = 101 的合成活动
export const PLAY_ID = '101'

/**
 * /synthesis/themeinfo { thm:1, type:2|1 } → data.play[]
 * 限时活动(type=2) 放本活动；常驻活动(type=1) 也放同一活动便于体验
 */
export const themeinfo = {
  play: [
    // 真实接口数据（play_id=28）：标题/封面/字段取自 api.izenart.cn /synthesis/themeinfo；封面已本地化。
    // 起止时间用「当前+3~4小时」相对值（而非原站写死的今天15:00），保证「未开始」态随时可验收；
    // 原站这条真实时间 1797321600000~1797323400000 已过，照搬会立即变「进行中」，无法看到该状态。
    {
      id: 28,
      play_id: 28,
      title: '《西游-孔雀公主》合成',
      description: '《西游-孔雀公主》合成',
      image: '/img/synthesis/synthesis-upcoming-28.jpg',
      real_start_time: Date.now() + 3 * 3600 * 1000,
      real_end_time: Date.now() + 4 * 3600 * 1000,
      stock: 1,
      classify: 'regular',
      grp: '',
      type: '10',
      status: '10',
      user_max: 2,
    },
    {
      id: 101,
      play_id: 101,
      title: '神猴降世·觉醒合成',
      image: IMG.monkey,
      real_start_time: START,
      real_end_time: END,
      stock: 99,
      classify: 'regular',
      grp: '',
    },
  ],
}

/**
 * /synthesis/material { play_id, classify } → data[]
 * 合成通道列表（这里只有一个常规通道）
 */
export const material = [
  { play_id: 101, grp: '', classify: 'regular' },
]

/**
 * 目标藏品（rule_hc_result）
 */
export const targetInfo = {
  type: 'C',
  info: {
    id: 1,
    name: '神猴降世·觉醒典藏',
    main_image: IMG.monkey,
    total_num: 1000,
  },
}

/**
 * 两件合成材料藏品（作为玩家持仓，供选择器与结果复用）
 */
export const collections = {
  A: {
    id: 9001,
    collection_code: '000861',
    name: '神猴降世·烈焰',
    main_image: IMG.monkey,
    listimg: IMG.monkey,
    day: 30,
  },
  B: {
    id: 9002,
    collection_code: '001024',
    name: '数字权益典藏卡',
    main_image: IMG.card,
    listimg: IMG.card,
    day: 15,
  },
}

/**
 * /synthesis/playInfo { play_id, classify, grp } → data
 * rule_text：两条材料规则，各需 1 件
 */
export const playInfo = {
  image: IMG.monkey,
  title: '神猴降世·觉醒典藏',
  description:
    '合成规则：消耗「神猴降世·烈焰」与「数字权益典藏卡」各 1 件，即可合成限定藏品「神猴降世·觉醒典藏」。合成成功后，原始材料藏品将被销毁，请谨慎操作。',
  batch_enabled: 0, // 单件合成，不做批量
  max_batch_count: 1,
  rule_hc_result: [targetInfo],
  rule_text: [
    {
      rule_id: 1,
      name: '神猴降世·烈焰',
      number: 1,
      collection_ids: String(collections.A.id),
      collectionList: [collections.A],
    },
    {
      rule_id: 2,
      name: '数字权益典藏卡',
      number: 1,
      collection_ids: String(collections.B.id),
      collectionList: [collections.B],
    },
  ],
}

/**
 * /synthesis/selectCollection { collection_ids } → data
 * 两件材料均可选择；无「需购买」项
 */
export const selectCollection = {
  userHaveCollectionList: [collections.A, collections.B],
  needBuyCollectionList: [],
}

/**
 * /synthesis/synthesizeNow → 合成记录（单件）
 */
export const synthesizeNow = {
  code: 1,
  data: { recordId: '8001' },
}

/**
 * /synthesis/recordInfo { record_id } → data
 * 结果：觉醒典藏 1 件；消耗：两件材料（销毁）
 */
export const recordInfo = {
  result: [
    {
      id: 1,
      name: '神猴降世·觉醒典藏',
      main_image: IMG.monkey,
      user_collection_code: '000861',
      collection_code: '000861',
    },
  ],
  consume: [
    { method: 10, name: '神猴降世·烈焰', number: 1 },
    { method: 10, name: '数字权益典藏卡', number: 1 },
  ],
}
