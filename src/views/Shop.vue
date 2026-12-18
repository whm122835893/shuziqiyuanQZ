<template>
  <div class="shop-page">
    <!-- 顶部导航（源码 Al header：返回键，无标题） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <!-- 商城头图区（源码 .mall-intro 原值） -->
    <div class="mall-intro">
      <div class="mall-intro__text">
        <div class="mall-intro__title">潮流商城</div>
        <div class="mall-intro__description">参与合成，解锁专属数字藏品</div>
      </div>
      <img class="mall-intro__image" src="/img/shop/shop-header-illustration.png" alt="">
    </div>

    <!-- 水晶余额面板（真实接口 /user/getUserInfo → crystal_*；实测 2026-12-11 全为 0） -->
    <div class="mall-crystal">
      <div class="crystal-panel">
        <div v-for="c in crystals" :key="c.type" class="crystal-item">
          <div class="crystal-item__value">{{ c.value }}</div>
          <div class="crystal-item__meta">
            <img class="crystal-item__icon" :src="crystalIcon(c.type)" alt="">
            <text class="crystal-item__label">{{ c.label }}</text>
          </div>
        </div>
      </div>
      <div class="mall-actions">
        <div class="mall-actions__get" @click="onGet">获取DO币</div>
        <div class="mall-actions__record" @click="onRecord">兑换记录</div>
      </div>
    </div>

    <!-- 商品区（真实接口 /crystal_goods/list：type 30 实物 3 件 / type 10 藏品 0 件） -->
    <div class="mall-body">
      <div class="tabs">
        <div class="w-tabs">
          <div class="inner">
            <div v-for="t in tabList" :key="t.value" class="item"
              :class="{ active: activeType === t.value }" @click="switchTab(t.value)">{{ t.label }}</div>
            <div class="line" :style="{ left: lineLeft + 'px' }"></div>
          </div>
        </div>
      </div>
      <div class="goods-grid">
        <div v-for="g in goodsList" :key="g.goods_id" class="goods-item" @click="openExchange(g)">
          <img class="goods-img" :src="goodsImg(g.main_image, 500)" alt="">
          <div class="item-info">
            <div class="name">{{ g.goods_name }}</div>
            <div class="goods-item__bottom">
              <div class="goods-item__price">
                <img class="goods-item__crystal" :src="crystalIcon(g.crystal_type)" alt="">
                <text>{{ g.crystal_number }}</text>
              </div>
              <div class="exchange-tag">兑换</div>
            </div>
          </div>
        </div>

        <!-- 空态（源码 P 组件 w-empty：empty-state.png 7.375×7.5rem） -->
        <div v-if="!goodsList.length && loadingStatus !== 'loading'" class="empty goods-empty">
          <img class="empty__image" src="/img/common/empty-state.png" alt="">
          <text class="empty-text">暂无商品</text>
        </div>
      </div>
    </div>

    <!-- 确认兑换弹层（源码 W w-modal bottom：确认兑换 + 数量步进 + 消耗DO币） -->
    <van-popup v-model:show="modal.show" position="bottom" round
      :overlay-style="{ background: 'rgba(0,0,0,0.7)' }">
      <div class="exchange-modal-wrap">
        <div class="exchange-modal__title">确认兑换</div>
        <div v-if="modal.item" class="exchange-modal" :class="{ 'exchange-modal--expanded': isPhysical || !enough }">
          <div class="exchange-top">
            <img class="exchange-cover" :src="goodsImg(modal.item.main_image, 200)" alt="">
            <div class="exchange-info">
              <div class="exchange-name">{{ modal.item.goods_name }}</div>
              <div v-if="modal.item.limited" class="exchange-issue">发行{{ modal.item.limited }}</div>
              <div class="exchange-quantity">
                <img class="shop-exchange-button" src="/img/icon/minus.png" alt="减" @click="changeCount(-1)">
                <text class="exchange-count">{{ modal.count }}</text>
                <img class="shop-exchange-button" src="/img/icon/plus.png" alt="加" @click="changeCount(1)">
              </div>
            </div>
          </div>
          <div class="exchange-divider"></div>
          <div class="exchange-cost-row">
            <div class="exchange-cost-label">消耗DO币</div>
            <div class="exchange-cost-value">
              <img class="exchange-do-icon" :src="crystalIcon(modal.item.crystal_type)" alt="">
              <text class="exchange-cost-num">{{ cost }}</text>
            </div>
          </div>
          <div v-if="!enough" class="exchange-hint">DO币余额不足，还差 {{ cost - yellowBalance }} 个</div>
        </div>
        <div class="exchange-actions">
          <div class="action-btn action-btn--cancel" @click="modal.show = false">取消</div>
          <div class="action-btn action-btn--submit" @click="onSubmit">确认</div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Popup as VanPopup, showToast } from 'vant'

