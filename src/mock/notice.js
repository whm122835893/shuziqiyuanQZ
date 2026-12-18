/**
 * 公告模块 mock（复刻工程 · 不依赖原站）
 * ------------------------------------------------------------------
 * 页面：Notice.vue（公告列表）/ NoticeDetail.vue（公告详情）
 * 原站接口：
 *   GET /index/afficheList?page=1&list_rows=20&category=0
 *   GET /index/afficheDetail/ids/{id}
 * 数据全部本地 mock：含富文本正文（内联 style，模拟 up-parse）、相关藏品。
 * 图片一律走 /img/ 本地资源，不拼原站 CDN；断网 / 屏蔽 izenart.cn 仍可用。
 * 每条公告正文底部统一带原站风险提示尾部（右对齐落款 + 红色风险提示两段 + 法规段）。
 */

import NOTICE62_CONTENT from './notice62Content'

const NOW = Math.floor(Date.now() / 1000)

// 相关藏品（本地图片，避免拼原站 CDN 破图）
const COLLECTIONS = {
  monkey: { id: 9001, name: '神猴降世·烈焰典藏', listimg: '/img/collections/collection-a.jpg', main_image: '/img/collections/collection-a.jpg' },
  star: { id: 9004, name: '神猴降世·星耀申购典藏', listimg: '/img/product/shenhou-cover.jpg', main_image: '/img/product/shenhou-cover.jpg' },
  card: { id: 9002, name: '数字权益典藏卡·DO+', listimg: '/img/collections/collection-b.jpg', main_image: '/img/collections/collection-b.jpg' }
}

// 富文本片段（内联 style 模拟原站 up-parse 渲染）
// 全部样式逐段对齐原站真实 content（见 id=65/id=62）：
//   font-family:'Microsoft YaHei',sans-serif；字号 14px；正文色不写死（继承默认 #0e0e0f）
//   行高分档：称呼/落款=2.5、正文段=2.5、风险标题=3、风险正文=2
const FF = "font-family:'Microsoft YaHei',sans-serif;"
const LH25 = 'line-height:2.5;'
const LH2 = 'line-height:2;'
const LH3 = 'line-height:3;'
const STRONG = (t) => `<strong>${t}</strong>`
// 正文段：margin:0、lh 2.5、不写 color（继承原站默认色）
const P = (t) => `<p style="margin:0;${FF}font-size:14px;${LH25}">${t}</p>`
// 开场称呼：lh 2.5、加粗（原站「亲爱的数字起源用户：」为 strong）
const GREET = (t) => `<p style="margin:0;${FF}font-size:14px;${LH25}">${STRONG(t)}</p>`
// 风险正文段：lh 2
const PT = (t) => `<p style="margin:0;${FF}font-size:14px;${LH2}">${t}</p>`
// 小标题（虚构公告的「一、发售信息」等）：原站无同款内容，保留加粗、lh 2.5
const H = (t) => `<p style="margin:0;${FF}font-size:14px;${LH25}">${STRONG(t)}</p>`
// 温馨提示（虚构公告补充）：沿用正文样式
const NOTE = (t) => `<p style="margin:0;${FF}font-size:14px;${LH25}color:rgba(39,41,45,.6);">${t}</p>`
// 风险提示标题：lh 3、加粗；方括号黑字，仅中间标题红（#E53333），与原站 <strong>【<span 红>标题</span>】：</strong> 一致
const RED = (t) => `<p style="margin:0;${FF}font-size:14px;${LH3}">${STRONG('【<span style="color:#E53333;">' + t + '</span>】：')}</p>`
// 落款：右对齐、lh 2.5、加粗（原站运营组与日期均 strong）
const RIGHT = (t) => `<p style="margin:0;${FF}font-size:14px;${LH25}text-align:right;">${STRONG(t)}</p>`

// 原站每条公告正文开头都有一张 1200×540 系列横幅（本地化，零外链）：
// 活动公告=蓝色机器人「活动公告」，运营/系统/福利公告=同款机器人「运营公告」。
const HERO = {
  activity: `<p style="margin:0;line-height:0;"><img src="/img/notice/notice-hero-62.png" style="display:block;width:100%;" alt=""></p>`,
  operation: `<p style="margin:0;line-height:0;"><img src="/img/notice/notice-hero-operation.png" style="display:block;width:100%;" alt=""></p>`
}
// 按 affiche_name 选横幅：活动/福利类用活动图，运营/系统类用运营图
const heroFor = (n) => /活动|福利|申购/.test(n.affiche_name || '') ? HERO.activity : HERO.operation

