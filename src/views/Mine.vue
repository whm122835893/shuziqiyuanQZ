<template>
  <div class="mine-root">
    <!-- 顶部导航（源码：user-navbar 固定白底） -->
    <div class="user-navbar">
      <div class="user-navbar__content">
        <img class="user-navbar__menu" src="/img/user/user-menu-icon.png" alt="" @click="sidebar = true">
        <div class="user-navbar__invite" @click="router.push('/pages/invite/friends/index')">
          <img src="/img/user/user-invite-icon.png" alt="">
          <text>邀请好友</text>
        </div>
      </div>
    </div>

    <!-- 页面主体 -->
    <div class="user-page">
      <!-- 用户资料卡（未登录→"请先登录"可点跳登录；已登录→昵称+脱敏手机号） -->
      <div class="user-profile" @click="!logged && onLogin()">
        <div class="user-profile__avatar-wrap">
          <img class="user-profile__avatar" :src="(logged && userInfo?.avatar) ? userInfo.avatar : '/logo.png'" alt="">
        </div>
        <div class="user-profile__info">
          <text class="user-profile__name">{{ logged ? displayName : '请先登录' }}</text>
          <div class="user-profile__mobile">
            <text>{{ logged ? displayMobile : '登录后查看账户信息' }}</text>
            <text class="user-profile__authentication"> · {{ logged ? authLabel : '未认证' }}</text>
          </div>
        </div>
        <img class="user-profile__brand" src="/img/user/user-brand-card.png" alt="">
      </div>

      <!-- 资产总览 -->
      <div class="assets-overview">
        <div class="assets-overview__title">
          <text>总资产估值</text>
          <img src="/img/user/user-assets-eye.png" alt="">
        </div>
        <div class="assets-overview__value">
          <text>{{ totalValue }}</text>
          <text class="assets-overview__currency">CNY</text>
        </div>
        <text class="assets-overview__hint">根据您当前的持有进行估值</text>
        <img class="assets-overview__chart" src="/img/user/user-assets-chart.png" alt="">
      </div>

      <!-- 四宫格入口（整图按钮） -->
      <div class="asset-menu">
        <img v-for="m in menuEntries" :key="m.label" :src="m.image" alt="" @click="onEntry(m)">
      </div>

      <!-- 藏品 tabs（源码 asset-tabs + w-tabs，line 1.5×.1875rem #184AEF，间距 1.8125rem） -->
      <div class="asset-tabs">
        <div class="w-tabs">
          <div class="inner">
            <div v-for="(t, i) in assetTabs" :key="t" :ref="el => (tabEls[i] = el)"
              class="item" :class="{ active: currentTab === t }"
              @click="switchTab(t)">{{ t }}</div>
            <div class="line" :style="{ left: lineLeft + 'px' }"></div>
          </div>
        </div>
      </div>

      <!-- 列表头 -->
      <div class="asset-list-header">
        <text class="asset-list-header__title">资产详情</text>
        <div>
          <text>资产估值</text>
          <div class="asset-list-header__sort">
            <img src="/img/user/user-sort-down.png" alt="">
            <img src="/img/user/user-sort-up.png" alt="">
          </div>
        </div>
      </div>

      <!-- 资产列表（mock 空账户 → 源码 P 状态组件空态） -->
      <div class="asset-list" v-if="assetList.length">
        <div v-for="a in assetList" :key="a.id" class="asset-list__item" @click="openAsset(a)">
          <img class="asset-list__cover" :src="a.cover" alt="" mode="aspectFill">
          <div class="asset-list__info">
            <text class="asset-list__name">{{ a.name }}</text>
            <text class="asset-list__count">持有{{ a.num }} · 寄售{{ a.sellNum }}</text>
          </div>
          <div>
            <text class="asset-list__currency">¥</text>
            <text class="asset-list__price">{{ a.price }}</text>
          </div>
        </div>
      </div>
      <div v-else class="status-empty">
        <img class="empty__image" src="/img/common/empty.png" alt="">
        <text class="empty-text">暂无数据</text>
      </div>

      <div class="user-page__safe-space"></div>
    </div>

    <!-- 侧边抽屉菜单（源码 user-sidebar 1:1） -->
    <div class="user-sidebar" :class="{ 'user-sidebar--show': sidebar }">
      <div class="user-sidebar__mask" @click="sidebar = false"></div>
      <div class="user-sidebar__drawer" @click.stop>
        <div class="user-sidebar__content">
          <img class="user-sidebar__logo" src="/img/user/sidebar/sidebar-logo.png" alt="">
          <div class="user-sidebar__groups">
            <div v-for="(g, gi) in sidebarGroups" :key="g.title" class="user-sidebar__group">
              <text class="user-sidebar__title">{{ g.title }}</text>
              <div class="user-sidebar__menu-list">
                <div v-for="it in g.items" :key="it.name" class="user-sidebar__menu-item" @click="onMenu(it)">
                  <img class="user-sidebar__menu-icon" :src="it.icon" alt="" mode="aspectFit">
                  <text class="user-sidebar__menu-label">{{ it.name }}</text>
                  <img class="user-sidebar__arrow" src="/img/user/sidebar/sidebar-arrow-icon.png" alt="">
                </div>
              </div>
            </div>
          </div>
          <div class="user-sidebar__logout" @click="showLogout = true">退出登录</div>
        </div>
      </div>
    </div>

    <!-- 退出登录确认弹窗 -->
    <div class="confirm-mask" v-if="showLogout" @click="showLogout = false">
      <div class="confirm-box" @click.stop>
        <text class="confirm-content">确定要退出登录？</text>
        <div class="confirm-btns">
          <div class="confirm-btn confirm-cancel" @click="showLogout = false">取消</div>
          <div class="confirm-btn confirm-ok" @click="onConfirmLogout">确定</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { isLogin, getUser, clearLogin, goLogin } from '../utils/auth'