const router = useRouter()
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/synthesis/index')
}
// 源码：获取DO币 → ShopExchange、兑换记录 → ShopRecord
const onGet = () => router.push('/pages/shop/exchange/index')
const onRecord = () => router.push('/pages/shop/record/index')

const API = API_BASE
const CDN = IMG_BASE
const token = ref('')

// 源码 ri 枚举：COLLECTION=10 藏品 / BOX=20 盲盒 / PHYSICAL=30 实物
const TYPE = { COLLECTION: 10, BOX: 20, PHYSICAL: 30 }
const tabList = [
  { label: '实物兑换', value: TYPE.PHYSICAL },
  { label: '藏品兑换', value: TYPE.COLLECTION }
]
const activeType = ref(TYPE.PHYSICAL)
const goodsList = ref([])
const loadingStatus = ref('normal')

// 真实余额（/user/getUserInfo → crystal_yellow/purple/blue，实测 0）
const yellowBalance = ref(0)
const crystals = computed(() => [
  { type: 'yellow', label: '初级DO', value: yellowBalance.value },
  { type: 'purple', label: '中级DO', value: purpleBalance.value },
  { type: 'blue', label: '高级DO', value: blueBalance.value }
])
const purpleBalance = ref(0)
const blueBalance = ref(0)

const crystalIcon = (t) => `/img/shop/crystal-${t}.png`
// 本地素材直出：数据源图片已是 /img/...，不再拼原站 CDN；兜底占位图
const goodsImg = (path) => {
  if (!path) return '/img/common/empty.png'
  const s = String(path)
  if (s.startsWith('/img/') || s.startsWith('data:')) return s
  if (/^https?:\/\//.test(s)) return '/img/common/empty.png'
  return '/img/common/empty.png'
}

// 确认兑换弹层（源码 h reactive）
const modal = reactive({ show: false, item: null, count: 1 })
const unitCost = computed(() => Number(modal.item?.crystal_number ?? 0))
const cost = computed(() => unitCost.value * modal.count)
const isPhysical = computed(() => modal.item?.type == TYPE.PHYSICAL)
const enough = computed(() => yellowBalance.value >= cost.value)

const changeCount = (d) => {
  const next = modal.count + d
  if (next < 1) return
  modal.count = next
}

const openExchange = (g) => {
  modal.item = g
  modal.count = 1
  modal.show = true
}

// 源码 T：余额不足 → Do币不足；实物未选地址 → 请选择收货地址（真实余额 0 必提示不足）
const onSubmit = () => {
  if (!enough.value) return showToast('Do币不足')
  if (isPhysical.value) return showToast('请选择收货地址')
  showToast('兑换功能依赖后端支付密码，暂未开放')
}

// w-tabs（源码传参：line 56×8rpx #184aef，gap 216rpx；active semibold 34rpx #1e2630）
const lineLeft = ref(0)
const updateLine = () => {
  const el = document.querySelector('.w-tabs .item.active')
  if (el) lineLeft.value = el.offsetLeft + el.offsetWidth / 2
}

const loadGoods = async () => {
  loadingStatus.value = 'loading'
  try {
    const r = await fetch(`${API}/crystal_goods/list`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ type: activeType.value, crystal_type: 'yellow', page: 1, list_rows: 20 })
    }).then((x) => x.json())
    if (r.code === 1) {
      goodsList.value = r.data?.data || []
      loadingStatus.value = goodsList.value.length ? 'normal' : 'empty'
    } else {
      goodsList.value = []
      loadingStatus.value = 'empty'
    }
  } catch (e) {
    goodsList.value = []
    loadingStatus.value = 'empty'
  }
}

