<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 委托页（委托买入）
 * 源码 pages/market/entrustBuy/index（组件 oi，scope data-v-374887bf）
 * 入口：市场挂单列表 → 委托 tab
 * 真实接口：
 *  - 商品详情 POST /market/market/marketGoodsDetail {id,type}
 *  - 置顶卡数量 POST /market/trade/check_nums
 *  - 创建委托 POST /market/trade/createEntrust {collection_id,pay_way,max_price,number,is_top}
 * preview=1 → 样例数据仅供 UI 核验
 */
import { ref, reactive, computed, onMounted, toRefs } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { getMarketDetail, getMarketTradeLimit, getTopCount } from '../mock/market'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
// 本地 /img/ 与 http(s) 直出，不拼原站 CDN
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')
const preview = computed(() => route.query.preview === '1')

const state = reactive({
  loading: true, info: null, agree: true,
  form: { collection_id: 0, pay_way: 'huifu', max_price: '', number: 1, is_top: 0 },
  topCount: 0, topLoading: false, topErr: false, submitting: false
})

const { loading, info, agree, form, topLoading, topErr, topCount } = toRefs(state)
const goodsType = computed(() => state.info ? (state.info.goods_type == 1 ? '盲盒' : '数藏') : '')
const limitPrice = computed(() => state.info ? String(state.info.reprice_limit || state.info.max_price || '') : '')
const priceSplit = computed(() => {
  if (!limitPrice.value) return { integer: '--', decimal: '' }
  const n = Number(limitPrice.value)
  const s = Number.isFinite(n) ? n.toFixed(2) : limitPrice.value
  const [i = '--', d = ''] = s.split('.')
  return { integer: i, decimal: d ? `.${d}` : '' }
})
const floorMin = computed(() => state.info ? Number(state.info.price_info?.min || 0) : 0)
const floorMax = computed(() => state.info ? Number(state.info.price_info?.max || 0) : 0)
const suggestPrice = computed(() => floorMax.value ? floorMax.value.toFixed(2) : '--')
const numberModel = computed({
  get: () => state.form.number ? String(state.form.number) : '',
  set: (v) => { const n = Number(v); state.form.number = Number.isFinite(n) ? n : 0 }
})
const priceValid = computed(() => {
  if (!state.info) return true
  if (state.info.reprice_min_limit && Number(state.form.max_price) < Number(state.info.reprice_min_limit)) return false
  if (state.info.reprice_limit && Number(state.form.max_price) > Number(state.info.reprice_limit)) return false
  return true
})
const topChecked = computed({
  get: () => state.form.is_top === 1,
  set: (v) => { state.form.is_top = v && state.topCount > 0 ? 1 : 0 }
})
const canSubmit = computed(() => !(
  state.form.pay_way && Number(state.form.max_price) > 0 && state.form.number > 0 && state.agree && priceValid.value
) || state.submitting || (topChecked.value && state.topLoading))

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const req = async (path, data) => {
  try {
    return await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value }, body: JSON.stringify(data || {}) }).then((x) => x.json())
  } catch (e) { return {} }
}
const loadTopCount = async () => {
  if (state.topLoading) return
  state.topLoading = true; state.topErr = false
  try {
    let n
    if (useMock.value) n = getTopCount().num
    else {
      const r = await req('/market/trade/check_nums')
      n = Number(r.data?.num)
    }
    state.topCount = Number.isFinite(n) ? Math.max(0, n) : 0
    if (state.topCount < 1) state.form.is_top = 0
  } catch (e) { state.topCount = 0; state.form.is_top = 0; state.topErr = true }
  finally { state.topLoading = false }
}
const load = async () => {
  // 无 id 用默认挂单 6001
  const id = Number(route.query.id || 6001), model = Number(route.query.model || 2)
  state.loading = true
  try {
    if (preview.value) {
      state.info = { id, goods_type: model, name: '数字起源典藏盲盒 · 第一弹', main_image: '/uploads/sample/market-cover.png',
        reprice_limit: 200, reprice_min_limit: 50, price_info: { min: 80, max: 150 } }
      state.topCount = 2
    } else if (useMock.value) {
      // 默认 mock：市场商品详情 + 委托限价（地板价区间），置顶卡数
      const limit = getMarketTradeLimit(id)
      state.info = {
        ...getMarketDetail(id, model),
        reprice_limit: limit.reprice_limit,
        reprice_min_limit: limit.reprice_min_limit,
        price_info: limit.price_info
      }
      state.topCount = getTopCount().num
    } else {
      const r = await req('/market/market/marketGoodsDetail', { id, type: model })
      if (r.code === 1 && r.data) state.info = r.data
      else showToast({ message: r.msg || '加载失败', icon: 'none' })
      await loadTopCount()
    }
  } finally { state.loading = false }
}
const useSuggest = () => { if (floorMax.value) state.form.max_price = floorMax.value.toFixed(2) }
const submit = async () => {
  if (!state.info) return
  if (!priceValid.value) return showToast({ icon: 'none', title: '委托价格未在限价区间内' })
  if (canSubmit.value) return
  if (preview.value || useMock.value) return showToast({ message: '委托已提交（mock 演示，第三方支付 H5 暂未接入）', icon: 'none' })
  state.form.collection_id = state.info.id
  state.submitting = true
  try {
    const r = await req('/market/trade/createEntrust', { ...state.form })
    state.form.is_top = 0; loadTopCount()
    showToast({ message: r.msg || (r.code === 1 ? '委托已提交' : '提交失败'), icon: 'none' })
  } finally { state.submitting = false }
}
const goAgreement = () => router.push({ path: '/pages/richText/index', query: { key: 'usageterms' } })

