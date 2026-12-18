/**
 * 抽奖活动 mock 数据（默认启用，替代空数据的真实接口）
 * 场景：数字起源币福利抽奖，支持「抽一次 / 抽五次」
 *
 * 字段结构严格对齐原站接口（POST JSON + token）：
 *   /lottery/info        {id}                    → data（活动信息/次数/消耗规则）
 *   /lottery/statistics  {lottery_id,status:1}   → data[]（幸运奖池 / 开奖源）
 *   /lottery/statistics  {lottery_id}            → data[]（中奖统计：level_name/num）
 *   /lottery/record      {type:10,lottery_id}    → data{data:[{create_time,lottery_lv}]}
 *   /lottery/start       {lotteryId,number}      → data[]（奖品列表）
 *
 * 图片用本地素材：public/img/lottery/
 */

export const IMG = {
  coin: '/img/lottery/exchange-do-coin.png',
  blue: '/img/lottery/crystal-blue.png',
  purple: '/img/lottery/crystal-purple.png',
  yellow: '/img/lottery/crystal-yellow.png',
}

const NOW = Math.floor(Date.now() / 1000)

/**
 * /lottery/info {id:1} → data
 * type=10 消耗数字起源币；start/end 覆盖当前时间 → 进行中
 */
export const lotteryInfo = {
  id: 1,
  type: 10,
  name: '数字起源币福利抽奖',
  image1: IMG.coin,
  start_time: '2026-12-01 00:00:00',
  end_time: '2027-12-31 23:59:59',
  remaining: 5,
  free_number: 0,
  integral_1: 100,
  integral_5: 450,
  content:
    '<p>1. 每消耗100个数字起源币可获得1次抽奖机会；</p>' +
    '<p>2. 奖品由系统随机发放，抽中后自动发放至「我的」藏品列表；</p>' +
    '<p>3. 抽奖消耗的数字起源币不予退还；</p>' +
    '<p>4. 本活动最终解释权归平台所有。</p>'
}

/**
 * /lottery/statistics {lottery_id,status:1} → data[]（奖池卡片 + 本地开奖源）
 */
export const prizeList = [
  { id: 1, name: '数字起源币', type: 10, image: IMG.coin },
  { id: 2, name: '蓝色水晶', type: 30, image: IMG.blue },
  { id: 3, name: '紫色水晶', type: 30, image: IMG.purple },
  { id: 4, name: '黄色水晶', type: 30, image: IMG.yellow },
]

/**
 * /lottery/statistics {lottery_id} → data[]（中奖记录页的统计行）
 */
export const statistics = [
  { level_name: '一等奖', num: 1 },
  { level_name: '参与奖', num: 3 },
  { level_name: '谢谢参与', num: 8 },
]

/**
 * /lottery/record {type:10,lottery_id,page} → data.data[]（中奖记录）
 */
export const records = [
  { create_time: NOW - 3600, lottery_lv: '一等奖' },
  { create_time: NOW - 86400, lottery_lv: '参与奖' },
  { create_time: NOW - 172800, lottery_lv: '谢谢参与' },
  { create_time: NOW - 259200, lottery_lv: '谢谢参与' },
  { create_time: NOW - 345600, lottery_lv: '参与奖' },
]

/**
 * 本地开奖：从奖池随机抽 number 件（供页面 mock 模式调用）
 */
export const drawPrizes = (number = 1) =>
  Array.from({ length: number }, () => ({ ...prizeList[Math.floor(Math.random() * prizeList.length)] }))
