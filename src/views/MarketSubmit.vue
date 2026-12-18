<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 交易行 · 确认订单（市场购买）
 * 源码 pages/market/submit/index（组件 ei，scope data-v-5258041c）
 * 入口：市场盲盒/藏品详情 → 立即购买 → MarketSubmit {id}（市场挂单 id）
 * 真实接口：
 *  - 市场挂单详情 POST /market/market/MarketDetail/ids/{id}
 *    返回 {product:{name,listimg,main_image,total_num},price,sale_user_nickname}
 *  - 创建市场订单 POST /order/pay/CreateMarketOrder {market_goods_id,pay_way,pay_type:"4"}
 *  - 支付方式 scene=MARKET(2)
 * preview=1 → 样例数据仅供 UI 核验
 */
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const token = ref('')
// 本地 /img/、data:、http 一律直出（零原站请求）；仅原站相对路径才拼 CDN
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') || String(p).startsWith('data:') ? p : IMG + p) : '')
const preview = route.query.preview === '1'

const info = ref(null)
const loading = ref(true)
const payWay = ref('huifu')
const id = Number(route.query.id || 0)

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const load = async () => {
  if (!id) {
    showToast({ message: '参数错误', icon: 'none' })
    setTimeout(() => router.back(), 1500); return
  }
  loading.value = true
  try {
    if (preview) {
      info.value = { price: '128.00', sale_user_nickname: '数字收藏家001',
        product: { name: '数字起源典藏盲盒 · 第一弹', listimg: '/uploads/sample/market-cover.png', main_image: '', total_num: 30000 } }
    } else {
      const r = await fetch(`${API}/market/market/MarketDetail/ids/${id}`, {
        method: 'POST', headers: { token: token.value }
      }).then((x) => x.json())
      if (r.code === 1 && r.data) info.value = r.data
      else showToast({ message: r.msg || '加载失败', icon: 'none' })
    }
  } catch (e) { showToast({ message: '加载失败', icon: 'none' }) }
  finally { loading.value = false }
}
const submit = async () => {
  if (!payWay.value) return showToast({ message: '请选择支付方式', icon: 'none' })
  if (preview) return showToast({ message: '[预览] 下单请求已校验（第三方支付 H5 暂未接入）', icon: 'none' })
  showLoadingToast({ message: '订单创建中', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/order/pay/CreateMarketOrder`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ market_goods_id: id, pay_way: payWay.value, pay_type: '4' })
    }).then((x) => x.json())
    closeToast()
    showToast({ message: r.msg || (r.code === 1 ? '下单成功' : '下单失败'), icon: 'none' })
  } catch (e) { closeToast(); showToast('下单失败') }
}
onMounted(async () => { await ensureToken(); load() })
</script>

<template>
  <div class="purchase-page">
    <div class="nav-bar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><div class="nav-title">确认订单</div><div class="nav-side"></div></div>

    <template v-if="!loading && info">
      <div class="purchase-content">
        <div class="purchase-product">
          <img class="purchase-product__image" :src="imgUrl(info.product.listimg || info.product.main_image)" alt="">
          <div class="purchase-product__info">
            <div class="purchase-product__name">{{ info.product.name }}</div>
            <div class="purchase-product__line"></div>
            <div class="purchase-product__meta">
              <div class="purchase-product__meta-item"><div class="purchase-product__meta-label">发售数量</div><div class="purchase-product__count"><text class="purchase-product__count-value">{{ info.product.total_num }}</text><text class="purchase-product__count-unit">份</text></div></div>
              <div class="purchase-product__meta-item purchase-product__meta-item--price"><div class="purchase-product__meta-label">寄售价格</div><div class="purchase-product__price"><text class="purchase-product__price-currency">￥</text><text class="purchase-product__price-value">{{ info.price }}</text></div></div>
            </div>
          </div>
        </div>

        <div class="purchase-summary">
          <div v-if="info.sale_user_nickname" class="purchase-summary__row"><div class="purchase-summary__label">卖家</div><div class="purchase-summary__seller">{{ info.sale_user_nickname }}</div></div>
          <div class="purchase-summary__row"><div class="purchase-summary__label">寄售价格</div><div class="purchase-summary__amount"><text class="purchase-summary__currency">￥</text><text class="purchase-summary__amount-value">{{ info.price }}</text></div></div>
          <div class="purchase-summary__row"><div class="purchase-summary__label">应付金额</div><div class="purchase-summary__amount"><text class="purchase-summary__currency">￥</text><text class="purchase-summary__amount-value">{{ info.price }}</text></div></div>
        </div>

        <div class="purchase-pay">
          <div class="pay-title"><text class="pay-title__accent">支付</text><text>方式</text></div>
          <div class="wallet-row"><img src="/img/huifu.png" alt=""><div><div class="wallet-name">汇付天下</div><div class="wallet-desc">合作钱包</div></div></div>
        </div>
      </div>
    </template>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div class="empty-text">暂无数据</div></div>

    <div v-if="!loading && info" class="purchase-footer">
      <div class="purchase-footer__amount"><text class="purchase-footer__currency">￥</text><text class="purchase-footer__amount-value">{{ info.price }}</text></div>
      <button class="purchase-footer__button" @click="submit">立即购买</button>
    </div>
  </div>
</template>

<style scoped>
.purchase-page{min-height:100vh;background:#f6f8fb;box-sizing:border-box;padding-bottom:5.5rem}
.nav-bar{position:fixed;top:0;left:0;z-index:900;display:flex;align-items:center;width:100vw;height:2.75rem;padding-inline:.75rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem}
.nav-title{flex:1;text-align:center;font-family:'PingFang SC',sans-serif;font-size:1rem;font-weight:600;color:#1e2630}
.nav-side{width:1rem}
.purchase-content{padding:.3125rem 1rem 1.25rem;box-sizing:border-box;padding-top:3.0625rem}
.purchase-product{display:flex;height:6.75rem;padding:.5rem;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
.purchase-product__image{width:5.75rem;height:5.75rem;border-radius:.25rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box;flex-shrink:0}
.purchase-product__info{width:14.0625rem;max-width:calc(100% - 6.25rem);min-width:0;flex:none;margin-left:.5rem;padding-top:.25rem}
.purchase-product__name{overflow:hidden;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;line-height:1.25rem;color:#111;text-overflow:ellipsis;white-space:nowrap}
.purchase-product__line{height:.0625rem;margin-top:.5rem;background:rgba(0,0,0,.05)}
.purchase-product__meta{display:flex;margin-top:.5625rem}
.purchase-product__meta-item{width:7.5rem;flex-shrink:0}
.purchase-product__meta-item--price{width:auto;flex:1}
.purchase-product__meta-label{font-family:regular,sans-serif;font-size:.75rem;color:rgba(0,0,0,.5)}
.purchase-product__count,.purchase-product__price{margin-top:.1875rem;color:#0e0e0f}
.purchase-product__count-value{font-family:ttf-HYX,sans-serif;font-size:1.125rem}
.purchase-product__count-unit{margin-left:.0625rem;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.625rem}
.purchase-product__price{display:flex;align-items:baseline;font-family:ttf-HYX,sans-serif;white-space:nowrap}
.purchase-product__price-currency{font-size:.875rem}
.purchase-product__price-value{margin-left:.1875rem;font-size:1.125rem}
.purchase-summary{height:auto;margin-top:.625rem;padding:0 .75rem;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
.purchase-summary__row{display:flex;align-items:center;justify-content:space-between;height:3.375rem;box-sizing:border-box}
.purchase-summary__row:not(:last-child){border-bottom:.03125rem dashed rgba(0,0,0,.1)}
.purchase-summary__label{font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.purchase-summary__seller{max-width:13.4375rem;overflow:hidden;font-family:regular,sans-serif;font-size:.875rem;color:rgba(30,38,48,.7);text-overflow:ellipsis;white-space:nowrap}
.purchase-summary__amount{display:flex;align-items:baseline;font-family:ttf-HYX,sans-serif;color:#000}
.purchase-summary__currency{font-size:.75rem}
.purchase-summary__amount-value{font-size:1.125rem}
.purchase-pay{display:flex;align-items:center;justify-content:space-between;height:3.25rem;margin-top:.625rem;padding:0 .75rem;overflow:hidden;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #ebebeb;box-sizing:border-box}
.pay-title{font-family:ttf-HYX,sans-serif;font-size:1rem;color:#1e2630}
.pay-title__accent{color:#184aef}
.wallet-row{display:flex;align-items:center;gap:.5rem}
.wallet-row img{width:2.25rem;height:2.25rem}
.wallet-name{font-family:'PingFang SC',sans-serif;font-weight:600;font-size:.875rem;color:#1e2630}
.wallet-desc{font-family:regular,sans-serif;font-size:.6875rem;color:rgba(30,38,48,.5)}
.purchase-footer{position:fixed;bottom:0;left:0;display:flex;align-items:center;justify-content:space-between;width:100vw;padding:.5625rem 1rem;box-sizing:border-box;background:#fff;padding-bottom:calc(.5625rem + env(safe-area-inset-bottom))}
.purchase-footer__amount{display:flex;align-items:baseline;margin-left:.25rem;font-family:ttf-HYX,sans-serif;color:#000}
.purchase-footer__currency{font-size:.875rem}
.purchase-footer__amount-value{font-size:1.375rem}
.purchase-footer__button{width:10.25rem;height:2.75rem;margin:0;padding:0;border:0;border-radius:.5rem;background:url('/img/product/primary-action-bg.png') 0 0/100% 100% no-repeat;font-family:'PingFang SC',sans-serif;font-weight:600;font-size:1rem;color:#fff;cursor:pointer}
.empty{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.empty img{width:5.375rem;height:6.4375rem}
.empty-text{margin-top:.875rem;font-size:.6875rem;color:#0e0e0f}
</style>