onMounted(async () => { if (!useMock.value) await ensureToken(); load() })
</script>

<template>
  <div class="entrust-buy-page">
    <div class="nav-bar">
      <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()">
      <div class="nav-title">委托</div>
      <div class="nav-side"></div>
    </div>

    <div v-if="!loading && info" class="page-body">
      <!-- 商品卡 -->
      <div class="product-card">
        <div class="goods-img-wrap"><img class="goods-img" :src="imgUrl(info.main_image)" alt=""></div>
        <div class="product-info">
          <div class="name">{{ info.name }}</div>
          <div class="product-line"></div>
          <div class="limit-label">寄售限价（最高）</div>
          <div class="limit-price"><text class="limit-price__currency">¥</text><text class="limit-price__integer">{{ priceSplit.integer }}</text><text v-if="priceSplit.decimal" class="limit-price__decimal">{{ priceSplit.decimal }}</text></div>
        </div>
        <img class="product-brand" src="/img/market/beg/product-brand.png" alt="">
      </div>

      <!-- 委托表单 -->
      <div class="form-card">
        <div class="panel-title-row"><div class="panel-title">委托价格</div><div v-if="floorMin" class="panel-desc">不得低于地板价的70%，当前地板价为{{ floorMin }}元</div></div>
        <div class="plain-input"><span class="prefix-yuan">¥</span><input v-model="form.max_price" type="number" placeholder="1~99999"></div>
        <div class="helper-row"><div class="helper-left">建议出价 <text class="suggest-price">￥{{ suggestPrice }}</text> 高价挂单更快成交</div><div class="helper-right" @click="useSuggest">使用价格</div></div>
        <div v-if="info.reprice_limit || info.reprice_min_limit" class="limit-hint" :class="{ invalid: !priceValid }">
          <template v-if="info.reprice_limit && info.reprice_min_limit">当前{{ goodsType }}最高限价 ¥{{ info.reprice_limit }} · 最低限价 ¥{{ info.reprice_min_limit }}</template>
          <template v-else-if="info.reprice_limit">当前{{ goodsType }}最高限价 ¥{{ info.reprice_limit }}</template>
          <template v-else>当前{{ goodsType }}最低限价 ¥{{ info.reprice_min_limit }}</template>
        </div>
        <div class="field-divider"></div>
        <div class="panel-title-row quantity-title-row"><div class="panel-title">购买数量</div><div class="panel-desc">钱包C最大支持9笔求购</div></div>
        <div class="plain-input"><input v-model="numberModel" type="number" placeholder="1~99999"></div>

        <!-- 置顶委托 -->
        <div v-if="topLoading || topErr || topCount > 0" class="top-card">
          <div class="top-card__heading"><text class="top-card__title">置顶委托</text><text v-if="!topLoading && !topErr" class="top-card__count">我的置顶卡：{{ topCount }}张</text></div>
          <div v-if="topLoading" class="top-card__message">置顶卡数量加载中…</div>
          <div v-else-if="topErr" class="top-card__message" @click="loadTopCount">置顶卡数量加载失败，点击重试</div>
          <div v-else class="top-card__option" @click="topChecked = !topChecked">
            <text class="top-card__label">消耗置顶卡×1</text>
            <input type="checkbox" :checked="topChecked" @click.stop style="accent-color:#184aef;width:1.25rem;height:1.25rem">
          </div>
        </div>
      </div>

      <!-- 支付方式 -->
      <div class="pay-card">
        <div class="pay-card__title">支付方式</div>
        <div class="wallet-row"><img src="/img/market/entrust-buy/entrust-buy-pay-icon.png" alt=""><div><div class="wallet-name">汇付天下</div><div class="wallet-desc">合作钱包</div></div></div>
      </div>

      <!-- 服务须知 -->
      <div class="service-section">
        <div class="service-title">服务须知</div>
        <label class="agreement"><input type="checkbox" v-model="agree"><span>我已同意</span></label><span class="agreement-link" @click="goAgreement">《用户协议》</span>
      </div>
    </div>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无数据</div></div>

    <div class="footer-bar"><button class="submit-btn" :disabled="canSubmit" @click="submit">立即委托</button></div>
  </div>
