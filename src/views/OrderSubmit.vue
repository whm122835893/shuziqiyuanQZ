<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import {
  getProductById,
  createOrderResult,
  PURCHASE_ID,
  BATCH_ID
} from '../mock/purchase'
import { product as shenbuyProduct, createDrawOrderResult, SHENBUY_ID } from '../mock/shenbuy'
import { BOX_IDS, getBoxProductForOrder } from '../mock/box'

const router = useRouter()
const route = useRoute()

// 默认走 mock（src/mock/purchase.js），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')

// 本地 /img/ 直接返回，不再拼原站 CDN（零原站请求）
const imgUrl = (p) => (p ? (p.startsWith('http') || p.startsWith('/img/') || p.startsWith('data:') ? p : IMG + p) : '')

// 源码 Ko：reactive {info, loading, goodsType, id, batch_id, buyNum, payWay, isShenBuy}
const info = ref(null)
const loading = ref(true)
const buyNum = ref(1)
const payWay = ref('huifu')
const isShenBuy = ref(route.query.isShenBuy === 'true')
const id = Number(route.query.id || 0)
const batchId = Number(route.query.batchId || 0)
// 盲盒商品（BOX_IDS）走 box.js 数据源；藏品走 purchase.js
const isBox = computed(() => BOX_IDS.includes(id))

// 源码 bo().maxBuyCount：SELLING→purchasing_num||has_num；否则 0
const maxBuyCount = computed(() => {
  if (!info.value) return 1
  const status = sellStatus.value
  if (status !== 'SELLING') return 0
  if (info.value.purchasing_num) return Math.max(info.value.purchasing_num, 0)
  return info.value.has_num
})

// 源码 bo() d 状态机（精简复用）
const sellStatus = computed(() => {
  if (!info.value) return 'UN_SELL'
  const now = Date.now()
  const start = info.value.batch ? info.value.batch.start_time * 1000 : info.value.release_time * 1000
  const end = info.value.goods_type === 'BOX' ? now + 86400000 : (info.value.batch ? info.value.batch.end_time * 1000 : 0)
  if (info.value.has_num === 0) return 'SOLDOUT'
  if (now < start) return 'UN_SELL'
  if (now > end) return 'SOLDOUT'
  return 'SELLING'
})

// 源码 n：应付金额 = buyNum * price（申购用 draw_price），toFixed(2)
const payable = computed(() => {
  if (!info.value) return '0.00'
  const price = isShenBuy.value ? info.value.batch?.draw_price : info.value.price
  return (buyNum.value * Number(price)).toFixed(2)
})

// 详情接口与藏品详情页一致
const loadDetail = async () => {
  loading.value = true
  if (useMock.value) {
    if (isBox.value) {
      // 盲盒：从 box.js 取数，保留 goods_type='BOX'（状态机按 BOX 处理 end 时间）
      info.value = getBoxProductForOrder(id)
    } else {
      const p = id === SHENBUY_ID ? shenbuyProduct : getProductById(id)
      info.value = { ...p, goods_type: 'COLLECTION' }
    }
    loading.value = false
    return
  }
  try {
    const url = isShenBuy.value || batchId
      ? `${API}/box/collection/ProductDetail/ids/${id}?batch_id=${batchId}`
      : `${API}/box/blind_box/ProductDetail/ids/${id}`
    const r = await fetch(url, { headers: { token: token.value } }).then((x) => x.json())
    if (r.code === 1 && r.data) {
      info.value = r.data
      info.value.goods_type = 'COLLECTION'
    }
  } finally {
    loading.value = false
  }
}

// 源码 Xo order-submit variant：getWalletList 找 huifu → status===ABLE(3) 时默认选中
// c 值：status 为 WAIT_PAY_FEE(1)/WAIT_OPEN(2) → 显示「去开通」；DISABLE(0) 灰置
// ?wallet=unopen 为 [模拟] 未开通态（本账号真实 status=3 已开通，看不到该分支）
const wallet = ref(null)
const loadWallet = async () => {
  try {
    const r = await fetch(`${API}/index/getPaymentList?scene=1`, { headers: { token: token.value } }).then((x) => x.json())
    if (r.code === 1 && Array.isArray(r.data)) {
      wallet.value = r.data.find((w) => w.pay_way === 'huifu') ?? null
      if (wallet.value && wallet.value.status === 3) payWay.value = wallet.value.pay_way
    }
  } catch (e) { /* 拿不到时保持默认 huifu */ }
}
const showOpenWallet = computed(() => {
  if (!wallet.value) return false
  if (route.query.wallet === 'unopen') return true // [模拟]
  return [1, 2].includes(wallet.value.status)
})
// 源码 walletClickHandler：未实名→实名弹窗；WAIT_OPEN→openAccount 开户 webview。均未复刻
const onOpenWallet = () => showToast({ message: '钱包开通流程待复刻（实名+汇付开户）', icon: 'none' })

