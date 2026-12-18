<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 资产 · 寄售藏品
 * 源码 pages/assets/sell/index（组件 Po，scope data-v-505b93be）
 * query：{id}  多个逗号分隔 → 批量寄售
 * 真实接口：
 *   POST /user_collection/user_collection/detail/ids/{id}  详情
 *   POST /user_collection/user_collection/show_resale_money {price:100,user_collection_id} 费率配置
 *   POST /user_collection/user_collection/resale | batch_resale  {user_collection_id,price,pay_password,income_type}
 * 第三方支付按要求不接，收入账号仅展示汇付天下；操作密码为真实接口校验
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')
const token = ref('')
const useMock = computed(() => route.query.real !== '1')

const ids = String(route.query.id || '')
const idArr = ids.split(',').map(x => x.trim()).filter(Boolean)
const count = idArr.length || 1
const firstId = Number(idArr[0] || 0)

const state = reactive({
  loading: true, info: null, sellingPrice: '', income_type: 'huifu',
  rate: 0, share_proportion_rate: 0, low_price: 0, low_price_text: '', last_deal_price: 0, price_price_ratio: 0,
  agreeProtocol: false, showConfirm: false, showLowPriceConfirm: false, showFinalConfirm: false,
  showPasswordError: false, showPassword: false, payPassword: ''
})

const totalPrice = computed(() => state.sellingPrice ? (Number(state.sellingPrice) * count).toFixed(2) : '0.00')
const unitPrice = computed(() => (Number(state.sellingPrice) || 0).toFixed(2))
const calc = computed(() => {
  const total = (Number(state.sellingPrice) || 0) * count
  const service = (total * state.rate).toFixed(2)
  const share = (total * state.share_proportion_rate).toFixed(2)
  const income = (total - Number(service) - Number(share)).toFixed(2)
  return { total, rate: (100 * state.rate).toFixed(2), service, shareRate: (100 * state.share_proportion_rate).toFixed(2), share, income }
})
const priceTip = computed(() => `不得低于地板价的${state.price_price_ratio}%，当前地板价为${state.low_price}元`)
const placeholder = computed(() => state.info?.product?.reprice_limit ? `1~${state.info.product.reprice_limit}` : '请输入寄售价格')
const canSubmit = computed(() => !state.income_type || Number(state.sellingPrice) <= 0 || !state.agreeProtocol)
const label = computed(() => count > 1 ? '数量' : '编号')
const codeParts = computed(() => {
  if (!state.info) return { prefix: '', main: '--', suffix: '' }
  if (count > 1) return { prefix: '', main: `${count}份`, suffix: '' }
  const m = String(state.info.collection_code ?? '--').match(/^(\d*)(.*)$/)
  const total = state.info.product?.total_num
  return { prefix: '#', main: m?.[1] || '--', suffix: (m && !m[2] && total) ? `/${total}` : (m?.[2] || '') }
})

