import { createRouter, createWebHashHistory } from 'vue-router'

// 94 个页面完整路由表（路径与页面名来自源码包 页面清单.md 与 app-service.js）
const routes = [
  { path: '/', redirect: '/pages/tabbar/home/index' },
  // 底部导航 5 页
  { path: '/pages/tabbar/home/index', name: '首页', component: () => import('../views/Home.vue') },
  { path: '/pages/tabbar/market/index', name: '交易行', component: () => import('../views/Explore.vue') },
  { path: '/pages/tabbar/notice/index', name: '公告', component: () => import('../views/Notice.vue') },
  { path: '/pages/notice/detail/index', name: '公告详情', component: () => import('../views/NoticeDetail.vue') },
  { path: '/pages/wallet/index/index', name: '我的钱包', component: () => import('../views/Wallet.vue') },
  { path: '/pages/setting/authentication/index', name: '实名认证', component: () => import('../views/Authentication.vue') },
  { path: '/pages/setting/server/index', name: '在线客服', component: () => import('../views/Server.vue') },
  { path: '/pages/invite/friends/index', name: '邀请好友', component: () => import('../views/InviteFriends.vue') },
  { path: '/pages/invite/index', name: '邀请海报', component: () => import('../views/InvitePoster.vue') },
  { path: '/pages/tabbar/user/index', name: '我的', component: () => import('../views/Mine.vue') },
  // 活动中心（首页活动卡片入口）
  { path: '/pages/synthesis/index', name: '活动中心', component: () => import('../views/ActivityCenter.vue') },
  { path: '/pages/synthesis/activity/index', name: '合成活动', component: () => import('../views/SynthesisActivity.vue') },
  { path: '/pages/synthesis/schemeDetails', name: '合成详情', component: () => import('../views/SynthesisSchemeDetails.vue') },
  { path: '/pages/synthesis/successPage', name: '合成成功', component: () => import('../views/SynthesisSuccess.vue') },
  { path: '/pages/collectionUpgrade/index', name: '升级活动', component: () => import('../views/UpgradeActivity.vue') },
  { path: '/pages/collectionUpgrade/detail', name: '升级详情', component: () => import('../views/UpgradeDetail.vue') },
  { path: '/pages/collectionUpgrade/record', name: '升级记录', component: () => import('../views/UpgradeRecord.vue') },
  { path: '/pages/lottery/index', name: '抽奖活动', component: () => import('../views/LotteryActivity.vue') },
  { path: '/pages/lottery/record/index', name: '抽奖记录', component: () => import('../views/LotteryRecord.vue') },
  { path: '/pages/shop/index', name: '潮流商城', component: () => import('../views/Shop.vue') },
  { path: '/pages/shop/exchange/index', name: '兑换DO币', component: () => import('../views/ShopExchange.vue') },
  { path: '/pages/shop/record/index', name: '兑换记录', component: () => import('../views/ShopRecord.vue') },
  { path: '/pages/jichao/index', name: '数字起源·潮仓', component: () => import('../views/Jichao.vue') },
  { path: '/pages/richText/index', name: '富文本', component: () => import('../views/RichText.vue') },
  { path: '/pages/upgrade/index', name: '版本更新', component: () => import('../views/Upgrade.vue') },
  { path: '/pages/webview/index', name: '加入社群', component: () => import('../views/CommunityWebview.vue') },
  { path: '/pages/product/index/index', name: '首发资产', component: () => import('../views/ProductList.vue') },
  { path: '/pages/product/detail/collection/index', name: '藏品详情', component: () => import('../views/CollectionDetail.vue') },
  { path: '/pages/product/detail/collection/shenRules', name: '申购规则', component: () => import('../views/ShenRules.vue') },
  { path: '/pages/product/detail/box/index', name: '盲盒详情', component: () => import('../views/BoxDetail.vue') },
  { path: '/pages/order/submit/index', name: '确认订单', component: () => import('../views/OrderSubmit.vue') },
  { path: '/pages/order/index/index', name: '订单列表', component: () => import('../views/OrderList.vue') },
  { path: '/pages/member/index', name: '会员中心', component: () => import('../views/Member.vue') },
  { path: '/pages/member/orders/index', name: '会员订单', component: () => import('../views/MemberOrders.vue') },
  { path: '/pages/member/order-detail/index', name: '会员订单详情', component: () => import('../views/MemberOrderDetail.vue') },
  { path: '/pages/mine/vip-rai', name: '会员支付返回', component: () => import('../views/MemberPayReturn.vue') },
  { path: '/pages/sign/index', name: '签到', component: () => import('../views/Sign.vue') },
  { path: '/pages/setting/info/index', name: '个人信息', component: () => import('../views/Info.vue') },
  { path: '/pages/setting/numberSafe/index', name: '账户安全', component: () => import('../views/NumberSafe.vue') },
  { path: '/pages/auth/forget/index', name: '忘记密码', component: () => import('../views/ForgetPassword.vue') },
  { path: '/pages/setting/actionPassword/index', name: '操作密码', component: () => import('../views/ActionPassword.vue') },
  { path: '/pages/auth/deleteAccount/index', name: '注销账号', component: () => import('../views/DeleteAccount.vue') },
  { path: '/pages/order/detail/index', name: '订单详情', component: () => import('../views/OrderDetail.vue') },
  { path: '/pages/order/begDetail/index', name: '求购详情', component: () => import('../views/BegDetail.vue') },
  { path: '/pages/order/entrustDetail/buy/index', name: '委托买详情', component: () => import('../views/EntrustBuyDetail.vue') },
  { path: '/pages/order/entrustDetail/sell/index', name: '委托卖详情', component: () => import('../views/EntrustSellDetail.vue') },
  { path: '/pages/order/shenBuyDetail/index', name: '审购详情', component: () => import('../views/ShenBuyDetail.vue') },
  { path: '/pages/order/shippingDetail/index', name: '发货详情', component: () => import('../views/ShippingDetail.vue') },
  { path: '/pages/order/transferDetail/index', name: '转让详情', component: () => import('../views/TransferDetail.vue') },
  { path: '/pages/setting/index/index', name: '设置', component: () => import('../views/SettingIndex.vue') },
  { path: '/pages/setting/about/index', name: '关于我们', component: () => import('../views/About.vue') },
  { path: '/pages/setting/address/index', name: '收货地址', component: () => import('../views/AddressList.vue') },
  { path: '/pages/setting/address/create', name: '新建收货地址', component: () => import('../views/AddressCreate.vue') },
  { path: '/pages/setting/address/edit/index', name: '编辑收货地址', component: () => import('../views/AddressEdit.vue') },
  { path: '/pages/setting/socialInfo/index', name: '社交信息', component: () => import('../views/SocialInfo.vue') },
  { path: '/pages/auth/login/index', name: '登录', component: () => import('../views/Login.vue') },
  { path: '/pages/auth/register/index', name: '注册', component: () => import('../views/Register.vue') },
  // 交易行 8 页（pages/market/*）
  { path: '/pages/market/list/index', name: '市场挂单列表', component: () => import('../views/MarketList.vue') },
  { path: '/pages/market/beg/index', name: '求购', component: () => import('../views/MarketBeg.vue') },
  { path: '/pages/market/entrustBuy/index', name: '委托', component: () => import('../views/MarketEntrustBuy.vue') },
  { path: '/pages/market/sellToBeg/index', name: '以求购价售出', component: () => import('../views/MarketSellToBeg.vue') },
  { path: '/pages/market/submit/index', name: '市场确认订单', component: () => import('../views/MarketSubmit.vue') },
  { path: '/pages/market/detail/box/index', name: '市场盲盒详情', component: () => import('../views/MarketBoxDetail.vue') },
  { path: '/pages/market/detail/collection/index', name: '市场藏品详情', component: () => import('../views/MarketCollectionDetail.vue') },
  { path: '/pages/assets/detail/list/index', name: '资产列表', component: () => import('../views/AssetsDetailList.vue') },
  { path: '/pages/assets/sell/index', name: '寄售藏品', component: () => import('../views/AssetsSell.vue') },
  { path: '/pages/assets/detail/collection/index', name: '资产藏品详情', component: () => import('../views/AssetsCollectionDetail.vue') },
  { path: '/pages/assets/detail/box/index', name: '资产盲盒详情', component: () => import('../views/AssetsBoxDetail.vue') },
  { path: '/pages/assets/detail/box/reslut', name: '开盒结果', component: () => import('../views/AssetsBoxResult.vue') },
  { path: '/pages/assets/detail/box/resultList', name: '开盒结果列表', component: () => import('../views/AssetsBoxResultList.vue') },
  // 我的团队 myTeam 4 页
  { path: '/pages/myTeam/list', name: '团队列表', component: () => import('../views/TeamList.vue') },
  { path: '/pages/myTeam/apply', name: '开通团队', component: () => import('../views/TeamApply.vue') },
  { path: '/pages/myTeam/content', name: '团队权益', component: () => import('../views/TeamContent.vue') },
  { path: '/pages/myTeam/index', name: '我的团队', component: () => import('../views/TeamIndex.vue') },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() { return { top: 0 } }
})

