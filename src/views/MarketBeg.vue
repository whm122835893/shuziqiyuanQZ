<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 求购页
 * 源码 pages/market/beg/index（组件 ti，scope data-v-38d7efa0）
 * 入口：市场挂单列表 → 求购 tab → 发起求购 {id, model}
 * 真实接口：
 *  - 商品详情 POST /market/market/marketGoodsDetail {id,type}
 *  - 求购限价 POST /market/trade/collectionDetail {collection_id}
 *  - 创建求购 POST /market/trade/createBegBuyOrder {collection_id,pay_way,number,price}
 *  - 协议 usageterms（用户协议）
 * preview=1 → 样例数据仅供 UI 核验
 */
import { ref, reactive, computed, onMounted, toRefs } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { getMarketDetail, getMarketTradeLimit } from '../mock/market'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
// 本地 /img/ 与 http(s) 直出，不拼原站 CDN
const imgUrl = (p, s) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')
const preview = computed(() => route.query.preview === '1')

const state = reactive({
  loading: true, info: null, agree: false,
  priceLimit: { max_limit: null, min_limit: null, min_price_rate: 0, current_min_price: 0, fee_rate: 0 },
  form: { collection_id: 0, pay_way: 'huifu', number: 1, price: '' }
})
const { loading, info, agree, form } = toRefs(state)
const limitPrice = computed(() => state.info?.reprice_limit ? `¥ ${state.info.reprice_limit}` : '--')
const canSubmit = computed(() => !(state.form.price && state.form.number && state.form.pay_way && state.agree))

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const req = async (path, data) => {
  try {
    return await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value }, body: JSON.stringify(data) }).then((x) => x.json())
  } catch (e) { return {} }
}
const load = async () => {
  // 无 id 用默认挂单 6001，保证直接访问也有 mock 数据
  const id = Number(route.query.id || 6001), model = Number(route.query.model || 2)
  state.loading = true
  try {
    if (preview.value) {
      state.info = { id, name: '数字起源典藏盲盒 · 第一弹', main_image: '/uploads/sample/market-cover.png', reprice_limit: 200 }
      state.form.collection_id = id
      state.priceLimit = { max_limit: 200, min_limit: 10 }
    } else if (useMock.value) {
      // 默认 mock：市场商品详情 + 求购限价
      state.info = { ...getMarketDetail(id, model), reprice_limit: getMarketTradeLimit(id).reprice_limit }
      state.form.collection_id = id
      state.priceLimit = getMarketTradeLimit(id)
    } else {
      const r = await req('/market/market/marketGoodsDetail', { id, type: model })
      if (r.code === 1 && r.data) {
        state.info = r.data
        state.form.collection_id = r.data.id
        if (state.form.collection_id) {
          const p = await req('/market/trade/collectionDetail', { collection_id: state.form.collection_id })
          if (p.code === 1 && p.data) state.priceLimit = p.data
        }
      } else showToast({ message: r.msg || '加载失败', icon: 'none' })
    }
  } finally { state.loading = false }
}
const submit = async () => {
  if (canSubmit.value) return
  if (preview.value || useMock.value) return showToast({ message: '求购已提交（mock 演示，第三方支付 H5 暂未接入）', icon: 'none' })
  showLoadingToast({ message: '提交中', forbidClick: true, duration: 0 })
  try {
    const r = await req('/market/trade/createBegBuyOrder', {
      collection_id: state.form.collection_id, pay_way: state.form.pay_way,
      number: Number(state.form.number), price: state.form.price
    })
    closeToast()
    showToast({ message: r.msg || (r.code === 1 ? '求购已提交' : '提交失败'), icon: 'none' })
  } catch (e) { closeToast(); showToast('提交失败') }
}
const goAgreement = () => router.push({ path: '/pages/richText/index', query: { key: 'usageterms' } })

onMounted(async () => { if (!useMock.value) await ensureToken(); load() })
</script>

<template>
  <div class="beg-page">
    <div class="nav-bar">
      <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()">
      <div class="nav-title">求购</div>
      <div class="nav-side"></div>
    </div>

    <div v-if="!loading && info" class="page-body">
      <!-- 商品卡 -->
      <div class="product-card">
        <img class="goods-img" :src="imgUrl(info.main_image, 500)" alt="">
        <div class="product-info">
          <div class="product-heading"><div class="product-name">{{ info.name }}</div><img class="product-brand" src="/img/market/beg/product-brand.png" alt=""></div>
          <div class="product-divider"></div>
          <div class="limit-label">求购限价（最高）</div>
          <div class="limit-price">{{ limitPrice }}</div>
        </div>
      </div>

      <!-- 表单 -->
      <div class="form-card">
        <div class="field">
          <div class="field-title"><text class="title">求购价格</text></div>
          <div class="field-input field-input--price"><span class="currency-prefix">￥</span><input v-model="form.price" type="number" min="1" max="99999" placeholder="1~99999"></div>
        </div>
        <div class="field">
          <div class="field-title"><text class="title">购买数量</text><text class="desc">钱包C最大支持9笔求购</text></div>
          <div class="field-input"><input v-model="form.number" type="number" min="1" max="99999" placeholder="1~99999"></div>
        </div>
      </div>

      <!-- 支付方式 -->
      <div class="pay-card"><div class="pay-card__title">支付方式</div><div class="wallet-row"><img src="/img/huifu.png" alt=""><div><div class="wallet-name">汇付天下</div><div class="wallet-desc">合作钱包</div></div></div></div>

      <!-- 服务须知 -->
      <div class="service-card">
        <div class="service-title">服务须知</div>
        <label class="agreement"><input type="checkbox" v-model="agree"><span>我已同意</span></label><span class="agreement-link" @click="goAgreement">《用户协议》</span>
      </div>
    </div>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无数据</div></div>

    <!-- 底部 -->
    <div class="footer-bar"><button class="submit-btn" :disabled="canSubmit" @click="submit">确认求购</button></div>
  </div>
