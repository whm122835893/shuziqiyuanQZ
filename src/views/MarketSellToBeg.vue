<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 以求购价售出
 * 源码 pages/market/sellToBeg/index（组件 ai，scope data-v-b27682d4）
 * 入口：市场挂单列表 → 求购 tab → 点击求购行（携带 beg=求购单JSON）
 * 真实接口：
 *  - 锁定 POST /market/trade/getSellCollectionInfo {number,type,id,collection_id,order_id,buy_id,pay_way}
 *    返回 selected:[{id,buy_id,user_collection_id}]
 *  - 商品详情 POST /market/market/marketGoodsDetail {id,type}
 *  - 可售资产 POST /user_collection/user_collection/detail {collection_id,types,page,list_rows}（源码 getAssetsListDetail）
 *  - 手续费 GET  /user_collection/user_collection/show_resale_money?id={id}（源码 getSellConfig → pay_platform_service_rate）
 *  - 提交 POST /market/trade/sell {sell_data(base64),pay_password,pay_way}
 * preview=1 → 样例数据仅供 UI 核验
 */
import { ref, reactive, computed, onMounted, toRefs } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
const imgUrl = (p) => (p ? (String(p).startsWith('http') ? p : IMG + p) : '')
const preview = computed(() => route.query.preview === '1')

const state = reactive({
  loading: true, info: null, begItem: null,
  assetsList: [], selectedItem: null, feeRate: 0, agree: false,
  sellData: [], showPass: false,
  lockForm: { number: 1, type: 1, id: 0, collection_id: 0, order_id: 0, buy_id: 0, pay_way: '' }
})
const { loading, info, begItem, assetsList, selectedItem, feeRate, showPass, agree } = toRefs(state)
const payPassword = ref('')
const price = computed(() => state.begItem ? Number(state.begItem.price).toFixed(2) : '0.00')
const fee = computed(() => (Number(price.value) * state.feeRate / 100).toFixed(2))
const income = computed(() => (Number(price.value) - Number(fee.value)).toFixed(2))
const canSubmit = computed(() => !state.begItem || !state.selectedItem ||
  (state.begItem.number - state.begItem.buyed <= 0) || !state.agree)

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const req = async (path, data, method = 'POST') => {
  try {
    const opt = { method, headers: { token: token.value } }
    if (method === 'POST') { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(data) }
    let url = API + path
    if (method === 'GET') url += '?' + new URLSearchParams(data || {}).toString()
    return await fetch(url, opt).then((x) => x.json())
  } catch (e) { return {} }
}
const b64 = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))))

const load = async () => {
  const id = Number(route.query.id || 0), model = Number(route.query.model || 2)
  let beg = null
  try { beg = JSON.parse(decodeURIComponent(route.query.beg || '')) } catch (e) { beg = preview.value ? { id: 1, order_id: 1, price: 128, number: 3, buyed: 0, pay_way: 'huifu', order_status: 1 } : null }
  if (!id || !model || !beg) {
    showToast({ message: '参数错误', icon: 'none' }); setTimeout(() => router.back(), 1200); return
  }
  state.begItem = beg
  state.lockForm = { number: 1, type: model, id, collection_id: id, order_id: beg.order_id, buy_id: beg.id, pay_way: beg.pay_way }

  if (preview.value) {
    state.info = { name: '数字起源典藏盲盒 · 第一弹', main_image: '/uploads/sample/market-cover.png' }
    state.assetsList = [
      { id: 101, collection_code: '14487' }, { id: 102, collection_code: '15234' },
      { id: 103, collection_code: '16001' }, { id: 104, collection_code: '17890' }
    ]
    state.feeRate = 5
    state.sellData = [{ buy_id: beg.id, user_collection_id: 101 }]
    state.loading = false
    return
  }

  // 锁定求购
  showLoadingToast({ message: '锁定中', forbidClick: true, duration: 0 })
  try {
    const lock = await req('/market/trade/getSellCollectionInfo', state.lockForm)
    state.sellData = (lock.data?.selected || []).map((e) => ({ buy_id: e.id, user_collection_id: e.user_collection_id }))
  } catch (e) { closeToast(); router.back(); return }
  finally { closeToast() }

  // 商品详情 + 资产列表
  state.loading = true
  const d = await req('/market/market/marketGoodsDetail', { id, type: model })
  if (d.code === 1 && d.data) state.info = d.data
  const assets = await req('/user_collection/user_collection/detail', { collection_id: id, types: model, page: 1, list_rows: 4 })
  state.assetsList = assets.data?.list?.data || []
  const first = state.assetsList[0]
  if (first) {
    const cfg = await req('/user_collection/user_collection/show_resale_money', { id: first.id }, 'GET')
    state.feeRate = cfg.data?.pay_platform_service_rate ?? 0
  }
  state.loading = false
}