// 源码 i()（onLoad）：先登录拿 token（与站内其他页一致），再按参数加载详情
onMounted(async () => {
  if (!useMock.value) {
    try {
      const r = await fetch(`${API}/user/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
      }).then((x) => x.json())
      token.value = r.data?.userinfo?.token || ''
    } catch (e) { /* token 拿不到时接口会提示登录 */ }
  }
  loadWallet()
  loadDetail()
})

// 步进器（源码 vo）：min 1，max maxBuyCount
const setNum = (v) => {
  let n = Number(v) || 1
  if (n < 1) n = 1
  if (n > maxBuyCount.value) n = maxBuyCount.value
  buyNum.value = n
}

// 源码 c()：创建订单 → Sl.pay()。H5 不接支付；mock 下单成功后跳订单详情展示结果
const submit = async () => {
  if (!payWay.value) return showToast({ message: '请选择支付方式', icon: 'none' })
  const goodsLabel = isBox.value ? '盲盒' : '藏品'
  if (sellStatus.value === 'SOLDOUT') return showToast({ message: `该${goodsLabel}已售罄`, icon: 'none' })
  if (sellStatus.value === 'UN_SELL') return showToast({ message: `该${goodsLabel}尚未开售`, icon: 'none' })
  if (isShenBuy.value && Number(info.value?.batch?.can_buy_draw_num) <= 0)
    return showToast({ message: '申购数量超出限制', icon: 'none' })
  showLoadingToast({ message: '订单创建中', forbidClick: true, duration: 0 })
  try {
    const body = {
      pay_way: payWay.value,
      num: buyNum.value,
      goods_id: id,
      goods_type: isBox.value ? 1 : 2, // 源码 xe.COLLECTION=2（BOX=1）
      batch_id: batchId,
      price: ''
    }
    let r
    if (useMock.value) {
      await new Promise((res) => setTimeout(res, 500))
      r = isShenBuy.value ? createDrawOrderResult : createOrderResult
    } else {
      r = await fetch(`${API}/order/pay/CreateOrder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify(body)
      }).then((x) => x.json())
    }
    closeToast()
    if (Number(r.code) === 1) {
      if (isShenBuy.value) {
        // 申购成功 → 申购订单详情（展示中签/未中签申购码）
        router.push({ path: '/pages/order/shenBuyDetail/index', query: {
          id: String(r.data?.order_id || 40018), order_type: '3'
        } })
      } else {
        // 下单成功 → 订单详情（复用拦截层 orderDetail 已返回的创建订单数据）
        router.push({ path: '/pages/order/detail/index', query: {
          id: String(r.data?.id || 99001), order_type: '1'
        } })
      }
    } else {
      showToast(r.msg || '下单失败')
    }
  } catch (e) {
    closeToast()
    showToast('下单失败')
  }
}

const onBack = () => router.back()
</script>