/**
 * 登录拦截（对齐原站全局路由守卫 rn()）
 * 白名单外的"关键私有页"未登录时跳登录页；原站对 69 页全拦，这里按演示体验
 * 只拦关键私有页（我的/设置/资产/订单/会员/团队/钱包/邀请/实名等），
 * 公开浏览页（首页/交易行/公告/活动/商城/首发资产/详情等）保持可逛。
 */
import { isLogin, goLogin } from '../utils/auth'

const AUTH_PATHS = [
  // 钱包 + 设置私有项（"我的"tab 本身不拦，未登录可进并点"请先登录"卡片）
  '/pages/wallet/index/index',
  '/pages/setting/index/index', '/pages/setting/authentication/index',
  '/pages/setting/info/index', '/pages/setting/numberSafe/index',
  '/pages/setting/actionPassword/index', '/pages/setting/socialInfo/index',
  '/pages/setting/address/index', '/pages/setting/address/create', '/pages/setting/address/edit/index',
  '/pages/auth/deleteAccount/index',
  // 邀请
  '/pages/invite/friends/index', '/pages/invite/index',
  // 资产（独立三tab资产首页 assets/index 已删，改由「我的」页内嵌资产区承载）
  '/pages/assets/detail/list/index', '/pages/assets/sell/index',
  '/pages/assets/detail/collection/index', '/pages/assets/detail/box/index',
  '/pages/assets/detail/box/reslut', '/pages/assets/detail/box/resultList',
  // 订单
  '/pages/order/submit/index', '/pages/order/index/index', '/pages/order/detail/index',
  '/pages/order/begDetail/index', '/pages/order/entrustDetail/buy/index', '/pages/order/entrustDetail/sell/index',
  '/pages/order/shenBuyDetail/index',
  '/pages/order/shippingDetail/index', '/pages/order/transferDetail/index',
  // 会员
  '/pages/member/index', '/pages/member/orders/index', '/pages/member/order-detail/index', '/pages/mine/vip-rai',
  // 商城兑换 / 签到 / 申购
  '/pages/shop/exchange/index', '/pages/shop/record/index', '/pages/sign/index',
  '/pages/product/detail/collection/shenRules',
  // 我的团队
  '/pages/myTeam/list', '/pages/myTeam/apply', '/pages/myTeam/content', '/pages/myTeam/index',
]
const AUTH_SET = new Set(AUTH_PATHS)
// 完全不拦的白名单（登录/注册/忘记密码等，即使上面误配也放行）
const PUBLIC_SET = new Set([
  '/pages/auth/login/index', '/pages/auth/register/index', '/pages/auth/forget/index',
])

router.beforeEach((to) => {
  const path = to.path
  if (PUBLIC_SET.has(path)) return true
  if (AUTH_SET.has(path) && !isLogin()) {
    goLogin(router, { query: to.path !== '/pages/auth/login/index' ? {} : undefined })
    return false
  }
  return true
})

export default router
