<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 市场盲盒详情
 * 源码 pages/market/detail/box/index（组件 Zr，scope data-v-0099ed64）
 * 入口：挂单列表 → 盲盒挂单行 → 市场盲盒详情（query {id}）
 * 真实接口：POST /market/market/MarketDetail/ids/{id}
 *   info:{price, product:{name,main_image,total_num,collectionlist,introduce_image,purchase_information,series}}
 * 底部操作组件 Qr：立即购买 → MarketSubmit {id}
 * preview=1 → 样例数据仅供 UI 核验
 */
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { getMarketBoxDetail } from '../mock/box'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
// 默认走 mock（src/mock/box.js getMarketBoxDetail），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
// 本地 /img/ 直出，不拼原站 CDN
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')

const info = ref(null)
const loading = ref(true)
// 无 id 时用默认挂单 id，保证详情页直接访问也有 mock 数据
const id = Number(route.query.id || 9101)
const title = computed(() => info.value?.product?.name || '')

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
      // 默认 mock：按 id 取本地盲盒详情数据
      info.value = getMarketBoxDetail(id)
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
  <div class="box-detail-page-wrap">
    <div class="box-detail-navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><img class="box-detail-navbar__logo" src="/img/product/collection-detail-header-logo.png" alt=""></div>

    <template v-if="info">
      <div class="box-detail-page">
        <div class="collection-detail-show">
          <img class="collection-detail-show__image" :src="imgUrl(info.product.main_image)" alt="">
          <div class="collection-detail-show__name-row"><div class="collection-detail-show__name">{{ title }}</div><img class="collection-detail-show__barcode" src="/img/product/collection-detail-barcode.png" alt=""></div>
          <div class="collection-detail-show__series">{{ info.product.series?.name || info.product.series_name || '盲盒系列' }}</div>
          <div class="box-detail-stats">
            <div class="box-detail-stats__item"><div class="box-detail-stats__label">寄售价</div><div class="box-detail-stats__value"><text class="box-detail-stats__currency">¥</text><text>{{ info.price }}</text></div></div>
            <div class="box-detail-stats__divider"></div>
            <div class="box-detail-stats__item box-detail-stats__item--right"><div class="box-detail-stats__label">限量</div><div class="box-detail-stats__value"><text>{{ info.product.total_num }}</text><text class="box-detail-stats__unit">份</text></div></div>
          </div>
        </div>

        <div class="box-detail-content">
          <template v-if="info.product.collectionlist?.length">
            <div class="box-detail-collections__title">包含藏品</div>
            <div class="box-detail-collections__list">
              <div v-for="c in info.product.collectionlist" :key="c.id" class="collection-chip">
                <img :src="imgUrl(c.listimg || c.main_image)" alt=""><span>{{ c.name }}</span>
              </div>
            </div>
          </template>
          <div class="w-ino-card box-detail-story"><div class="w-ino-card__title"><span class="title-primary">盲盒</span><span>故事</span></div><div class="w-ino-card__content" v-html="info.product.introduce_image"></div></div>
          <div v-if="info.product.purchase_information" class="w-ino-card box-detail-notice"><div class="w-ino-card__title"><span class="title-primary">盲盒</span><span>须知</span></div><div class="w-ino-card__content" v-html="info.product.purchase_information"></div></div>
        </div>
      </div>
    </template>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无数据</div></div>

    <div v-if="info" class="market-action"><button class="market-action__buy" @click="buy">立即购买</button></div>
  </div>
</template>

<style scoped>
.box-detail-page-wrap{min-height:100vh;background:#fff;padding-bottom:calc(5.5rem + env(safe-area-inset-bottom))}
.box-detail-navbar{display:flex;align-items:center;justify-content:space-between;height:2.75rem;padding:.375rem .8125rem .375rem .9375rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem}
.box-detail-navbar__logo{width:6.5rem;height:2rem}
.collection-detail-show{margin:.625rem 1.75rem 0}
.collection-detail-show__image{width:100%;height:20.25rem;object-fit:cover;border-radius:.5rem}
.collection-detail-show__name-row{display:flex;align-items:center;justify-content:space-between;margin-top:1rem}
.collection-detail-show__name{font-family:ttf-HYX,sans-serif;font-size:1.25rem;color:#1a1a1a}
.collection-detail-show__barcode{width:4rem;height:1.25rem}
.collection-detail-show__series{margin-top:.25rem;font-family:ttf-HYX,sans-serif;font-weight:600;font-size:.875rem;line-height:.875rem;color:#8e8e8e}
.box-detail-stats{display:flex;align-items:center;margin-top:.6875rem;padding:.625rem 0 .5rem;border-top:.0625rem solid #ececec}
.box-detail-stats__item{flex:1;min-width:0}
.box-detail-stats__item--right{text-align:right}
.box-detail-stats__item--right .box-detail-stats__value{justify-content:flex-end}
.box-detail-stats__label{font-family:regular,sans-serif;font-size:.625rem;line-height:1.1875rem;color:#0e0e0f}
.box-detail-stats__value{display:flex;align-items:baseline;font-family:ttf-HYX,sans-serif;font-size:1.625rem;line-height:2.25rem;color:#0e0e0f}
.box-detail-stats__currency{margin-right:.25rem;font-size:1rem}
.box-detail-stats__unit{margin-left:.125rem;font-family:semibold,sans-serif;font-weight:600;font-size:.875rem}
.box-detail-stats__divider{width:.0625rem;height:2.1875rem;background:#ececec}
.box-detail-content{margin:.875rem 1rem 0}
.box-detail-collections__title{font-family:ttf-HYX,sans-serif;font-size:1.125rem;color:#000}
.box-detail-collections__list{display:flex;gap:.75rem;margin-top:.375rem;overflow-x:auto}
.collection-chip{flex:none;width:6rem}
.collection-chip img{width:6rem;height:6rem;object-fit:cover;border-radius:.25rem}
.collection-chip span{display:block;margin-top:.25rem;font-size:.6875rem;color:#333;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.w-ino-card{margin-top:.875rem}
.w-ino-card__title{font-family:ttf-HYX,sans-serif;font-size:1.125rem;color:#000}
.w-ino-card__title .title-primary{color:#000}
.w-ino-card__content{margin-top:.5rem;border-radius:.5rem;overflow:hidden;font-size:.8125rem;color:#333}
.w-ino-card__content :deep(img){max-width:100%;height:auto;display:block}
.box-detail-notice{margin-top:.75rem}
.market-action{position:fixed;bottom:0;left:0;display:flex;align-items:center;width:100vw;padding:.75rem 1rem;box-sizing:border-box;background:#fff;border-top:.0625rem solid #f0f0f0;padding-bottom:calc(.75rem + env(safe-area-inset-bottom))}
.market-action__buy{flex:1;height:2.75rem;border:0;border-radius:.5rem;background:url('/img/product/primary-action-bg.png') 0 0/100% 100% no-repeat;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:1rem;color:#fff;cursor:pointer}
.empty{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f}
</style>