<template>
  <div class="purchase-page">
    <!-- Al 页壳导航栏：白底 + 返回 + 居中标题「购买」（PingFang SC 600） -->
    <div class="purchase-navbar">
      <div class="purchase-navbar__side">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      </div>
      <div class="purchase-navbar__title">购买</div>
      <div class="purchase-navbar__side"></div>
    </div>

    <template v-if="!loading && info">
      <div class="purchase-content">
        <!-- 商品卡（源码 purchase-product） -->
        <div class="purchase-product">
          <img class="purchase-product__image" :src="imgUrl(info.listimg)" alt="">
          <div class="purchase-product__info">
            <div class="purchase-product__name">{{ info.name }}</div>
            <div class="purchase-product__line"></div>
            <div class="purchase-product__meta">
              <div class="purchase-product__meta-item">
                <div class="purchase-product__meta-label">发售数量</div>
                <div class="purchase-product__count">
                  <text class="purchase-product__count-value">{{ info.total_num }}</text>
                  <text class="purchase-product__count-unit">份</text>
                </div>
              </div>
              <div class="purchase-product__meta-item purchase-product__meta-item--price">
                <div class="purchase-product__meta-label">发售价格</div>
                <div class="purchase-product__price">
                  <text class="purchase-product__price-currency">¥</text>
                  <text class="purchase-product__price-value">{{ info.price }}</text>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 汇总卡（源码 purchase-summary） -->
        <div class="purchase-summary">
          <div class="purchase-summary__row purchase-summary__row--quantity">
            <div class="purchase-summary__quantity-text">
              <div class="purchase-summary__label">购买数量</div>
              <div v-if="info.purchasing_num" class="purchase-summary__limit">
                单个id限购{{ info.purchasing_num }}份
              </div>
            </div>
            <div class="w-number-box w-number-box--order-submit">
              <img class="order-submit-button" src="/img/order/order-submit-minus.png" alt="" @click="setNum(buyNum - 1)">
              <input class="input" type="number" :value="buyNum" readonly>
              <img class="order-submit-button" src="/img/order/order-submit-plus.png" alt="" @click="setNum(buyNum + 1)">
            </div>
          </div>
          <div class="purchase-summary__row">
            <div class="purchase-summary__label">发售价格</div>
            <div class="purchase-summary__amount">
              <text class="purchase-summary__currency">￥</text>
              <text class="purchase-summary__amount-value">{{ info.price }}</text>
            </div>
          </div>
          <div class="purchase-summary__row">
            <div class="purchase-summary__label">应付金额</div>
            <div class="purchase-summary__amount">
              <text class="purchase-summary__currency">￥</text>
              <text class="purchase-summary__amount-value">{{ payable }}</text>
            </div>
          </div>
        </div>

        <!-- 支付方式（源码 Xo order-submit variant，钱包 status ABLE 不显示去开通） -->
        <div class="purchase-pay">
          <div class="current-pay current-pay--order-submit">
            <div class="order-submit-title order-submit-title--accent">
              <text class="order-submit-title__accent">支付</text>
              <text>方式</text>
            </div>
            <div class="order-submit-payment">
              <div class="order-submit-wallet">
                <img class="order-submit-wallet__icon" src="/img/huifu.png" alt="">
                <div class="order-submit-wallet__text">
                  <div class="order-submit-wallet__name">汇付天下</div>
                  <div class="order-submit-wallet__desc">合作钱包</div>
                </div>
              </div>
              <!-- 源码 c 值：status WAIT_PAY_FEE/WAIT_OPEN 显示；?wallet=unopen 为 [模拟] -->
              <button v-if="showOpenWallet" class="order-submit-wallet__open" @click="onOpenWallet">去开通</button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 底部购买栏（源码 footer slot purchase-footer） -->
    <div v-if="!loading && info" class="purchase-footer">
      <div class="purchase-footer__amount">
        <text class="purchase-footer__currency">￥</text>
        <text class="purchase-footer__amount-value">{{ payable }}</text>
      </div>
      <button class="purchase-footer__button" @click="submit">立即购买</button>
    </div>
  </div>
</template>

