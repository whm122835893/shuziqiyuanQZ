// 首页 mock 数据 —— 严格按原站真机截图与源码素材还原（不臆造）

// 首屏轮播图：原站为接口动态图，已从真机截图裁出真实素材
// 顺序对应真机截图圆点态：第 3 张（品牌大图）为当前激活
export const banners = [
  { image: '/img/index/home-banner-join.png' },      // 加入社群 / 连接数字艺术与收藏生活
  { image: '/img/index/activity-center-community.png' }, // 加入 DO 社区
  { image: '/img/index/home-hero.png' }              // 数字起源 DIGITAL ORIGIN（截图当前态）
]

// 公告栏：胶囊标签「上新公告」+ 公告文案（截图原文）
export const notices = [
  '【数字起源活动公告】以先行者之姿，探数藏新纪元',
  '每日签到领好礼，连续签到奖励翻倍',
  '会员中心解锁专属会员权益'
]

// 活动中心大图（整张图已含文字，直接用）
export const activityImage = '/img/index/home-activity-center.png'

// 每日签到：4 个金币格子（截图：首格蓝底"已签"，后3格"+10"）
export const signInfo = {
  title: '每日签到',
  subtitle: '连续签到领好礼',
  coin: '/img/index/home-sign-reward.png',
  rewards: [
    { label: '已签', done: true },
    { label: '+10', done: false },
    { label: '+10', done: false },
    { label: '+10', done: false }
  ]
}

// 会员中心（截图：白卡 + 文案 + 右侧黑色卫衣机器人图）
export const memberInfo = {
  title: '会员中心',
  subtitle: '解锁专属会员权益',
  image: '/img/index/home-team-character.png'
}

// 首发资产横幅（整张图已含文字，直接用）
export const firstLaunchImage = '/img/index/home-first-launch.png'

// 关注 / 热门 tab
export const followTabs = ['关注', '热门']

// 藏品列表表头
export const listHeaders = ['藏品名称', '地板价', '成交量']