import { MY_COLLECTIONS, MY_BOXES } from '../mock/asset'
import { API_BASE } from '../config'

const sidebar = ref(false)
const showLogout = ref(false)
const router = useRouter()
const logged = ref(isLogin())
const userInfo = ref(getUser())

// 进入页面时刷新登录态（防止被 keep-alive 缓存时读到旧值）
const refreshAuth = () => {
  logged.value = isLogin()
  userInfo.value = getUser()
}
onMounted(refreshAuth)
onActivated(refreshAuth)

// 昵称 / 脱敏手机号（对齐原站 userInfo.nickname / mobile）
const displayName = computed(() => {
  const u = userInfo.value
  return u?.nickname || u?.name || u?.username || '数字起源用户'
})
const displayMobile = computed(() => {
  const m = String(userInfo.value?.mobile || '')
  return m ? m.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : '登录查看账户信息'
})
// 实名认证标签（对齐原站：real_name_authentication ? 已认证 : 未认证）
const authLabel = computed(() => {
  const u = userInfo.value
  if (!u) return '未认证'
  const flag = u.real_name_authentication ?? u.realname
  return Number(flag) ? '已认证' : '未认证'
})

// 点击"请先登录"卡片 → 跳登录页（对齐原站未登录 on()）
const onLogin = () => goLogin(router)

// 退出登录：清 token + 跳登录页（对齐原站 user.logout() + on()）
const onConfirmLogout = () => {
  showLogout.value = false
  clearLogin()
  logged.value = false
  userInfo.value = null
  showToast({ message: '已退出登录', icon: 'none' })
  goLogin(router)
}

/* 资产行 → 列表项（字段对齐模板 cover/name/num/sellNum/price） */
const toAssetItem = (r) => ({
  id: r.id,
  cover: r.collection?.listimg || r.collection?.main_image || '',
  name: r.collection?.name || '',
  num: r.num,
  sellNum: r.sell_num,
  price: Number(r.zst_list?.[0] || 0).toLocaleString('zh-CN')
})
/* 总资产估值 = 各藏品估值单价 × 持有份数（源码 So 组件算法），随 tab 变化 */
const currentRows = computed(() => currentTab.value === '我的盲盒' ? MY_BOXES : MY_COLLECTIONS)
const totalValue = computed(() => {
  const sum = currentRows.value.reduce((acc, r) => acc + Number(r.zst_list?.[0] || 0) * Number(r.num || 0), 0)
  return sum.toLocaleString('zh-CN')
})