const ensureToken = async () => {
  if (useMock.value) return
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const req = (path, body) => fetch(`${API}${path}`, { method: 'POST',
  headers: { 'Content-Type': 'application/json', token: token.value }, body: JSON.stringify(body || {}) }).then((x) => x.json())

const loadInfo = async () => {
  if (!firstId) { showToast({ message: '参数错误', icon: 'none' }); setTimeout(() => router.back(), 1500); return }
  try {
    const r = await req(`/user_collection/user_collection/detail/ids/${firstId}`)
    state.info = r.data || null
    await loadConfig()
  } catch (e) { showToast({ message: '获取详情失败', icon: 'none' }) }
  finally { state.loading = false }
}
const loadConfig = async () => {
  try {
    const r = await req('/user_collection/user_collection/show_resale_money', { price: 100, user_collection_id: firstId })
    const d = r.data || {}
    state.rate = Number(d.pay_platform_service_rate || 0)
    state.share_proportion_rate = Number(d.share_proportion_rate || 0)
    state.low_price = Number(d.low_price || 0)
    state.low_price_text = d.low_price_text || ''
    state.last_deal_price = Number(d.last_deal_price || 0)
    state.price_price_ratio = Number(d.price_price_ratio || 0)
  } catch (e) {}
}
const onPriceInput = (e) => { state.sellingPrice = String(Math.floor(Number(e.target.value) || 0)) }
const useLastPrice = () => { if (state.last_deal_price > 0) state.sellingPrice = String(Math.floor(state.last_deal_price)) }

const clickSubmit = () => {
  if (canSubmit.value) {
    showToast({ message: !state.sellingPrice ? '请输入寄售价格' : (!state.income_type ? '请选择收入账号' : '请同意协议'), icon: 'none' })
    return
  }
  const limit = Number(state.info?.product?.reprice_limit || 0)
  if (limit && Number(state.sellingPrice) > limit) { showToast({ message: `该藏品寄售价格不得高于${limit}元`, icon: 'none' }); return }
  state.showConfirm = true
}
const onConfirm = () => {
  state.showConfirm = false
  if (Number(state.sellingPrice) < 0.2 * state.low_price && state.low_price > 0) state.showLowPriceConfirm = true
  else state.showPassword = true
}
const onLowPriceContinue = () => { state.showLowPriceConfirm = false; state.showFinalConfirm = true }
const onFinal = () => { state.showFinalConfirm = false; state.showPassword = true }
const goActionPassword = () => router.push({ path: '/pages/setting/actionPassword/index' })

const submitSell = async () => {
  const pw = state.payPassword
  state.showPassword = false
  showToast({ message: '寄售中', icon: 'none' })
  try {
    const body = { user_collection_id: ids, price: state.sellingPrice, pay_password: pw, income_type: state.income_type }
    const path = ids.includes(',') ? '/user_collection/user_collection/batch_resale' : '/user_collection/user_collection/resale'
    const r = await req(path, body)
    if (r.data?.password_error === 1) { state.showPasswordError = true; return }
    showToast({ message: '寄售成功', icon: 'success' })
    setTimeout(() => router.back(), 1500)
  } catch (e) {}
}

onMounted(async () => { await ensureToken(); loadInfo() })
</script>

<template>
  <div class="sell-page">
    <div class="navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><span>寄售藏品</span><i></i></div>

    <div v-if="state.info && !state.loading" class="sell-content">
      <div class="product-card">
        <img class="product-card__image" :src="imgUrl(state.info.product?.listimg || state.info.product?.main_image)" alt="">
        <div class="product-card__content">
          <div class="product-card__name">{{ state.info.product?.name }}</div>
          <div class="product-card__divider"></div>
          <div class="product-card__label">{{ label }}</div>
          <div class="product-card__code"><text>{{ codeParts.prefix }}</text><text class="product-card__code-main">{{ codeParts.main }}</text><text>{{ codeParts.suffix }}</text></div>
        </div>
        <img class="product-card__brand" src="/img/assets/assets-list-brand-logo.png" alt="">
      </div>

      <div class="price-card">
        <div class="price-card__header"><text class="price-card__title">寄售单价</text><text class="price-card__tip">{{ priceTip }}</text></div>
        <div class="price-card__input-wrap"><text class="price-card__currency">￥</text><input v-model="state.sellingPrice" class="price-card__input" type="number" :placeholder="placeholder" @input="onPriceInput"></div>
        <div v-if="state.last_deal_price > 0" class="price-card__market-row">
          <div class="price-card__market-info"><text class="price-card__market-label">最新成交价</text><text class="price-card__market-price">￥{{ state.last_deal_price.toFixed(2) }}</text><text class="price-card__market-hint">高价挂单更快成交</text></div>
          <text class="price-card__use-price" @click="useLastPrice">使用价格</text>
        </div>
      </div>

      <div class="income-card">
        <div class="income-card__title">预计收入</div>
        <div class="income-card__row"><text class="income-card__label">总售价</text><text class="income-card__value">￥{{ totalPrice }}</text></div>
        <div class="income-card__row"><text class="income-card__label">综合服务费（{{ calc.rate }}%）</text><text class="income-card__value">￥{{ calc.service }}</text></div>
        <div class="income-card__row income-card__row--last"><text class="income-card__label">预计收入</text><text class="income-card__value income-card__value--income">￥{{ calc.income }}</text></div>
      </div>

      <div class="income-card income-method">
        <div class="income-card__row"><text class="income-card__label">收入账号</text><text class="income-card__value">汇付天下（默认）</text></div>
      </div>

      <div class="service-card">
        <text class="service-card__title">服务须知</text>
        <div class="agreement-bar">
          <img v-if="state.agreeProtocol" class="agreement-bar__checked" src="/img/auth/login-agreement-checked.png" alt="" @click="state.agreeProtocol = false">
          <span v-else class="agreement-bar__unchecked" @click="state.agreeProtocol = true"></span>
          <div class="agreement-bar__text" @click="state.agreeProtocol = !state.agreeProtocol">我已同意《用户协议》</div>
        </div>
      </div>
    </div>
    <div v-if="state.loading" class="loading">加载中...</div>

    <div class="sell-footer">
      <button class="sell-submit" :class="{ disabled: canSubmit }" @click="clickSubmit">确认寄售</button>
      <div class="sell-footer__safe"></div>
    </div>

    <!-- 确认寄售 -->
    <div v-if="state.showConfirm" class="modal-mask"><div class="modal">
      <div class="modal__title">确认寄售</div>
      <div class="sell-modal-content">
        <div class="sell-modal-content__eyebrow">本次寄售总价</div>
        <div class="sell-modal-content__price"><text>￥</text>{{ totalPrice }}</div>
        <div class="sell-modal-summary">
          <div class="sell-modal-summary__row"><text class="l">藏品</text><text class="v ellipsis">{{ state.info?.product?.name }}</text></div>
          <div class="sell-modal-summary__row"><text class="l">寄售数量</text><text class="v">{{ count }}份</text></div>
          <div class="sell-modal-summary__row"><text class="l">寄售单价</text><text class="v">￥{{ unitPrice }}</text></div>
          <div class="sell-modal-summary__row"><text class="l">预计收入</text><text class="v income">￥{{ calc.income }}</text></div>
        </div>
        <div class="sell-modal-content__hint">请确认价格与数量无误，提交后将进入操作密码验证</div>
      </div>
      <div class="modal__btns"><button @click="state.showConfirm = false">返回修改</button><button class="primary" @click="onConfirm">确认寄售</button></div>
    </div></div>

    <!-- 低价提醒 -->
    <div v-if="state.showLowPriceConfirm" class="modal-mask"><div class="modal">
      <div class="modal__title">低价提醒</div>
      <div class="sell-modal-content">
        <div class="sell-modal-content__eyebrow">当前寄售单价</div>
        <div class="sell-modal-content__price"><text>￥</text>{{ unitPrice }}</div>
        <div class="sell-modal-warning">
          <div class="sell-modal-warning__title">寄售价格明显偏低</div>
          <div class="sell-modal-warning__text">当前价格明显低于市场最低价，请确认是否继续寄售。</div>
          <div class="sell-modal-warning__market"><text>当前市场最低价</text><text class="v">￥{{ state.low_price.toFixed(2) }}</text></div>
        </div>
        <div class="sell-modal-content__hint">市场价格实时变动，最低价格仅供参考</div>
      </div>
      <div class="modal__btns"><button @click="state.showLowPriceConfirm = false">返回修改</button><button class="primary" @click="onLowPriceContinue">继续寄售</button></div>
    </div></div>

    <!-- 风险确认 -->
    <div v-if="state.showFinalConfirm" class="modal-mask"><div class="modal">
      <div class="modal__title">风险确认</div>
      <div class="sell-modal-content">
        <div class="sell-modal-warning">
          <div class="sell-modal-warning__title">请再次确认寄售风险</div>
          <div class="sell-modal-warning__text">低价寄售可能造成资产损失。确认后将继续操作，相关市场风险及损失由您个人承担。</div>
        </div>
        <div class="sell-modal-summary">
          <div class="sell-modal-summary__row"><text class="l">寄售单价</text><text class="v">￥{{ unitPrice }}</text></div>
          <div class="sell-modal-summary__row"><text class="l">市场最低价</text><text class="v">￥{{ state.low_price.toFixed(2) }}</text></div>
        </div>
      </div>
      <div class="modal__btns"><button @click="state.showFinalConfirm = false">取消寄售</button><button class="primary" @click="onFinal">确认承担风险</button></div>
    </div></div>

    <!-- 密码错误 -->
    <div v-if="state.showPasswordError" class="modal-mask"><div class="modal">
      <div class="modal__title">操作密码错误，请重试</div>
      <div class="modal__btns"><button @click="goActionPassword">忘记密码</button><button class="primary" @click="state.showPasswordError = false; state.showPassword = true">重试</button></div>
    </div></div>

    <!-- 操作密码 -->
    <div v-if="state.showPassword" class="modal-mask"><div class="modal">
      <div class="modal__title">请输入操作密码</div>
      <input v-model="state.payPassword" class="pass-input" type="password" maxlength="6" placeholder="请输入6位操作密码">
      <div class="modal__btns"><button @click="state.showPassword = false">取消</button><button class="primary" @click="submitSell">确认</button></div>
    </div></div>
  </div>
</template>

<style scoped>
.sell-page { min-height: 100vh; background: #fff; padding-bottom: 5rem; }
.navbar { display: flex; align-items: center; height: 2.75rem; padding: 0 .9375rem; }
.navbar span { flex: 1; text-align: center; font-family: semibold, sans-serif; font-size: 1rem; font-weight: 600; color: #1e2630; }
.navbar i { width: 1rem; }
.back-btn { width: 1rem; height: 1rem; }
.sell-content { box-sizing: border-box; padding: .3125rem 1rem 1.25rem; font-family: regular, sans-serif; }
.product-card { position: relative; display: flex; box-sizing: border-box; width: 100%; height: 6.75rem; padding: .5rem; background-image: url(/img/assets/sell-product-card-bg.png); background-repeat: no-repeat; background-size: 100% 100%; }
.product-card__image { width: 5.75rem; height: 5.75rem; flex-shrink: 0; border-radius: .25rem; }
.product-card__content { min-width: 0; flex: 1; padding-top: .25rem; margin-left: .5rem; }
.product-card__name { padding-right: 2.375rem; overflow: hidden; color: #111; font-family: semibold, sans-serif; font-size: .875rem; font-weight: 600; line-height: 1.25rem; text-overflow: ellipsis; white-space: nowrap; }
.product-card__divider { width: calc(100% - .125rem); height: .0625rem; margin-top: .5rem; background: rgba(0,0,0,.05); }
.product-card__label { margin-top: .625rem; color: rgba(0,0,0,.5); font-size: .75rem; }
.product-card__code { margin-top: .125rem; color: #0e0e0f; font-family: HYXingHeJianDui, sans-serif; font-size: .875rem; white-space: nowrap; }
.product-card__code-main { font-size: 1.125rem; }
.product-card__brand { position: absolute; top: .9375rem; right: .625rem; width: 2rem; height: .875rem; }
.price-card, .income-card { box-sizing: border-box; width: 100%; padding: .5625rem .6875rem; margin-top: .625rem; background: #fff; border: .0625rem solid #ebebeb; border-radius: .5rem; }
.price-card__header { display: flex; align-items: center; height: 1.25rem; }
.price-card__title { flex-shrink: 0; color: #1e2630; font-family: semibold, sans-serif; font-size: .875rem; font-weight: 600; }
.price-card__tip { overflow: hidden; margin-left: .75rem; color: rgba(30,38,48,.5); font-size: .6875rem; text-overflow: ellipsis; white-space: nowrap; }
.price-card__input-wrap { display: flex; align-items: center; box-sizing: border-box; width: 100%; height: 3.125rem; padding: 0 .625rem; margin-top: .375rem; background-image: url(/img/assets/sell-price-input-bg.png); background-repeat: no-repeat; background-size: 100% 100%; border-radius: .5rem; }
.price-card__currency { flex-shrink: 0; font-family: semibold, sans-serif; font-size: .875rem; }
.price-card__input { height: 3.125rem; min-width: 0; flex: 1; margin-left: .1875rem; font-family: HYXingHeJianDui, sans-serif; font-size: 1.25rem; border: none; outline: none; background: transparent; }
.price-card__market-row { display: flex; align-items: center; justify-content: space-between; height: 1rem; margin-top: .4375rem; }
.price-card__market-info { display: flex; align-items: center; min-width: 0; }
.price-card__market-label, .price-card__market-hint { color: rgba(30,38,48,.5); font-size: .6875rem; white-space: nowrap; }
.price-card__market-price, .price-card__use-price { color: #184aef; font-size: .6875rem; white-space: nowrap; }
.price-card__market-price { margin-left: .3125rem; }
.price-card__market-hint { margin-left: .4375rem; }
.price-card__use-price { flex-shrink: 0; margin-left: .5rem; }
.income-card { padding: 0; }
.income-card__title { height: 1.9375rem; padding: .6875rem .875rem 0; box-sizing: border-box; color: #1e2630; font-family: semibold, sans-serif; font-size: .875rem; font-weight: 600; }
.income-card__row { position: relative; display: flex; align-items: center; justify-content: space-between; height: 3rem; padding: 0 .875rem; box-sizing: border-box; }
.income-card__row:after { position: absolute; right: .875rem; bottom: 0; left: .875rem; height: .03125rem; background: rgba(8,17,49,.1); content: ""; }
.income-card__row--last { height: 2.6875rem; padding-top: .125rem; }
.income-card__row--last:after { display: none; }
.income-card__label { color: rgba(30,38,48,.55); font-size: .75rem; }
.income-card__value { color: #1e2630; font-family: semibold, sans-serif; font-size: .8125rem; }
.income-card__value--income { color: #184aef; font-family: HYXingHeJianDui, sans-serif; }
.income-method { margin-top: .625rem; }
.income-method .income-card__row:after { display: none; }
.service-card { margin-top: 1rem; }
.service-card__title { color: #1e2630; font-family: semibold, sans-serif; font-size: .875rem; font-weight: 600; }
.agreement-bar { display: flex; align-items: center; margin-top: .625rem; }
.agreement-bar__checked { width: .875rem; height: .875rem; }
.agreement-bar__unchecked { width: .875rem; height: .875rem; box-sizing: border-box; border: .0625rem solid #ccc; border-radius: 50%; }
.agreement-bar__text { margin-left: .375rem; color: rgba(30,38,48,.5); font-size: .6875rem; }
.loading { text-align: center; padding: 4rem 0; color: #a1a1a1; font-size: .8125rem; }
.sell-footer { position: fixed; left: 0; right: 0; bottom: 0; padding: .625rem 1rem 0; background: #fff; border-top: .0625rem solid #f1f1f1; }
.sell-submit { width: 100%; height: 2.75rem; color: #fff; font-family: semibold, sans-serif; font-size: .9375rem; background: url(/img/buttons/primary-action-bg.png) no-repeat center/100% 100%; border: none; border-radius: .5rem; }
.sell-submit.disabled { background: url(/img/buttons/disabled-action-bg.png) no-repeat center/100% 100%; color: #999; }
.sell-footer__safe { height: env(safe-area-inset-bottom, 0); }
.modal-mask { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.5); }
.modal { width: 18.75rem; background: #fff; border-radius: .75rem; overflow: hidden; }
.modal__title { padding: 1.25rem 1rem .25rem; font-family: semibold, sans-serif; font-size: .9375rem; font-weight: 600; text-align: center; }
.modal__btns { display: flex; border-top: .0625rem solid #eee; }
.modal__btns button { flex: 1; padding: .875rem 0; background: none; font-size: .875rem; color: #666; }
.modal__btns button.primary { color: #184aef; border-left: .0625rem solid #eee; }
.pass-input { display: block; width: calc(100% - 2rem); margin: 1rem; padding: .625rem; border: .0625rem solid #ddd; border-radius: .375rem; text-align: center; letter-spacing: .25rem; }
.sell-modal-content { font-family: regular, sans-serif; text-align: center; padding: .5rem 0 1rem; }
.sell-modal-content__eyebrow { color: rgba(30,38,48,.5); font-size: .75rem; }
.sell-modal-content__price { display: flex; align-items: baseline; justify-content: center; margin-top: .1875rem; color: #184aef; font-family: HYXingHeJianDui, sans-serif; font-size: 1.75rem; }
.sell-modal-content__price text { margin-right: .125rem; font-size: 1rem; }
.sell-modal-content__hint { margin-top: .6875rem; color: rgba(30,38,48,.45); font-size: .6875rem; }
.sell-modal-summary { box-sizing: border-box; margin: .8125rem .75rem 0; padding: 0 .75rem; background: #f5f8fb; border: .03125rem solid #e6ecf3; border-radius: .5rem; }
.sell-modal-summary__row { display: flex; align-items: center; justify-content: space-between; min-height: 2.25rem; border-bottom: .03125rem solid rgba(8,17,49,.08); }
.sell-modal-summary__row:last-child { border-bottom: 0; }
.sell-modal-summary .l { flex-shrink: 0; color: rgba(30,38,48,.55); font-size: .75rem; }
.sell-modal-summary .v { min-width: 0; margin-left: .75rem; color: #1e2630; font-family: semibold, sans-serif; font-size: .8125rem; text-align: right; }
.sell-modal-summary .ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sell-modal-summary .income { color: #184aef; font-family: HYXingHeJianDui, sans-serif; }
.sell-modal-warning { box-sizing: border-box; padding: .75rem; margin: .6875rem .75rem 0; text-align: left; background: rgba(24,74,239,.06); border: .03125rem solid rgba(24,74,239,.16); border-radius: .5rem; }
.sell-modal-warning__title { color: #184aef; font-family: semibold, sans-serif; font-size: .875rem; font-weight: 600; }
.sell-modal-warning__text { margin-top: .375rem; color: rgba(30,38,48,.75); font-size: .75rem; }
.sell-modal-warning__market { display: flex; align-items: center; justify-content: space-between; padding-top: .625rem; margin-top: .625rem; color: rgba(30,38,48,.55); font-size: .75rem; border-top: .03125rem solid rgba(24,74,239,.12); }
.sell-modal-warning__market .v { color: #184aef; font-family: HYXingHeJianDui, sans-serif; }
</style>
