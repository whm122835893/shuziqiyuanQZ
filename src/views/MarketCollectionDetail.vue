<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 市场藏品详情
 * 源码 pages/market/detail/collection/index（组件 Jr，scope data-v-79f9a355）
 * 入口：挂单列表 → 藏品挂单行 → 市场藏品详情（query {id}，id=市场挂单id）
 * 真实接口：POST /market/market/MarketDetail/ids/{id}
 *   info:{price, goods_type, product:{name,main_image,listimg,total_num,flux,is_like,series,introduce_image,purchase_information,publisher}, user_collection:{collection_code}}
 * 底部操作组件 Qr：立即购买 → MarketSubmit {id}
 * preview=1 → 样例数据仅供 UI 核验
 */
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { getMarketCollectionDetail } from '../mock/market'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
// 默认走 mock（src/mock/market.js getMarketCollectionDetail），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
// 本地 /img/ 直出，不拼原站 CDN
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')
const preview = route.query.preview === '1'

const info = ref(null)
const loading = ref(true)
// 无 id 时用默认挂单 id（6001），保证详情页直接访问也有 mock 数据（原站无 id 属正常空态，本项目做演示）
const id = Number(route.query.id || 6001)

const title = computed(() => {
  if (!info.value) return ''
  const code = info.value.user_collection?.collection_code
  return code ? `${info.value.product.name} #${code}` : `${info.value.product.name}`
})
const priceSplit = computed(() => {
  const [i = '0', d = ''] = String(info.value?.price ?? '0').split('.')
  return { integer: i, decimal: d ? `.${d}` : '' }
})

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const load = async () => {
  loading.value = true
  try {
    if (useMock.value) {
      // 默认 mock：按 id 取本地详情数据（preview 也走同一份，图片为本地素材）
      info.value = getMarketCollectionDetail(id)
    } else {
      const r = await fetch(`${API}/market/market/MarketDetail/ids/${id}`, { method: 'POST', headers: { token: token.value } }).then((x) => x.json())
      if (r.code === 1 && r.data) info.value = r.data
      else showToast({ message: r.msg || '加载失败', icon: 'none' })
    }
  } catch (e) { showToast({ message: '加载失败', icon: 'none' }) }
  finally { loading.value = false }
}
const buy = () => router.push({ path: '/pages/market/submit/index', query: { id: String(id) } })

onMounted(async () => { if (!useMock.value) await ensureToken(); load() })
</script>

<template>
  <div class="collection-detail-page">
    <div class="collection-detail-navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><img class="collection-detail-navbar__logo" src="/img/product/collection-detail-header-logo.png" alt=""></div>

    <template v-if="info">
      <div class="collection-detail-show">
        <img class="collection-detail-show__image" :src="imgUrl(info.product.main_image || info.product.listimg)" alt="">
        <div class="collection-detail-show__name-row"><div class="collection-detail-show__name">{{ title }}</div><img class="collection-detail-show__barcode" src="/img/product/collection-detail-barcode.png" alt=""></div>
        <div class="collection-detail-show__series">{{ info.product.series?.name || '藏品系列' }}</div>
        <div class="collection-detail-stats">
          <div class="collection-detail-stats__item"><div class="collection-detail-stats__label">寄售价</div><div class="collection-detail-stats__value"><text class="collection-detail-stats__minor">¥</text><text>{{ priceSplit.integer }}</text><text class="collection-detail-stats__unit">{{ priceSplit.decimal }}</text></div></div>
          <div class="collection-detail-stats__divider"></div>
          <div class="collection-detail-stats__item collection-detail-stats__item--center"><div class="collection-detail-stats__label">限量</div><div class="collection-detail-stats__value"><text>{{ info.product.total_num }}</text><text class="collection-detail-stats__unit">份</text></div></div>
          <div class="collection-detail-stats__divider"></div>
          <div class="collection-detail-stats__item collection-detail-stats__item--right"><div class="collection-detail-stats__label">流通</div><div class="collection-detail-stats__value"><text>{{ info.product.flux }}</text><text class="collection-detail-stats__unit">份</text></div></div>
        </div>
        <div class="collection-detail-show__publisher">
          <img class="collection-detail-show__avatar" :src="imgUrl(info.product.publisher?.user?.avatar)" alt="">
          <div class="collection-detail-show__publisher-copy"><div>品牌方</div><div class="collection-detail-show__publisher-name">{{ info.product.publisher?.user?.nickname || '-' }}</div></div>
          <img class="collection-detail-show__watermark" src="/img/product/watermark.png" alt="">
        </div>
      </div>

      <div class="collection-detail-info">
        <div class="w-ino-card"><div class="w-ino-card__title"><span class="title-primary">藏品</span><span>故事</span></div><div class="w-ino-card__content" v-html="info.product.introduce_image"></div></div>
        <div class="w-ino-card collection-detail-info__notice"><div class="w-ino-card__title"><span class="title-primary">藏品</span><span>须知</span></div><div class="w-ino-card__content" v-html="info.product.purchase_information"></div></div>
      </div>
    </template>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无数据</div></div>

    <!-- 底部市场操作栏（源码 Qr 组件） -->
    <div v-if="info" class="market-action">
      <button class="market-action__buy" @click="buy">立即购买</button>
    </div>
  </div>