/* 四宫格入口（源码 h 数组 1:1）；订单入口 → 订单列表页 */
const menuEntries = [
  { label: '钱包', image: '/img/user/user-wallet-entry.png', route: '/pages/wallet/index/index' },
  { label: '订单', image: '/img/user/user-order-entry.png', route: '/pages/order/index/index' },
  { label: '认证', image: '/img/user/user-verification-entry.png', route: '/pages/setting/authentication/index' },
  { label: '客服', image: '/img/user/user-service-entry.png', route: '/pages/setting/server/index' }
]
const onEntry = (m) => {
  if (m.route) return router.push(m.route)
  showToast({ message: `${m.label}页面待复刻`, icon: 'none' })
}

/* 藏品 tabs（源码 f 数组：我的藏品/我的盲盒） */
const assetTabs = ['我的藏品', '我的盲盒']
const currentTab = ref(assetTabs[0])
const tabEls = ref([])
const lineLeft = ref(0)
const switchTab = async (t) => {
  if (currentTab.value === t) return
  currentTab.value = t
  await nextTick()
  updateLine()
}
const updateLine = () => {
  const el = tabEls.value[assetTabs.indexOf(currentTab.value)]
  if (el) lineLeft.value = el.offsetLeft + el.offsetWidth / 2
}
import { onMounted, onActivated } from 'vue'
onMounted(updateLine)
onActivated(updateLine)

/* 资产列表：跟随 tab 切换（统一数据源 asset.js，本地数据无需登录） */
const assetList = computed(() => currentRows.value.map(toAssetItem))
/* 点击资产行 → 资产明细列表 */
const openAsset = (a) => router.push({ path: '/pages/assets/detail/list/index', query: {
  id: String(a.id),
  type: currentTab.value === '我的盲盒' ? '1' : '2',
  hasNum: String(a.num),
  sellNum: String(a.sellNum),
  assetValuation: String(Number(a.price.replace(/,/g, '')) * a.num)
} })

/* 侧边抽屉菜单（源码 Pi 数据 1:1） */
const CDN = '/img/user/sidebar'
const sidebarGroups = [
  {
    title: '物品管理',
    items: [
      { icon: `${CDN}/sidebar-consignment-icon.png`, name: '我的寄售', route: '/pages/order/index/index?mainTab=consign' },
      { icon: `${CDN}/sidebar-purchase-icon.png`, name: '我的求购', route: '/pages/order/index/index?mainTab=beg' },
      { icon: `${CDN}/sidebar-entrust-icon.png`, name: '我的委托', route: '/pages/order/index/index?mainTab=entrust' },
      { icon: `${CDN}/sidebar-refund-icon.png`, name: '退款订单', route: '/pages/order/index/index?mainTab=entrust' },
      { icon: `${CDN}/sidebar-community-icon.png`, name: '我的团队', action: 'team' }
    ]
  },
  {
    title: '账户设置',
    items: [
      { icon: `${CDN}/sidebar-profile-icon.png`, name: '个人信息', route: '/pages/setting/info/index' },
      { icon: `${CDN}/sidebar-security-icon.png`, name: '账户安全', route: '/pages/setting/numberSafe/index' },
      { icon: `${CDN}/sidebar-authentication-icon.png`, name: '实名认证' }
    ]
  },
  {
    title: '帮助与支持',
    items: [
      { icon: `${CDN}/sidebar-feedback-icon.png`, name: '反馈记录', route: '/pages/setting/server/index' },
      { icon: `${CDN}/sidebar-community-icon.png`, name: '加入社群', action: 'community' },
      { icon: `${CDN}/sidebar-service-icon.png`, name: '我的客服', route: '/pages/setting/server/index' },
      { icon: `${CDN}/sidebar-about-icon.png`, name: '关于我们', route: '/pages/setting/about/index' }
    ]
  }
]

