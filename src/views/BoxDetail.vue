<template>
  <!-- 盲盒详情/购买页（源码 pages/product/detail/box/index，name: BoxDetail，scope data-v-a5738d6d）
       入口：首发资产盲盒卡片 → BoxDetail {id}
       真实接口：GET /box/blind_box/BoxDetail/ids/{id}
       与藏品详情差异：series 兜底「盲盒系列」、隐藏品牌方、故事/须知标题「盲盒」、购买跳 OrderSubmit -->
  <div class="box-detail-page">
    <!-- 导航栏 -->
    <div class="box-detail-navbar">
      <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      <img class="box-detail-navbar__logo" src="/img/product/collection-detail-header-logo.png" alt="logo">
    </div>

    <div v-if="loading" class="page-loading">加载中…</div>
    <template v-else-if="product">
      <!-- 头图区 -->
      <div class="box-detail-show">
        <img class="box-detail-show__image" :src="imgUrl(product.main_image)" alt="">
        <div class="box-detail-show__name-row">
          <div class="box-detail-show__name">{{ product.name }}</div>
          <img class="box-detail-show__barcode" src="/img/product/collection-detail-barcode.png" alt="条码">
        </div>
        <div class="box-detail-show__series">{{ product.series?.name || '盲盒系列' }}</div>

        <!-- 发售数量 / 发售价格 -->
        <div class="box-detail-stats">
          <div class="box-detail-stats__item">
            <div class="box-detail-stats__label">发售数量</div>
            <div class="box-detail-stats__value">
              <text>{{ product.total_num }}</text>
              <text class="box-detail-stats__unit">份</text>
            </div>
          </div>
          <div class="box-detail-stats__divider"></div>
          <div class="box-detail-stats__item box-detail-stats__item--price">
            <div class="box-detail-stats__label">发售价格</div>
            <div class="box-detail-stats__value">
              <text class="box-detail-stats__currency">¥</text>
              <text class="box-detail-stats__price-major">{{ priceSplit.integer }}</text>
              <text v-if="priceSplit.decimal" class="box-detail-stats__price-minor">{{ priceSplit.decimal }}</text>
            </div>
          </div>
        </div>
      </div>

      <!-- 盲盒故事 / 盲盒须知 -->
      <div class="box-detail-info">
        <div class="w-ino-card w-ino-card--box-detail">
          <div class="w-ino-card__title"><span class="title-primary">盲盒</span><span>故事</span></div>
          <div class="w-ino-card__content" v-html="product.introduce_image"></div>
        </div>
        <div class="w-ino-card w-ino-card--box-detail box-detail-info__notice">
          <div class="w-ino-card__title"><span class="title-primary">盲盒</span><span>须知</span></div>
          <div class="w-ino-card__content" v-html="product.purchase_information"></div>
        </div>
      </div>
    </template>

    <!-- 购买栏 -->
    <div v-if="!loading && product" class="product-action product-action--box-detail">
      <div class="fixed">
        <button v-if="status === 'selling'" class="w-footer-btn primary" @click="goBuy">立即购买</button>
        <button v-else-if="status === 'soldOut'" class="w-footer-btn disabled">已售罄</button>
        <button v-else-if="status === 'unSell'" class="w-footer-btn disabled">发售倒计时：{{ countTime }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 盲盒详情 · pages/product/detail/box/index（组件 Bo，scope data-v-a5738d6d）
 * 真实接口：GET /box/blind_box/BoxDetail/ids/{id} → data 商品对象
 * 入口参数：id（route.query.id）
 * ?preview=1 → 样例数据仅供 UI 核验（真实盲盒接口当前无在售数据）
 */
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { getBoxDetail } from '../mock/box'

const route = useRoute()
const router = useRouter()
const preview = computed(() => route.query.preview === '1')
// 默认走 mock（src/mock/box.js），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const product = ref(null)
const loading = ref(true)

const API = API_BASE
const CDN = IMG_BASE
// 本地 /img/ 直出，仅 /uploads/... 拼 CDN（mock 已全用 /img/）
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : (String(p).startsWith('/uploads') ? CDN + p : p)) : '')

const priceSplit = computed(() => {
  const [integer = '0', decimal = ''] = String(product.value?.price ?? '0').replace(/^¥\s*/, '').split('.')
  return { integer, decimal: decimal ? `.${decimal}` : '' }
})

// 源码 bo()：now<start → unSell；now>end 或 has_num===0 → soldOut；否则 selling
const status = computed(() => {
  const p = product.value
  if (!p) return 'unSell'
  const now = Date.now()
  const start = (p.release_time || p.start_time || 0) * 1000
  const end = (p.end_time || 0) * 1000
  if (p.has_num === 0) return 'soldOut'
  if (start && now < start) return 'unSell'
  if (end && now > end) return 'soldOut'
  return 'selling'
})
const countTime = computed(() => {
  const p = product.value
  if (!p) return ''
  const diff = Math.max(0, Math.floor(((p.release_time || p.start_time || 0) * 1000 - Date.now()) / 1000))
  const f = (n) => String(n).padStart(2, '0')
  return `${f(Math.floor(diff / 3600))}:${f(Math.floor((diff % 3600) / 60))}:${f(diff % 60)}`
})