</template>

<style scoped>
.collection-detail-page{min-height:100vh;background:#fff;padding-bottom:calc(5.5rem + env(safe-area-inset-bottom))}
.collection-detail-navbar{display:flex;align-items:center;justify-content:space-between;height:2.75rem;padding:.375rem .8125rem .375rem .9375rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem}
.collection-detail-navbar__logo{width:6.5rem;height:2rem}
.collection-detail-show{margin:.625rem 1.75rem 0}
.collection-detail-show__image{width:100%;height:20.25rem;object-fit:cover;border-radius:.5rem}
.collection-detail-show__name-row{display:flex;align-items:center;justify-content:space-between;margin-top:1rem}
.collection-detail-show__name{font-family:ttf-HYX,sans-serif;font-size:1.25rem;color:#1a1a1a}
.collection-detail-show__barcode{display:block;width:5.1875rem;height:1.75rem;flex:0 0 auto;margin-top:.3125rem}
.collection-detail-show__series{display:inline-flex;align-items:center;margin-top:.25rem;padding:.125rem .375rem;box-sizing:border-box;border:.03125rem solid #184aef;border-radius:.25rem;color:#184aef;font-family:regular,sans-serif;font-size:.625rem}
.collection-detail-stats{display:grid;grid-template-columns:minmax(0,1fr) .0625rem minmax(0,1fr) .0625rem minmax(0,1fr);align-items:center;margin-top:.6875rem;padding:.625rem 0 .5rem;border-top:.0625rem solid #ececec}
.collection-detail-stats__item{min-width:0}
.collection-detail-stats__item--center{text-align:center}
.collection-detail-stats__item--right{text-align:right}
.collection-detail-stats__label{font-family:regular,sans-serif;font-size:.625rem;line-height:1.1875rem;color:#0e0e0f}
.collection-detail-stats__value{display:flex;align-items:baseline;min-width:0;font-family:ttf-HYX,sans-serif;font-size:1.375rem;line-height:2rem;color:#0e0e0f}
.collection-detail-stats__item--center .collection-detail-stats__value{justify-content:center}
.collection-detail-stats__item--right .collection-detail-stats__value{justify-content:flex-end}
.collection-detail-stats__minor{margin-right:.125rem;font-size:.8125rem}
.collection-detail-stats__unit{margin-left:.125rem;font-family:semibold,sans-serif;font-weight:600;font-size:.8125rem}
.collection-detail-stats__divider{width:.0625rem;height:2.1875rem;background:#ececec}
.collection-detail-show__publisher{display:flex;align-items:center;margin-top:.875rem;padding:.75rem;border-radius:.5rem;background:#f8f8f8}
.collection-detail-show__avatar{width:2.5rem;height:2.5rem;border-radius:50%}
.collection-detail-show__publisher-copy{margin-left:.625rem;font-size:.75rem;color:#999}
.collection-detail-show__publisher-name{margin-top:.125rem;color:#000;font-family:semibold,sans-serif;font-size:.8125rem;font-weight:600;line-height:1.125rem}
.collection-detail-show__watermark{width:3.5rem;height:1.5rem;margin-left:auto}
.collection-detail-info{margin:.875rem 1rem 0}
.w-ino-card{margin-bottom:.75rem}
.w-ino-card__title{font-family:ttf-HYX,sans-serif;font-size:1.125rem;color:#000}
.w-ino-card__title .title-primary{color:#000}
.w-ino-card__content{margin-top:.5rem;border-radius:.5rem;overflow:hidden;font-size:.8125rem;color:#333}
.w-ino-card__content :deep(img){max-width:100%;height:auto;display:block}
.collection-detail-info__notice{margin-top:.75rem}
.market-action{position:fixed;bottom:0;left:0;display:flex;align-items:center;width:100vw;padding:.75rem 1rem;box-sizing:border-box;background:#fff;border-top:.0625rem solid #f0f0f0;padding-bottom:calc(.75rem + env(safe-area-inset-bottom))}
.market-action__buy{flex:1;height:2.75rem;border:0;border-radius:.5rem;background:url('/img/product/primary-action-bg.png') 0 0/100% 100% no-repeat;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:1rem;color:#fff;cursor:pointer}
.empty{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f}
</style>