</template>

<style scoped>
.beg-page{min-height:100vh;background:#fff;padding-bottom:calc(6rem + env(safe-area-inset-bottom))}
.nav-bar{position:fixed;top:0;left:0;z-index:900;display:flex;align-items:center;width:100vw;height:2.75rem;padding-inline:.75rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem}
.nav-title{flex:1;text-align:center;font-family:'PingFang SC',sans-serif;font-size:1rem;font-weight:600;color:#1e2630}
.nav-side{width:1rem}
.page-body{box-sizing:border-box;padding:3.0625rem 1rem 1rem}
.product-card{display:flex;align-items:flex-start;gap:.5rem;height:6.75rem;box-sizing:border-box;padding:.5rem;background-image:url('/img/market/beg/product-card-bg.png');background-size:100% 100%;background-repeat:no-repeat}
.goods-img{width:5.75rem;height:5.75rem;flex-shrink:0;border-radius:.25rem}
.product-info{flex:1;min-width:0}
.product-heading{display:flex;align-items:center;height:1.25rem;margin-top:.25rem}
.product-name{min-width:0;overflow:hidden;flex:1;white-space:nowrap;text-overflow:ellipsis;font-family:ttf-HYX,sans-serif;font-weight:600;font-size:.875rem;line-height:1.25rem;color:#111}
.product-brand{width:2rem;height:.875rem;margin-left:.5rem;flex-shrink:0}
.product-divider{height:.0625rem;margin-top:.5rem;background:rgba(0,0,0,.05)}
.limit-label{margin-top:.625rem;font-family:regular,sans-serif;font-size:.75rem;color:rgba(0,0,0,.5)}
.limit-price{margin-top:.125rem;font-family:ttf-HYX,sans-serif;font-size:.875rem;color:#0e0e0f}
.form-card{height:12rem;margin-top:.875rem;padding:.5625rem .6875rem .6875rem;box-sizing:border-box;background:#fff;border:.0625rem solid #ebebeb;border-radius:.5rem}
.field+.field{margin-top:1.125rem}
.field-title{display:flex;align-items:center;gap:.375rem;height:1.25rem;margin-bottom:.375rem}
.field-title .title{font-family:regular,sans-serif;font-size:.875rem;color:#1e2630}
.field-title .desc{font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5)}
.field-input{display:flex;align-items:center;padding-block:0;border-radius:.5rem;background:rgba(30,38,48,.05)}
.field-input input{flex:1;width:100%;height:3.125rem;margin-left:.1875rem;padding:0;border:0;background:transparent;outline:none;font-family:ttf-HYX,sans-serif;font-size:1.25rem;color:rgba(39,41,45,1)}
.field-input input::placeholder{color:rgba(39,41,45,.2);font-size:1.25rem}
.currency-prefix{padding-left:.625rem;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.pay-card{height:3.25rem;margin-top:.875rem;padding:0 .75rem;overflow:hidden;box-sizing:border-box;background:#fff;border:.0625rem solid #ebebeb;border-radius:.5rem;display:flex;align-items:center;gap:1rem}
.pay-card__title{font-family:ttf-HYX,sans-serif;font-size:1rem;color:#000}
.wallet-row{display:flex;align-items:center;gap:.5rem}
.wallet-row img{width:2.25rem;height:2.25rem}
.wallet-name{font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.wallet-desc{font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5)}
.service-card{display:flex;align-items:center;justify-content:space-between;height:3.125rem;margin-top:.6875rem;padding:0 .8125rem;box-sizing:border-box;background:#fff;border:.0625rem solid #ebebeb;border-radius:.5rem}
.service-title{flex-shrink:0;font-family:regular,sans-serif;font-size:.8125rem;color:#1e2630}
.agreement{display:flex;align-items:center;gap:.25rem;font-size:.6875rem;color:rgba(30,38,48,.5)}
.agreement input{width:.875rem;height:.875rem;accent-color:#184aef}
.agreement-link{font-size:.6875rem;color:#184aef;cursor:pointer}
.footer-bar{position:fixed;bottom:0;left:0;width:100vw;height:5.125rem;box-sizing:border-box;padding:.5625rem 1rem 1.3125rem;background:#fff;border-top:.0625rem solid #e6ecf3;padding-bottom:calc(1.3125rem + env(safe-area-inset-bottom))}
.submit-btn{width:100%;height:3.25rem;margin:0;padding:0;border:0;border-radius:.75rem;background:url('/img/buttons/primary-action-bg.png') 0 0/100% 100% no-repeat;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;color:#fff;cursor:pointer}
.submit-btn:disabled{opacity:.5}
.empty{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f}
</style>