const load = async () => {
  // 无 id 用默认盲盒 id（9101），保证详情页直接访问也有 mock 数据（原站无 id 属正常空态，本项目做演示）
  const id = Number(route.query.id || 9101)
  try {
    if (useMock.value) {
      // 默认 mock：按 id 取本地盲盒数据（preview 也走同一份）
      product.value = getBoxDetail(id)
    } else {
      const r = await fetch(`${API}/box/blind_box/BoxDetail/ids/${id}`).then((x) => x.json())
      if (r.code === 1 && r.data) product.value = r.data
      else showToast({ message: r.msg || '加载失败', icon: 'none' })
    }
  } catch (e) {
    showToast({ message: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 源码 ho：goods_type==BOX → OrderSubmit{id}
const goBuy = () => {
  const pid = product.value?.id || route.query.id
  router.push({ path: '/pages/order/submit/index', query: { id: String(pid) } })
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/product/index/index')
}

load()
</script>

<style scoped>
.box-detail-page{min-height:100vh;background:#fff;padding-bottom:calc(5.5rem + env(safe-area-inset-bottom))}
.box-detail-navbar{display:flex;align-items:center;justify-content:space-between;height:2.75rem;
  padding:.375rem .8125rem .375rem .9375rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem;cursor:pointer}
.box-detail-navbar__logo{width:6.5rem;height:2rem}
.page-loading{padding-top:40vh;text-align:center;color:#999;font-size:.875rem}

.box-detail-show{margin:.625rem 1.75rem 0}
.box-detail-show__image{display:block;width:19.9375rem;height:19.9375rem;border-radius:.75rem}
.box-detail-show__name-row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;margin-top:.75rem}
.box-detail-show__name{min-width:0;font-family:semibold,sans-serif;font-size:1.125rem;font-weight:600;
  line-height:1.1875rem;color:#0e0e0f;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.box-detail-show__barcode{display:block;width:5.1875rem;height:1.75rem;flex:0 0 auto;margin-top:.3125rem}
.box-detail-show__series{display:inline-flex;align-items:center;margin-top:.25rem;padding:.125rem .375rem;
  box-sizing:border-box;border:.03125rem solid #184aef;border-radius:.25rem;color:#184aef;
  font-family:regular,sans-serif;font-size:.625rem}

.box-detail-stats{display:flex;align-items:center;margin-top:.6875rem;padding:.625rem 0 .5rem;
  border-top:.0625rem solid #ececec}
.box-detail-stats__item{flex:1}
.box-detail-stats__item--price{text-align:right}
.box-detail-stats__item--price .box-detail-stats__value{justify-content:flex-end}
.box-detail-stats__label{color:#0e0e0f;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;
  line-height:1.1875rem}
.box-detail-stats__value{display:flex;align-items:baseline;color:#0e0e0f;font-family:ttf-HYX,sans-serif;
  font-size:1.625rem;font-weight:400;line-height:2.25rem}
.box-detail-stats__unit{margin-left:.125rem;font-size:.875rem;font-family:semibold,sans-serif;
  font-weight:600;line-height:1.125rem}
.box-detail-stats__divider{width:.0625rem;height:2.1875rem;background:#ececec}
.box-detail-stats__currency{margin-right:.25rem}
.box-detail-stats__currency,.box-detail-stats__price-minor{font-family:ttf-HYX,sans-serif;
  font-size:1rem;font-weight:400;line-height:1.375rem}
.box-detail-stats__price-major{font-family:ttf-HYX,sans-serif;font-size:1.625rem;font-weight:400;
  line-height:2.25rem}

.box-detail-info{margin:1rem 1rem 0}
.box-detail-info__notice{margin-top:.75rem}
.w-ino-card__title{font-family:ttf-HYX,sans-serif;font-size:1.125rem;font-weight:400;line-height:1.5625rem;color:#000}
.w-ino-card__title .title-primary{color:#184aef}
.w-ino-card--box-detail .w-ino-card__content{margin-top:.375rem;background-color:#f5f8fb;padding:.625rem;
  border-radius:.75rem}
.w-ino-card__content :deep(*){color:rgba(30,38,48,.5)!important;font-family:regular,sans-serif!important;
  font-size:.75rem!important;font-weight:400!important;line-height:1.125rem!important}
.box-detail-info__notice :deep(*){color:#1e2630!important}

.product-action .fixed{z-index:2;position:fixed;bottom:0;left:0;width:23.4375rem;display:flex;flex-direction:column;
  justify-content:center;align-items:center;box-sizing:border-box;
  padding:.5625rem 1rem;padding-bottom:calc(.75rem + env(safe-area-inset-bottom));background:#fff;
  border-top:.0625rem solid rgba(24,74,239,.12)}
.w-footer-btn{height:3.25rem;border-radius:.75rem;font-family:semibold,sans-serif;font-size:1.125rem;font-weight:600;
  color:#fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:21.4375rem;border:0;
  cursor:pointer}
.w-footer-btn.primary{background-color:transparent;background-image:url(/img/product/primary-action-bg.png);
  background-repeat:no-repeat;background-position:center;background-size:100% 100%}
.w-footer-btn.disabled{background-color:transparent;background-image:url(/img/product/disabled-action-bg.png);
  background-repeat:no-repeat;background-position:center;background-size:100% 100%}
</style>