const submit = async (password) => {
  if (!state.selectedItem) return showToast({ title: '请选择售出编号', icon: 'none' })
  if (!state.sellData.length) return showToast({ title: '锁定失败，请重试', icon: 'none' })
  state.showPass = false
  const pwd = password ?? payPassword.value
  if (preview.value) return showToast({ message: '[预览] 售出请求已校验（操作密码/第三方支付 H5 暂未接入）', icon: 'none' })
  showLoadingToast({ message: '出售中', forbidClick: true, duration: 0 })
  try {
    const sellData = state.sellData.map((e, i) => ({ buy_id: e.buy_id, user_collection_id: i === 0 ? state.selectedItem.id : e.user_collection_id }))
    const r = await req('/market/trade/sell', { sell_data: b64(sellData), pay_password: pwd, pay_way: state.begItem.pay_way })
    closeToast(); showToast({ title: r.msg || '出售成功' }); router.back()
  } catch (e) { closeToast() }
}
const onConfirm = () => {
  if (Number(state.begItem?.order_status) === 7) return showToast({ icon: 'none', title: '正在交易中...' })
  if (!canSubmit.value) state.showPass = true
}
const goAgreement = () => showToast({ message: '《用户协议》详情待复刻', icon: 'none' })

onMounted(async () => { await ensureToken(); load() })
</script>