</template>

<style scoped>
.entrust-buy-page{min-height:100vh;background:#fff;padding-bottom:calc(6rem + env(safe-area-inset-bottom))}
.nav-bar{position:fixed;top:0;left:0;z-index:900;display:flex;align-items:center;width:100vw;height:2.75rem;padding-inline:.75rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem}
.nav-title{flex:1;text-align:center;font-family:'PingFang SC',sans-serif;font-size:1rem;font-weight:600;color:#1e2630}
.nav-side{width:1rem}
.page-body{padding:3.0625rem 1rem 1.25rem;box-sizing:border-box}
.product-card{position:relative;display:flex;align-items:flex-start;width:21.4375rem;max-width:100%;height:6.75rem;padding:.5rem;box-sizing:border-box;background-image:url('/img/market/beg/product-card-bg.png');background-repeat:no-repeat;background-position:center;background-size:100% 100%;border-radius:.5rem;overflow:hidden}
.goods-img-wrap{width:5.75rem;height:5.75rem;flex-shrink:0}
.goods-img{width:100%;height:100%;border:.0625rem solid #ebebeb;border-radius:.25rem;box-sizing:border-box}
.product-info{flex:1;min-width:0;margin-left:.5rem;padding-top:.25rem}
.name{overflow:hidden;padding-right:2.75rem;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;line-height:1.25rem;color:#111;white-space:nowrap;text-overflow:ellipsis}
.product-line{height:.0625rem;margin-top:.5rem;background:rgba(0,0,0,.05)}
.limit-label{margin-top:.625rem;font-family:regular,sans-serif;font-size:.75rem;color:rgba(0,0,0,.5)}
.limit-price{display:flex;align-items:baseline;margin-top:.125rem;font-family:ttf-HYX,sans-serif;color:#0e0e0f;white-space:nowrap}
.limit-price__currency,.limit-price__decimal{font-size:.875rem}
.limit-price__currency{margin-right:.25rem}
.limit-price__integer{font-size:1.125rem}
.product-brand{position:absolute;top:.9375rem;right:.625rem;width:2rem;height:.875rem}
.form-card{min-height:13.875rem;margin-top:.875rem;padding:.625rem .75rem .75rem;overflow:hidden;box-sizing:border-box;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb}
.panel-title-row{display:flex;align-items:baseline;gap:.75rem}
.panel-title{flex-shrink:0;font-family:regular,sans-serif;font-size:.875rem;color:#1e2630}
.panel-desc{overflow:hidden;font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5);white-space:nowrap;text-overflow:ellipsis}
.plain-input{display:flex;align-items:center;margin-top:.375rem;padding-block:0;border-radius:.5rem;background:rgba(30,38,48,.05)}
.plain-input input{flex:1;width:100%;height:3.125rem;margin-left:.1875rem;padding:0;border:0;background:transparent;outline:none;font-family:ttf-HYX,sans-serif;font-size:1.25rem;color:#1e2630}
.plain-input input::placeholder{color:rgba(39,41,45,.2);font-size:1.25rem}
.prefix-yuan{padding-left:.625rem;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;color:#081131}
.helper-row{display:flex;align-items:center;justify-content:space-between;margin-top:.4375rem;font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5)}
.helper-left{flex:1;min-width:0;line-height:1rem;overflow-wrap:anywhere}
.helper-left .suggest-price{margin:0 .4375rem;color:#184aef}
.helper-right{margin-left:.5rem;color:#1e2630;flex-shrink:0;cursor:pointer}
.limit-hint{margin-top:.375rem;font-family:regular,sans-serif;font-size:.6875rem;color:#b6b6b6}
.limit-hint.invalid{color:#ff3c3c}
.field-divider{height:.0625rem;margin-top:.8125rem;border-top:.0625rem dashed rgba(0,0,0,.1);box-sizing:border-box}
.quantity-title-row{margin-top:.6875rem}
.top-card{margin-top:.875rem;padding:.75rem;box-sizing:border-box;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb}
.top-card__heading{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.top-card__title,.top-card__label{font-family:regular,sans-serif;font-size:.875rem;color:#1e2630}
.top-card__count,.top-card__message{font-family:regular,sans-serif;font-size:.75rem;color:rgba(0,0,0,.5)}
.top-card__message{margin-top:.5rem}
.top-card__option{display:flex;align-items:center;justify-content:space-between;margin-top:.5rem;padding:.75rem .625rem;border-radius:.5rem;background:#f4f6f6;cursor:pointer}
.pay-card{height:3.25rem;margin-top:.875rem;overflow:hidden;box-sizing:border-box;padding:0 .875rem;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;display:flex;align-items:center;gap:1rem}
.pay-card__title{font-family:ttf-HYX,sans-serif;font-size:1rem;color:#000}
.wallet-row{display:flex;align-items:center;gap:.5rem}
.wallet-row img{width:2.25rem;height:2.25rem}
.wallet-name{font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.wallet-desc{font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5)}
.service-section{display:flex;align-items:center;justify-content:space-between;height:3.125rem;margin-top:.6875rem;padding:0 1rem 0 .875rem;box-sizing:border-box;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb}
.service-title{font-family:regular,sans-serif;font-size:.8125rem;color:#1e2630}
.agreement{display:flex;align-items:center;gap:.25rem;font-size:.6875rem;color:rgba(30,38,48,.5)}
.agreement input{width:.875rem;height:.875rem;accent-color:#184aef}
.agreement-link{font-size:.6875rem;color:#184aef;cursor:pointer}
.footer-bar{position:fixed;bottom:0;left:0;width:100vw;padding:.5625rem 1rem max(1.3125rem,env(safe-area-inset-bottom));box-sizing:border-box;background:#fff;border-top:.0625rem solid #e6ecf3}
.submit-btn{width:100%;height:3.25rem;margin:0;padding:0;border:0;border-radius:.75rem;background:url('/img/buttons/primary-action-bg.png') 0 0/100% 100% no-repeat;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:1rem;color:#fff;cursor:pointer}
.submit-btn:disabled{opacity:.5}
.empty{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f}
</style>