// 源码：菜单点击 "community"!==e.action ? e.route && v.go(e.route) : fi(i)
// fi()：sq_url 有值 → CommunityWebview 带 encodeURIComponent(url)；为空 toast「社群链接暂不可用」
// 实测 POST /index/getConfigV2 {key:"sq_url"} 返回 value="https://qm.qq.com/q/wWIrasGc2y"（2026-12-11）
// 源码：菜单点击 "community"!==e.action ? e.route && v.go(e.route) : fi(i)
// fi()：sq_url 有值 → CommunityWebview 带 encodeURIComponent(url)；为空 toast「社群链接暂不可用」
// 侧栏点击处理（基于原站三分支，按用户要求"侧栏可选"改造 else 支）：
//   原站 else → ApplyTeam（开通页=申请当团长），但普通用户/团员不该被逼去开通团队。
//   改造：已加入 → teamContent、团长已通过 → teamIndex 两支保持原站；
//         else（未加入/未通过/取不到）→ 团队列表页 myTeamList（可选页），
//         可选页提供三条路：申请加入团队 / 邀请码绑定 / 创建团队(→开通页)。
// r = POST /user/my_team_info 的 team_info（mock 拦截层本地返回）
const openTeamEntry = async () => {
  let info = null
  try {
    const r = await fetch(`${API_BASE}/user/my_team_info`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    }).then((x) => x.json())
    info = r?.data?.team_info || null
  } catch (e) {}
  if (info && Number(info.my_join_team_id) > 0) return router.push('/pages/myTeam/content')
  if (info && Number(info.is_team_leader) > 0 && Number(info.apply_team_status) === 2) return router.push('/pages/myTeam/index')
  return router.push('/pages/myTeam/list') // 未加入/未通过/取不到 → 可选页（加入/绑定/创建）
}

const onMenu = (it) => {
  if (it.action === 'team') return openTeamEntry()
  if (it.name === '实名认证') return router.push('/pages/setting/authentication/index')
  if (it.route) return router.push(it.route)
  if (it.action !== 'community') return // 其余入口对应页面未复刻，保持原状
  const sqUrl = 'https://qm.qq.com/q/wWIrasGc2y'
  if (!sqUrl) return showToast({ message: '社群链接暂不可用', icon: 'none' })
  router.push(`/pages/webview/index?url=${encodeURIComponent(sqUrl)}`)
}
</script>