const switchTab = async (v) => {
  if (activeType.value === v) return
  activeType.value = v
  goodsList.value = []
  await nextTick()
  updateLine()
  loadGoods()
}

const loadBalance = async () => {
  try {
    const r = await fetch(`${API}/user/getUserInfo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({})
    }).then((x) => x.json())
    const u = r.data || {}
    yellowBalance.value = u.crystal_yellow ?? 0
    purpleBalance.value = u.crystal_purple ?? 0
    blueBalance.value = u.crystal_blue ?? 0
  } catch (e) { /* 余额默认 0 */ }
}

onMounted(async () => {
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* token 失败时接口 401，列表/余额走空态 */ }
  loadBalance()
  loadGoods()
  await nextTick()
  updateLine()
})
</script>

<style scoped>
/* ===== 页面壳（源码 Al：bg-image unset，白底） ===== */
.shop-page{display:flex;flex-direction:column;min-height:100vh;background-color:#fff;overflow:hidden}

/* 导航 */
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}

/* 头图区（源码原值） */
.mall-intro{position:relative;display:flex;justify-content:space-between;padding:0 1rem}
.mall-intro__text{margin-top:2.625rem}
.mall-intro__image{width:11.125rem;height:8.3125rem;object-fit:contain}
.mall-intro__title{position:relative;z-index:1;font-family:ttf-HYX,serif;font-size:2.375rem;font-weight:500;
  line-height:3.625rem;color:#000}
.mall-intro__description{position:relative;z-index:1;margin-top:.1875rem;font-family:regular,sans-serif;
  font-size:.75rem;font-weight:400;line-height:1.0625rem;color:#14151a;opacity:.5}

/* 水晶面板（源码原值） */
.mall-crystal{margin-top:.4375rem;padding:0 1rem;border-radius:1.5rem;margin-bottom:1.4375rem}
.crystal-panel{display:flex;align-items:center;justify-content:space-between;width:21.4375rem;
  padding:1.0625rem 1.375rem .9375rem 1.5625rem;box-sizing:border-box;border-radius:1.5rem 1.5rem 0 0;
  background-color:#184aef}
.crystal-item{flex:1;display:flex;flex-direction:column;align-items:center}
.crystal-item__value{font-family:ttf-HYX,serif;font-size:1.25rem;font-weight:500;line-height:1.9375rem;color:#fff}
.crystal-item__meta{display:flex;align-items:center;justify-content:center;margin-top:.5rem;white-space:nowrap}
.crystal-item__icon{width:1.125rem;height:1.125rem;object-fit:contain}
.crystal-item__label{margin-left:.25rem;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;
  line-height:1.0625rem;color:#fff}
.mall-actions{display:flex;align-items:center;height:3.75rem;padding:0 .875rem;box-sizing:border-box;
  border-radius:1.5rem;box-shadow:0 .3125rem .625rem .0625rem rgba(0,0,0,.05);background-color:#fff}
.mall-actions__get,.mall-actions__record{display:flex;align-items:center;justify-content:center;height:2.25rem;
  font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;cursor:pointer}
.mall-actions__get{width:9.4375rem;border-radius:1.5rem;color:#fff;background-color:#184aef;font-size:.875rem;
  font-weight:600;font-family:semibold,sans-serif}
.mall-actions__record{flex:1;color:#000}

/* 商品区（源码原值） */
.mall-body{padding:0 .9375rem 1rem;background:#fff;flex:1}
.tabs{display:flex;justify-content:center}
.w-tabs{display:inline-block;overflow:hidden;padding-bottom:.25rem}
.w-tabs .inner{display:flex;width:max-content;align-items:center;position:relative}
.w-tabs .item{flex-shrink:0;color:#989ba2;font-family:semibold,sans-serif;font-size:1.0625rem;font-weight:600;
  line-height:1.5rem;cursor:pointer}
.w-tabs .item.active{color:#1e2630}
.w-tabs .item+.item{margin-left:6.75rem}
.w-tabs .line{position:absolute;bottom:-.25rem;width:1.75rem;height:.25rem;margin-left:-.875rem;background:#184aef;
  border-radius:.125rem;transition:left .3s ease}

.goods-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;margin-top:.875rem}
.goods-item{display:flex;flex-direction:column;align-items:stretch;min-width:0;overflow:hidden;
  box-sizing:border-box;border:.0625rem solid #eee;border-radius:.5rem;background:#fff;cursor:pointer}
.goods-img{display:block;width:100%;height:10.4375rem;border-radius:.5rem;object-fit:contain;background:#f7f8fa}
.item-info{flex:1;padding:.625rem .5rem;width:100%;display:flex;min-width:0;flex-direction:column;box-sizing:border-box}
.item-info .name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#1e2630}
.goods-item__bottom{display:flex;align-items:center;justify-content:space-between;gap:.25rem;margin-top:.4375rem}
.goods-item__price{display:flex;align-items:center;flex:1;min-width:0;font-family:ttf-HYX,serif;font-size:1.125rem;
  font-weight:500;line-height:1.5625rem;color:#1e2630}
.goods-item__price text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.goods-item__crystal{width:1.125rem;height:1.125rem;margin-right:.125rem;object-fit:contain}
.exchange-tag{flex-shrink:0;width:2.375rem;height:1.5rem;background-color:#184aef;display:flex;align-items:center;
  justify-content:center;font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;
  color:#fff;border-radius:.875rem}

/* 空态 */
.empty{display:flex;align-items:center;flex-direction:column;grid-column:1/-1;padding-top:3rem}
.empty__image{width:7.375rem;height:7.5rem;object-fit:contain}
.empty-text{margin-top:.875rem;color:#0e0e0f;font-size:.6875rem;line-height:1rem;text-align:center}

/* 确认兑换弹层（源码原值） */
.exchange-modal-wrap{padding:1rem}
.exchange-modal__title{font-family:ttf-HYX,serif;font-size:1.375rem;font-weight:500;line-height:2.125rem;
  color:#1e2630;text-align:center}
.exchange-modal{width:100%;min-height:8.75rem;margin-top:.875rem;padding:.625rem;box-sizing:border-box;
  border:.0625rem solid #ececec;border-radius:.5rem;background-color:#fff}
.exchange-top{display:flex;align-items:center;height:4.1875rem}
.exchange-cover{width:4.1875rem;height:4.1875rem;border-radius:.5rem;flex-shrink:0;object-fit:cover;background:#f7f8fa}
.exchange-info{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 6.625rem;grid-template-rows:1.25rem 1fr;
  height:4.1875rem;margin-left:.5rem;padding-top:.25rem;box-sizing:border-box;text-align:left}
.exchange-name{grid-column:1/-1;grid-row:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#1e2630}
.exchange-issue{grid-column:1;grid-row:2;margin-top:.25rem;font-family:regular,sans-serif;font-size:.6875rem;
  font-weight:400;line-height:1rem;color:#1e2630}
.exchange-quantity{grid-column:2;grid-row:2;align-self:end;justify-self:end;display:flex;align-items:center;gap:.375rem}
.shop-exchange-button{width:1.875rem;height:1.875rem;flex-shrink:0;cursor:pointer}
.exchange-count{min-width:1.5rem;text-align:center;font-family:semibold,sans-serif;font-size:.875rem;
  font-weight:600;color:#1e2630}
.exchange-divider{margin:1.1875rem .0625rem 0;border-top:.0625rem solid rgba(0,0,0,.05)}
.exchange-cost-row{display:flex;align-items:center;justify-content:space-between;height:1.6875rem;margin-top:.5625rem}
.exchange-cost-label{font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#1e2630}
.exchange-cost-value{display:flex;align-items:center}
.exchange-do-icon{width:1.125rem;height:1.125rem;flex-shrink:0}
.exchange-cost-num{margin-left:.125rem;font-family:ttf-HYX,serif;font-size:1.125rem;font-weight:500;
  line-height:1.5625rem;color:#1e2630}
.exchange-hint{margin-top:.5625rem;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;
  line-height:1.0625rem;color:#ff3c3c;text-align:center}
.exchange-actions{display:flex;gap:.5625rem;margin-top:.875rem}
.exchange-actions .action-btn{flex:1;height:2.75rem;display:flex;align-items:center;justify-content:center;
  font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;cursor:pointer}
.action-btn--cancel{color:#184aef;background-color:#fff;border:.0625rem solid #184aef}
.action-btn--submit{color:#fff;background-color:#184aef}
</style>