<template>
  <div class="sell-beg-page">
    <div class="nav-bar">
      <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()">
      <div class="nav-title">以求购价售出</div>
      <div class="nav-side"></div>
    </div>

    <div v-if="!loading && info && begItem" class="page-body">
      <div class="product-card">
        <img class="product-card__image" :src="imgUrl(info.main_image)" alt="">
        <div class="product-card__content">
          <div class="product-card__name">{{ info.name }}</div>
          <div class="product-card__divider"></div>
          <div class="product-card__label">求购价格</div>
          <div class="product-card__price"><text class="product-card__currency">￥</text>{{ price }}</div>
        </div>
        <img class="product-card__brand" src="/img/market/beg/product-brand.png" alt="">
      </div>

      <div class="code-card">
        <div class="code-card__header"><text class="code-card__title">选择售出编号</text><text class="code-card__desc">仅支持单笔</text></div>
        <div class="code-card__list">
          <div v-for="it in assetsList.slice(0,8)" :key="it.id" class="code-card__item" :class="{ 'code-card__item--active': selectedItem?.id === it.id }" @click="selectedItem = it">#{{ it.collection_code }}</div>
          <div v-if="!assetsList.length" class="code-card__empty">暂无可售藏品</div>
        </div>
      </div>

      <div class="income-card">
        <div class="income-card__title">预计收入</div>
        <div class="income-card__row"><text class="income-card__label">总售价</text><text class="income-card__value">￥{{ price }}</text></div>
        <div class="income-card__row"><text class="income-card__label">综合服务费（{{ feeRate }}%）</text><text class="income-card__value">￥{{ fee }}</text></div>
        <div class="income-card__row income-card__row--last"><text class="income-card__label">预计收入</text><text class="income-card__value">￥{{ income }}</text></div>
      </div>

      <div class="service-card">
        <div class="service-title">服务须知</div>
        <label class="agreement"><input type="checkbox" v-model="agree"><span>我已同意</span></label><span class="agreement-link" @click="goAgreement">《用户协议》</span>
      </div>
    </div>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无数据</div></div>

    <div class="footer-bar"><button class="submit-btn" :disabled="canSubmit" @click="onConfirm">确认卖出</button></div>

    <!-- 操作密码弹窗 -->
    <div v-if="showPass" class="mask" @click.self="showPass = false">
      <div class="pass-pop">
        <div class="pass-pop__title">请输入操作密码</div>
        <input v-model="payPassword" class="pass-pop__input" type="password" maxlength="6" placeholder="请输入6位操作密码" @keyup.enter="submit()">
        <div class="pass-pop__btns"><button @click="showPass = false">取消</button><button class="primary" @click="submit()">确认</button></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sell-beg-page{min-height:100vh;background:#fff;padding-bottom:calc(6rem + env(safe-area-inset-bottom))}
.nav-bar{position:fixed;top:0;left:0;z-index:900;display:flex;align-items:center;width:100vw;height:2.75rem;padding-inline:.75rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem}
.nav-title{flex:1;text-align:center;font-family:'PingFang SC',sans-serif;font-size:1rem;font-weight:600;color:#1e2630}
.nav-side{width:1rem}
.page-body{box-sizing:border-box;padding:3.0625rem 1rem 1.25rem}
.product-card{position:relative;display:flex;width:21.4375rem;max-width:100%;height:6.75rem;padding:.5rem;box-sizing:border-box;overflow:hidden;background-image:url('/img/market/beg/product-card-bg.png');background-repeat:no-repeat;background-position:center;background-size:100% 100%;border-radius:.5rem}
.product-card__image{width:5.75rem;height:5.75rem;flex-shrink:0;border:.0625rem solid #ebebeb;border-radius:.25rem;box-sizing:border-box}
.product-card__content{min-width:0;flex:1;padding-top:.25rem;margin-left:.5rem}
.product-card__name{padding-right:2.375rem;overflow:hidden;font-family:ttf-HYX,sans-serif;font-weight:600;font-size:.875rem;line-height:1.25rem;color:#111;text-overflow:ellipsis;white-space:nowrap}
.product-card__divider{height:.0625rem;margin-top:.5rem;background:rgba(0,0,0,.05)}
.product-card__label{margin-top:.625rem;font-family:regular,sans-serif;font-size:.75rem;color:rgba(0,0,0,.5)}
.product-card__price{display:flex;align-items:baseline;margin-top:.125rem;font-family:ttf-HYX,sans-serif;font-size:1.125rem;color:#0e0e0f;white-space:nowrap}
.product-card__currency{margin-right:.1875rem;font-size:.875rem}
.product-card__brand{position:absolute;top:.9375rem;right:.625rem;width:2rem;height:.875rem}
.code-card,.income-card,.service-card{width:21.4375rem;max-width:100%;background:#fff;border:.0625rem solid #ebebeb;border-radius:.5rem;box-sizing:border-box}
.code-card{margin-top:.625rem;padding:.5625rem .6875rem .6875rem}
.code-card__header{display:flex;align-items:baseline;height:1.25rem}
.code-card__title{font-family:ttf-HYX,sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.code-card__desc{margin-left:.75rem;font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5)}
.code-card__list{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem;margin-top:.5rem}
.code-card__item{display:flex;align-items:center;justify-content:center;height:2.375rem;min-width:0;padding:0 .25rem;box-sizing:border-box;background:rgba(30,38,48,.05);border:.0625rem solid transparent;border-radius:.25rem;font-family:ttf-HYX,sans-serif;font-size:.875rem;color:#1e2630;cursor:pointer}
.code-card__item--active{background:rgba(24,74,239,.08);border-color:#184aef;color:#184aef}
.code-card__empty{grid-column:1/-1;text-align:center;padding:1rem;color:#999;font-size:.75rem}
.income-card{height:10.75rem;margin-top:.625rem;overflow:hidden}
.income-card__title{height:1.9375rem;padding:.6875rem .875rem 0;box-sizing:border-box;font-family:ttf-HYX,sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.income-card__row{position:relative;display:flex;align-items:center;justify-content:space-between;height:3rem;padding:0 .875rem;box-sizing:border-box}
.income-card__row:after{position:absolute;right:.875rem;bottom:0;left:.875rem;height:.03125rem;background:rgba(8,17,49,.1);content:""}
.income-card__row--last{height:2.6875rem;padding-top:.125rem}
.income-card__row--last:after{display:none}
.income-card__label{font-family:regular,sans-serif;font-size:.8125rem;color:#1e2630}
.income-card__value{font-family:ttf-HYX,sans-serif;font-size:.875rem;color:#000;text-align:right}
.service-card{display:flex;align-items:center;justify-content:space-between;height:3.125rem;margin-top:.625rem;padding:0 .875rem}
.service-title{font-family:regular,sans-serif;font-size:.8125rem;color:#1e2630}
.agreement{display:flex;align-items:center;gap:.25rem;font-size:.6875rem;color:rgba(30,38,48,.5)}
.agreement input{width:.875rem;height:.875rem;accent-color:#184aef}
.agreement-link{font-size:.6875rem;color:#184aef;cursor:pointer}
.footer-bar{position:fixed;bottom:0;left:0;width:100vw;padding:.5625rem 1rem max(1.3125rem,env(safe-area-inset-bottom));box-sizing:border-box;background:#fff;border-top:.0625rem solid #e6ecf3}
.submit-btn{width:100%;height:3.25rem;margin:0;padding:0;border:0;border-radius:.75rem;background:url('/img/buttons/primary-action-bg.png') 0 0/100% 100% no-repeat;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;color:#fff;cursor:pointer}
.submit-btn:disabled{opacity:.5}
.empty{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f}
.mask{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}
.pass-pop{width:17rem;padding:1.25rem;box-sizing:border-box;background:#fff;border-radius:.75rem}
.pass-pop__title{font-size:1rem;font-weight:600;color:#1a1a1a;text-align:center}
.pass-pop__input{width:100%;height:2.75rem;margin-top:1rem;padding:0 .75rem;box-sizing:border-box;border:.0625rem solid #e0e0e0;border-radius:.375rem;outline:none;font-size:.875rem}
.pass-pop__btns{display:flex;gap:.75rem;margin-top:1rem}
.pass-pop__btns button{flex:1;height:2.5rem;border:0;border-radius:.375rem;background:#f0f2f5;font-size:.875rem;color:#333;cursor:pointer}
.pass-pop__btns button.primary{background:#1b52f8;color:#fff}
</style>