<style scoped>
/* ===== 顶部导航（源码 user-navbar）===== */
.user-navbar{position:fixed;top:0;left:0;right:0;z-index:20;background:#fff}
.user-navbar__content{height:2.75rem;padding:0 1.125rem;display:flex;align-items:center;justify-content:space-between;box-sizing:border-box}
.user-navbar__menu{width:1.125rem;height:.9375rem}
.user-navbar__invite{display:flex;align-items:center;font-family:PingFang SC,serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;color:#0e0e0f}
.user-navbar__invite img{width:1.5rem;height:1.5rem;margin-right:.4375rem}

/* ===== 页面主体（源码 user-page）===== */
.user-page{min-height:100%;padding:.5rem 1.125rem 0;box-sizing:border-box;background:#fff;padding-top:calc(2.75rem + .5rem)}
.user-page__safe-space{height:1rem}

/* 用户资料卡 */
.user-profile{display:flex;align-items:center;height:4rem}
.user-profile__avatar-wrap{position:relative;width:4rem;height:4rem;flex-shrink:0}
.user-profile__avatar{width:4rem;height:4rem;border-radius:50%}
.user-profile__badge{position:absolute;right:0;bottom:0;width:1.25rem;height:1.25rem}
.user-profile__info{min-width:0;flex:1;padding-left:.5rem;display:flex;flex-direction:column}
.user-profile__name{font-family:semibold;font-size:1.125rem;font-weight:600;font-synthesis:none;line-height:1.5625rem;letter-spacing:0;color:#1e2630;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.user-profile__mobile{margin-top:.125rem;display:flex;align-items:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.user-profile__mobile text{font-family:PingFang SC,serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;letter-spacing:0;color:rgba(0,0,0,.5)}
.user-profile__authentication{flex-shrink:0}
.user-profile__brand{width:5.9375rem;height:2.75rem;margin-left:.375rem;flex-shrink:0}

/* 资产总览 */
.assets-overview{position:relative;margin-top:1.625rem}
.assets-overview__title{display:flex;align-items:center;font-family:PingFang SC,serif;font-size:.875rem;font-weight:400;line-height:1.25rem;color:#1e2630}
.assets-overview__title img{width:.75rem;height:.4375rem;margin-left:.375rem}
.assets-overview__value{margin-top:.5rem;display:flex;align-items:baseline;font-family:ttf-HYX,serif;font-size:2.25rem;font-weight:600;line-height:2.625rem;color:#0e0e0f}
.assets-overview__currency{margin-left:.3125rem;font-family:PingFang SC,serif;font-size:.9375rem;font-weight:400;line-height:1.25rem;color:#8f8f8f}
.assets-overview__hint{display:block;margin-top:.25rem;font-family:PingFang SC,serif;font-size:.8125rem;font-weight:400;line-height:1.1875rem;color:#8f8f8f}
.assets-overview__chart{position:absolute;right:0;bottom:.3125rem;width:7.9375rem;height:4.25rem}

/* 入口宫格（钱包/订单/认证/客服 4 项，flex 等分并保持原图比例，避免挤压变形） */
.asset-menu{display:flex;justify-content:space-between;gap:.375rem;margin-top:1.6875rem}
.asset-menu img{flex:1 1 0;min-width:0;aspect-ratio:239/291;height:auto}

/* 藏品 tabs（源码 asset-tabs） */
.asset-tabs{display:flex;align-items:center;height:3.125rem;border-bottom:.0625rem solid #f1f1f1}
.asset-tabs .w-tabs{display:flex;box-sizing:border-box;align-items:flex-start;height:100%;padding-top:1.0625rem}
.asset-tabs .w-tabs .inner{display:flex;position:relative}
.asset-tabs .w-tabs .item{flex-shrink:0;font-family:semibold;font-size:1rem;font-weight:600;line-height:1.375rem;color:#8f8f8f;transition:color .3s}
.asset-tabs .w-tabs .item.active{color:#0e0e0f}
.asset-tabs .w-tabs .item+.item{margin-left:1.8125rem}
.asset-tabs .w-tabs .line{position:absolute;bottom:-.5625rem;width:1.5rem;height:.1875rem;margin-left:-.75rem;background:#184AEF;border-radius:.25rem;transition:left .3s ease}

/* 列表头 */
.asset-list-header{display:flex;align-items:center;justify-content:space-between;padding:.9375rem 0 .5625rem;font-family:PingFang SC,serif;font-size:.8125rem;font-weight:400;line-height:1.125rem;color:#a1a1a1}
.asset-list-header__title{letter-spacing:.03125rem;color:rgba(23,23,25,.5)}
.asset-list-header>div{display:flex;align-items:center}
.asset-list-header__sort{display:flex;flex-direction:column;gap:.0625rem;margin-left:.25rem}
.asset-list-header__sort img{width:.1875rem;height:.1875rem;display:block}

/* 资产列表条目（源码 asset-list__item） */
.asset-list__item{display:flex;align-items:center;min-height:3.625rem;padding:.6875rem 0;box-sizing:border-box;font-synthesis:none}
.asset-list__cover{width:2.25rem;height:2.25rem;border-radius:.25rem;flex-shrink:0}
.asset-list__info{min-width:0;min-height:2.125rem;flex:1;margin-left:.75rem;display:flex;flex-direction:column;justify-content:space-between}
.asset-list__name{font-family:PingFang SC,serif;font-size:.8125rem;font-weight:600;line-height:1.125rem;color:#000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.asset-list__count{font-family:PingFang SC,serif;font-size:.5625rem;font-weight:400;line-height:.8125rem;color:rgba(23,23,25,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.asset-list__currency{margin-left:.5625rem;font-family:DINPro,sans-serif;font-size:.875rem;font-weight:700;line-height:1.125rem;color:#0e0e0f}
.asset-list__price{margin-left:.25rem;font-family:DINPro,sans-serif;font-size:.875rem;font-weight:700;line-height:1.125rem;color:#0e0e0f;white-space:nowrap}

/* ===== 空态（源码 P 状态组件，与探索页同规格）===== */
.status-empty{display:flex;flex-direction:column;align-items:center;width:100%;box-sizing:border-box;margin-top:6.25rem}
.empty__image{flex-shrink:0;width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.75rem;color:#0e0e0f;font-family:ttf-HYX,serif;font-weight:400;font-size:.6875rem;line-height:1rem;text-align:center}

/* ===== 侧边抽屉（源码 user-sidebar 1:1）===== */
.user-sidebar{position:fixed;top:0;right:0;bottom:0;left:0;z-index:999;visibility:hidden;background:rgba(0,0,0,0);pointer-events:none;transition:background .3s ease,visibility .3s ease}
.user-sidebar--show{visibility:visible;background:rgba(0,0,0,.698);pointer-events:auto}
.user-sidebar--show .user-sidebar__drawer{transform:translate(0)}
.user-sidebar__drawer{position:relative;z-index:1;width:15.4375rem;height:100vh;background:#fff;transform:translate(-100%);transition:transform .3s ease;overflow-y:auto;-webkit-overflow-scrolling:touch}
.user-sidebar__mask{position:absolute;top:0;right:0;bottom:0;left:15.4375rem}
.user-sidebar__content{min-height:62.0625rem;padding-top:.75rem;box-sizing:border-box;background:#fff}
.user-sidebar__logo{display:block;width:9.0625rem;height:2.625rem;margin-left:1.125rem}
.user-sidebar__groups{margin-top:1.1875rem}
.user-sidebar__group:nth-child(2){margin-top:.875rem}
.user-sidebar__group:nth-child(3){margin-top:.8125rem}
.user-sidebar__title{display:block;height:1.5625rem;margin-left:1rem;font-family:ttf-HYX,serif;font-size:1rem;font-weight:400;line-height:1.1875rem;color:#0e0e0f}
.user-sidebar__menu-list{width:12.5rem;margin-top:.4375rem;margin-left:1.875rem}
.user-sidebar__menu-item{display:flex;align-items:center;height:3.25rem;box-sizing:border-box;border-bottom:1px solid rgba(0,0,0,.05)}
.user-sidebar__menu-icon{width:1.25rem;height:1.25rem;margin-left:.125rem;flex-shrink:0}
.user-sidebar__menu-label{margin-left:.625rem;font-family:PingFang SC,serif;font-size:.8125rem;font-weight:400;line-height:1.125rem;color:#1e2630}
.user-sidebar__arrow{display:block;width:.875rem;height:.875rem;margin-left:auto;flex-shrink:0}
.user-sidebar__logout{width:13.375rem;height:3.25rem;margin:1.0625rem 0 0 1rem;border-radius:.5rem;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:#f5f8fb;font-family:semibold;font-size:1rem;font-weight:600;line-height:1.375rem;color:#184aef}

/* ===== 退出登录确认弹窗 ===== */
.confirm-mask{position:fixed;top:0;right:0;bottom:0;left:0;z-index:1000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}
.confirm-box{width:17.5rem;background:#fff;border-radius:.75rem;padding:1.5rem 1.25rem 1.25rem;box-sizing:border-box}
.confirm-content{display:block;text-align:center;font-family:PingFang SC,serif;font-size:1rem;font-weight:600;line-height:1.375rem;color:#0e0e0f}
.confirm-btns{display:flex;gap:.75rem;margin-top:1.375rem}
.confirm-btn{flex:1;height:2.75rem;border-radius:2rem;display:flex;align-items:center;justify-content:center;font-family:semibold;font-size:1rem;font-weight:600}
.confirm-cancel{background:#f5f8fb;color:#8f8f8f}
.confirm-ok{background:#184aef;color:#fff}
</style>