const ymd = (ts) => {
  const d = new Date(ts * 1000)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

/**
 * 原站公告正文底部通用尾部（截图核对 1:1）：
 *   右对齐「数字起源运营组」+ 日期
 *   红色【数字起源风险提示】：+ 正文
 *   红色【数字起源郑重提醒广大用户】：+ 正文
 *   反洗钱/反诈骗法规段
 * 日期用该公告 createtime 生成，与原站落款方式一致。
 */
const riskTail = (ts) => [
  RIGHT('数字起源运营组'),
  RIGHT(ymd(ts)),
  RED('数字起源风险提示'),
  PT('数字起源平台发售的数字藏品仅具备收藏与欣赏价值，官方对藏品价格不构成任何指导意义，请谨慎购买、严防炒作。'),
  RED('数字起源郑重提醒广大用户'),
  PT('平台对于使用第三方工具锁单、抢单;以平台的名义进行承诺收益、承诺回购、非法集资、非法吸收公共存款;为了非法目的进行拉人头、要求缴纳入门费、团队计酬返利等涉嫌传销的行为或故意从事旨在对平台、平台用户或服务的履行造成不利影响的等行为秉持零容忍态度，一经发现将采取封号、冻结等措施。请大家规范抢购，不要轻信此类第三方工具或任何非官方的抢购信息，避免造成个人财产损失!'),
  PT('根据国家反洗钱、反诈骗等法律法规规定，特提醒广大用户严格遵守国家法律法规，禁止在数字起源平台进行洗钱、诈骗、赌博、开设赌场、非法集资、非法融资、传销等违法行为，否则一经平台查实，将对您的数字起源账号作出封禁、冻结等处理，并移交国家司法机关追究其法律责任。')
].join('')

// 公告正文主体（尾部在导出时统一追加 riskTail）
const RAW_NOTICES = [
  // 原站真实公告 id=62「海阔凭鱼跃 全民合成活动」，content 来自真实接口：
  // 首图/正文图已本地化（notice-hero-62.png / notice-body-62.jpg），零外链；
  // 真实 content 已自带完整风险提示尾部，故 noTail=true 避免重复追加。
  {
    id: 62,
    title: '【数字起源活动公告】 海阔凭鱼跃，天高任我飞！数字起源平台首次全民合成活动来袭！',
    describe: '数字起源平台首次全民合成活动来袭，2026年12月15日10:30-11:00正式开启。',
    affiche_type: '1',
    affiche_name: '活动公告',
    category: 1,
    createtime: 1797253200,
    collections: [],
    noTail: true,
    content: NOTICE62_CONTENT
  },
  {
    id: 8001,
    title: '【重要公告】数字起源「神猴降世」系列典藏即将发售',
    describe: '神猴降世系列典藏藏品将于本周六 20:00 正式发售，限量发行，售罄不补，敬请关注。',
    affiche_type: '活动公告',
    affiche_name: '活动公告',
    category: 1,
    createtime: NOW - 1800,
    collections: [COLLECTIONS.monkey, COLLECTIONS.star],
    content: [
      GREET('尊敬的 digital 收藏家：'),
      P('数字起源平台「神猴降世」系列典藏藏品将于本周六 20:00 正式发售。本系列以东方神话为灵感，结合数字藏品稀缺性机制，限量发行，售罄不补。'),
      H('一、发售信息'),
      P('发售时间：本周六 20:00'),
      P('发售藏品：神猴降世·烈焰典藏、神猴降世·星耀申购典藏'),
      P('发售方式：开通会员的用户享 10 分钟优先购，公开发售先到先得。'),
      H('二、参与方式'),
      P('登录数字起源 App → 完成实名认证 → 进入首发资产页面，选择心仪藏品下单。'),
      NOTE('温馨提示：数字藏品为虚拟商品，一经购买不支持退换；请理性收藏，注意风险。')
    ].join('')
  },
  {
    id: 8002,
    title: '每日签到领好礼，连续签到奖励翻倍',
    describe: '每日签到即可领取水晶奖励，连续签到 7 天更有惊喜好礼等你来拿。',
    affiche_type: '福利公告',
    affiche_name: '福利公告',
    category: 1,
    createtime: NOW - 86400,
    collections: [],
    content: [
      GREET('亲爱的用户：'),
      P('为感谢大家的支持，数字起源「每日签到」活动长期开放。每日登录 App 进入签到页面，即可领取当日水晶奖励。'),
      H('活动规则'),
      P('1. 每日签到可获得 10 水晶起；'),
      P('2. 连续签到天数越多，单日奖励越高，第 7 天奖励翻倍；'),
      P('3. 断签后连续天数重新计算。'),
      NOTE('水晶可用于平台兑换数字藏品、参与抽奖等活动。')
    ].join('')
  },
  {
    id: 8003,
    title: '会员中心全新升级，解锁专属权益',
    describe: '开通数字起源会员，解锁专属折扣、优先购、专属客服等多重权益。',
    affiche_type: '系统公告',
    affiche_name: '系统公告',
    category: 2,
    createtime: NOW - 172800,
    collections: [COLLECTIONS.card],
    content: [
      GREET('尊敬的用户：'),
      P('数字起源会员中心已完成全新升级，即日起上线月度会员与年度会员两档，开通即享多重专属权益。'),
      H('会员权益'),
      P('· 专属折扣：购买数字藏品享会员价'),
      P('· 优先购：新品发售提前 10 分钟进入'),
      P('· 专属客服：一对一优先服务'),
      NOTE('会员权益自开通之日起生效，具体以会员中心页面展示为准。')
    ].join('')
  },
  {
    id: 8004,
    title: '关于平台服务协议更新的公告',
    describe: '为更好地保障用户权益，平台对服务协议与隐私政策进行了更新，详见正文。',
    affiche_type: '系统公告',
    affiche_name: '系统公告',
    category: 2,
    createtime: NOW - 259200,
    collections: [],
    content: [
      GREET('尊敬的用户：'),
      P('为更好地保障用户权益、规范平台服务，数字起源对《平台服务协议》及《隐私政策》进行了更新，更新后的协议自公示之日起生效。'),
      H('主要更新内容'),
      P('1. 完善数字藏品交易相关条款；'),
      P('2. 优化个人信息收集与使用说明；'),
      P('3. 明确用户账号安全与实名认证责任。'),
      NOTE('您可前往「我的 - 设置 - 关于我们」查看完整协议文本。')
    ].join('')
  },
  {
    id: 8005,
    title: '神猴降世·星耀申购典藏 申购规则说明',
    describe: '申购活动采用申购码抽签机制，中签用户可按申购价购买，详情请阅读规则。',
    affiche_type: '活动公告',
    affiche_name: '活动公告',
    category: 1,
    createtime: NOW - 345600,
    collections: [COLLECTIONS.star],
    content: [
      GREET('尊敬的收藏家：'),
      P('「神猴降世·星耀申购典藏」采用申购抽签机制发售，现将规则说明如下。'),
      H('申购流程'),
      P('1. 活动期间进入藏品详情页，获取专属申购码；'),
      P('2. 提交申购并锁定申购价 88 元；'),
      P('3. 开奖后中签用户自动进入购买流程，未中签用户申购资金原路退回。'),
      H('注意事项'),
      P('每位用户限申购 1 份，申购码仅本人可用。'),
      NOTE('理性参与，量力而行。数字藏品具有收藏属性，价格可能波动。')
    ].join('')
  }
]

/** 列表接口数据：与原站 /index/afficheList 结构对齐（分页 data） */
export const NOTICE_LIST = RAW_NOTICES.map((n) => ({
  ...n,
  // 真实公告(noTail)content 已自带首图+尾部，原样保留；虚构公告在正文前注入横幅首图、尾部追加 riskTail
  content: n.noTail ? n.content : heroFor(n) + n.content + riskTail(n.createtime)
}))

export function getNoticeList() {
  return NOTICE_LIST
}

/** 详情接口数据：按 id 精确匹配，找不到回退第一条（避免详情页空白） */
export function getNoticeById(id) {
  const n = Number(id)
  return NOTICE_LIST.find((x) => x.id === n) || NOTICE_LIST[0]
}

export default { NOTICE_LIST, getNoticeList, getNoticeById }