<style scoped>
/* 页面壳（源码 purchase-page + Al 白底导航） */
.purchase-page{min-height:100vh;background:#f6f8fb;box-sizing:border-box;padding-bottom:5.5rem}
.purchase-navbar{position:fixed;z-index:999;top:0;left:0;display:flex;align-items:center;width:100vw;height:2.75rem;
  padding-inline:.75rem;box-sizing:border-box;background:#fff}
.purchase-navbar__side{flex:1;flex-shrink:0;display:flex;align-items:center;height:2.75rem}
.purchase-navbar__side:last-child{justify-content:flex-end}
.back-btn{width:1rem;height:1rem;cursor:pointer}
.purchase-navbar__title{display:flex;align-items:center;height:2.75rem;font-family:'PingFang SC',sans-serif;font-weight:600;
  font-synthesis:none;font-size:1rem;line-height:1.375rem;color:#1e2630}

/* 内容区（源码 purchase-content 原值） */
.purchase-content{padding:.3125rem 1rem 1.25rem;box-sizing:border-box;padding-top:3.0625rem}

/* 商品卡（源码 purchase-product 原值） */
.purchase-product{display:flex;height:6.75rem;padding:.5rem;background:#fff;border-radius:.5rem;
  box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
.purchase-product__image{width:5.75rem;height:5.75rem;border-radius:.25rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;
  box-sizing:border-box;flex-shrink:0}
.purchase-product__info{width:14.0625rem;min-width:0;flex:none;margin-left:.5rem;padding-top:.25rem}
.purchase-product__name{overflow:hidden;font-family:'PingFang SC',sans-serif;font-weight:600;font-synthesis:none;
  font-size:.875rem;line-height:1.25rem;color:#111;text-overflow:ellipsis;white-space:nowrap}
.purchase-product__line{height:.0625rem;margin-top:.5rem;background:rgba(0,0,0,.05)}
.purchase-product__meta{display:flex;margin-top:.5625rem}
.purchase-product__meta-item{width:7.5rem;flex-shrink:0}
.purchase-product__meta-item--price{width:auto;flex:1}
.purchase-product__meta-label{font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.125rem;
  color:rgba(0,0,0,.5)}
.purchase-product__count,.purchase-product__price{margin-top:.1875rem;color:#0e0e0f}
.purchase-product__count-value{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.125rem;line-height:1.5625rem}
.purchase-product__count-unit{margin-left:.0625rem;font-family:'PingFang SC',sans-serif;font-weight:600;font-synthesis:none;
  font-size:.625rem;line-height:1.125rem}
.purchase-product__price{display:flex;align-items:baseline;font-family:ttf-HYX,sans-serif;font-weight:400;white-space:nowrap}
.purchase-product__price-currency{font-size:.875rem;line-height:1.25rem}
.purchase-product__price-value{margin-left:.1875rem;font-size:1.125rem;line-height:1.5625rem}

/* 汇总卡（源码 purchase-summary 原值） */
.purchase-summary{height:10.125rem;margin-top:.625rem;padding:0 .75rem;background:#fff;border-radius:.5rem;
  box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
.purchase-summary__row{display:flex;align-items:center;justify-content:space-between;height:3.375rem;box-sizing:border-box}
.purchase-summary__row:not(:last-child){border-bottom:.03125rem dashed rgba(0,0,0,.1)}
.purchase-summary__quantity-text{display:flex;flex-direction:column;justify-content:center}
.purchase-summary__label{font-family:'PingFang SC',sans-serif;font-weight:600;font-synthesis:none;font-size:.875rem;
  line-height:1.25rem;color:#1e2630}
.purchase-summary__limit{font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;
  color:rgba(30,38,48,.5)}
.purchase-summary__amount{display:flex;align-items:baseline;font-family:ttf-HYX,sans-serif;font-weight:400;color:#000}
.purchase-summary__currency{font-size:.75rem;line-height:1.125rem}
.purchase-summary__amount-value{font-size:1.125rem;line-height:1.5625rem}

/* 步进器（源码 w-number-box--order-submit 原值） */
.w-number-box{display:flex;align-items:center}
.w-number-box--order-submit{width:6.625rem;height:2.0625rem;justify-content:space-between}
.order-submit-button{width:1.875rem;height:1.875rem;flex-shrink:0;cursor:pointer}
.w-number-box--order-submit>.input{width:2.875rem;height:2.0625rem;margin:0;border:0;background:transparent;text-align:center;
  font-family:'PingFang SC',sans-serif;font-weight:600;font-synthesis:none;font-size:1.5rem;line-height:2.0625rem;color:#000}

/* 支付方式（源码 Xo 组件原值） */
.purchase-pay{height:3.25rem;margin-top:.625rem;overflow:hidden;background:#fff;border-radius:.5rem;
  box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
.current-pay{display:flex;align-items:center;justify-content:space-between}
.current-pay--order-submit{height:100%;padding:0 .625rem 0 .75rem;box-sizing:border-box}
.order-submit-title{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1rem;line-height:1.375rem;color:#000}
.order-submit-title--accent{color:#1e2630}
.order-submit-title__accent{color:#184aef}
.order-submit-payment,.order-submit-wallet{display:flex;align-items:center}
.order-submit-wallet__icon{width:2.25rem;height:2.25rem;flex-shrink:0}
.order-submit-wallet__text{margin-left:.5rem}
.purchase-page .order-submit-wallet__name{font-family:'PingFang SC',sans-serif;font-weight:600;font-synthesis:none;
  font-size:.875rem;line-height:1.25rem;color:#1e2630}
.order-submit-wallet__desc{font-family:regular,sans-serif;font-weight:400;font-size:.6875rem;line-height:1rem;
  color:rgba(30,38,48,.5)}
/* 源码 order-submit-wallet__open.w-btn 原值 */
.order-submit-wallet__open{width:3.5rem;height:1.75rem;margin:0 0 0 .5rem;padding:0;border:0;border-radius:.375rem;
  background:url('/img/product/primary-action-bg.png') 0 0/100% 100% no-repeat;cursor:pointer;flex-shrink:0;
  font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;line-height:1.75rem;color:#fff}

/* 底部购买栏（源码 purchase-footer 原值） */
.purchase-footer{position:fixed;bottom:0;left:0;display:flex;align-items:center;justify-content:space-between;
  width:100vw;padding:.5625rem 1rem;box-sizing:border-box;background:#fff;
  padding-bottom:calc(.5625rem + env(safe-area-inset-bottom))}
.purchase-footer__amount{display:flex;align-items:baseline;margin-left:.25rem;font-family:ttf-HYX,sans-serif;
  font-weight:400;color:#000}
.purchase-footer__currency{font-size:.875rem;line-height:1.3125rem}
.purchase-footer__amount-value{font-size:1.375rem;line-height:1.9375rem}
.purchase-footer__button{width:10.25rem;height:2.75rem;margin:0;padding:0;border:0;border-radius:.5rem;
  background:url('/img/product/primary-action-bg.png') 0 0/100% 100% no-repeat;cursor:pointer;
  font-family:'PingFang SC',sans-serif;font-weight:600;font-synthesis:none;font-size:1rem;line-height:2.75rem;color:#fff}
</style>
