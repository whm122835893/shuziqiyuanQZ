<template>
  <!-- 藏品详情/购买页（源码 pages/product/detail/collection/index，name: CollectionDetail）
       入口：首发资产卡片 → toDetail → CollectionDetail {id, batch_id}
       真实接口：GET /box/collection/ProductDetail/ids/{id}?batch_id；POST /drawbuy/mycode -->
  <div class="collection-detail-page">
    <!-- 导航栏（源码 collection-detail-navbar：白底 + 返回 + space-between，logo 靠右） -->
    <div class="collection-detail-navbar">
      <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      <img class="collection-detail-navbar__logo" src="/img/product/collection-detail-header-logo.png" alt="logo">
    </div>

    <template v-if="product">
      <!-- 藏品展示（源码 _o 组件 collection-detail variant + ko details slot） -->
      <div class="collection-detail-show">
        <img class="collection-detail-show__image" :src="imgUrl(product.main_image)" alt="">
        <div class="collection-detail-show__name-row">
          <div class="collection-detail-show__name">{{ product.name }}</div>
          <img class="collection-detail-show__barcode" src="/img/product/collection-detail-barcode.png" alt="藏品条码">
        </div>
        <div class="collection-detail-show__series">{{ product.series?.name || '藏品系列' }}</div>

        <!-- details slot：发售数量 / 发售价格 -->
        <div class="collection-detail-stats">
          <div class="collection-detail-stats__item">
            <div class="collection-detail-stats__label">发售数量</div>
            <div class="collection-detail-stats__value">
              <text>{{ product.total_num }}</text>
              <text class="collection-detail-stats__unit">份</text>
            </div>
          </div>
          <div class="collection-detail-stats__divider"></div>
          <div class="collection-detail-stats__item collection-detail-stats__item--price">
            <div class="collection-detail-stats__label">发售价格</div>
            <div class="collection-detail-stats__value">
              <text class="collection-detail-stats__currency">¥</text>
              <text class="collection-detail-stats__price-major">{{ priceSplit.integer }}</text>
              <text v-if="priceSplit.decimal" class="collection-detail-stats__price-minor">{{ priceSplit.decimal }}</text>
            </div>
          </div>
        </div>

        <!-- 品牌方（源码 publisher 区） -->
        <div class="collection-detail-show__publisher">
          <img class="collection-detail-show__avatar" :src="imgUrl(product.publisher?.user?.avatar)" alt="">
          <div class="collection-detail-show__publisher-copy">
            <div>品牌方</div>
            <div class="collection-detail-show__publisher-name">{{ product.publisher?.user?.nickname || '-' }}</div>
          </div>
          <img class="collection-detail-show__watermark" src="/img/product/watermark.png" alt="">
        </div>
      </div>

      <!-- 藏品故事 / 藏品须知（源码 yo 组件 collection-detail variant） -->
      <div class="collection-detail-info">
        <div class="w-ino-card w-ino-card--collection-detail">
          <div class="w-ino-card__title"><span class="title-primary">藏品</span><span>故事</span></div>
          <div class="w-ino-card__content" v-html="product.introduce_image"></div>
        </div>
        <div class="w-ino-card w-ino-card--collection-detail collection-detail-info__notice">
          <div class="w-ino-card__title"><span class="title-primary">藏品</span><span>须知</span></div>
          <div class="w-ino-card__content" v-html="product.purchase_information"></div>
        </div>
      </div>

      <!-- ===== 申购区（源码 d=open_draw 为真时渲染） ===== -->
      <template v-if="isDraw">
        <!-- 申购规则入口 + 流程时间线 -->
        <div class="collection-shen">
          <div class="collection-shen__rule" @click="goShenRules">申购规则 <span>→</span></div>
          <div class="collection-shen__flows">
            <div v-for="(f, idx) in drawFlows" :key="idx" class="flow-step" :class="{ light: f.isLight }">
              <div class="flow-step__dot"></div>
              <div class="flow-step__name">{{ f.name }}</div>
              <div class="flow-step__time">{{ fmtTime(f.time) }}</div>
            </div>
          </div>
        </div>

        <!-- 申购详情（已提交申购码） -->
        <div v-if="myCodes.length" class="shen-detail">
          <div class="shen-detail__summary">
            <div>申购数量：{{ myCodes.length }}</div>
            <div>已提交申购申请</div>
          </div>
          <div class="shen-detail__codes">
            <div v-for="c in myCodes" :key="c.id" class="shen-code">
              <text class="shen-code__label">申购码</text>
              <text class="shen-code__value">{{ c.code }}</text>
              <text class="shen-code__status" :class="Number(c.whether) === 1 ? 'win' : 'lose'">
                {{ Number(c.whether) === 1 ? '已中签' : '未中签' }}
              </text>
            </div>
          </div>
        </div>
      </template>
    </template>

    <!-- 购买栏（源码 ho 组件 product-action：抽签类渲染申购按钮，否则购买三态） -->
    <div class="product-action product-action--collection-detail">
      <div class="fixed">
        <!-- 申购类 -->
        <template v-if="isDraw">
          <button v-if="inSignUp" class="w-footer-btn primary" @click="goBuy">立即申购</button>
          <button v-else-if="drawStage === 3" class="w-footer-btn disabled">
            {{ hasWin ? '您已中签，请查看申购订单' : '您未中签，期待下次好运！' }}
          </button>
          <button v-else-if="drawStage === 1" class="w-footer-btn disabled">申购即将开始</button>
          <button v-else class="w-footer-btn disabled">申购已结束</button>
        </template>
        <!-- 普通购买三态 -->
        <template v-else>
          <button v-if="status === 'selling'" class="w-footer-btn primary" @click="goBuy">立即购买</button>
          <button v-else-if="status === 'soldOut'" class="w-footer-btn disabled">已售罄</button>
          <button v-else-if="status === 'unSell'" class="w-footer-btn disabled">发售倒计时：{{ countTime }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { getProductById } from '../mock/purchase'
import { product as shenbuyProduct, codeInfo as shenbuyCodeInfo } from '../mock/shenbuy'

const route = useRoute()
const router = useRouter()
// 默认走 mock（purchase.js 购买 / shenbuy.js 申购），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const product = ref(null)
// 申购码信息（open_draw 藏品）：mock 直接给，真实接口走 /drawbuy/mycode
const codeInfo = ref({ my_code: [], whether_res: -1 })

const CDN = IMG_BASE
const imgUrl = (p) => (p && p.startsWith('/uploads') ? CDN + p : p)

const priceSplit = computed(() => {
  const [integer = '0', decimal = ''] = String(product.value?.price ?? '0').replace(/^¥\s*/, '').split('.')
  return { integer, decimal: decimal ? `.${decimal}` : '' }
})

// 源码 bo() status（详情页字段）：now<start → unSell；now>end → soldOut；否则 selling
// 本商品 has_num 缺失、soldout=0；倒计时文案 formatCountTime HH:mm:ss
const status = computed(() => {
  const p = product.value
  if (!p) return 'unSell'
  const now = Date.now()
  const start = (p.batch?.start_time ?? p.release_time) * 1000
  const end = p.goods_type == 1 ? now + 86400000 : (p.batch?.end_time ?? 0) * 1000
  if (p.has_num === 0) return 'soldOut'
  if (now < start) return 'unSell'
  if (now > end) return 'soldOut'
  return 'selling'
})
const countTime = computed(() => {
  const p = product.value
  if (!p) return ''
  const diff = Math.max(0, Math.floor((p.batch?.start_time * 1000 - Date.now()) / 1000))
  const f = (n) => String(n).padStart(2, '0')
  return `${f(Math.floor(diff / 3600))}:${f(Math.floor((diff % 3600) / 60))}:${f(diff % 60)}`
})

/* ===== 申购（open_draw=1）相关：对齐源码 ko 的 d/h/f/y/N 计算 ===== */
// d = open_draw
const isDraw = computed(() => !!product.value?.batch?.open_draw)
// 申购阶段 h：1 未开始 / 2 申购中 / 3 已公布待发放 / 4 已结束
const drawStage = computed(() => {
  const b = product.value?.batch
  if (!b) return 1
  const now = Date.now()
  const start = b.sign_up_start_time * 1000
  const end = b.sign_up_end_time * 1000
  const draw = b.draw_time * 1000
  const finish = b.end_time * 1000
  if (now >= finish) return 4
  if (now >= draw) return 3
  if (now >= end) return 2
  if (now >= start) return 2 // 申购期内也视为进行中
  return 1
})
// 申购流程时间线 f
const drawFlows = computed(() => {
  const b = product.value?.batch
  if (!b) return []
  const now = Date.now()
  return [
    { name: '开始申购', time: b.sign_up_start_time, isLight: now >= b.sign_up_start_time * 1000 },
    { name: '结束申购', time: b.sign_up_end_time, isLight: now >= b.sign_up_end_time * 1000 },
    { name: '公布结果', time: b.draw_time, isLight: now >= b.draw_time * 1000 },
    { name: '发放申购', time: b.draw_time, isLight: now >= b.draw_time * 1000 }
  ]
})
// 申购中（显示"立即申购"按钮）
const inSignUp = computed(() => {
  const b = product.value?.batch
  if (!b) return false
  const now = Date.now()
  return now >= b.sign_up_start_time * 1000 && now < b.sign_up_end_time * 1000
})
const myCodes = computed(() => codeInfo.value?.my_code || [])
const hasWin = computed(() => codeInfo.value?.whether_res === 1 || myCodes.value.some((c) => Number(c.whether) === 1))
// 格式化时间 YYYY-MM-DD HH:mm
const fmtTime = (unix) => {
  if (!unix) return '--'
  const d = new Date(Number(unix) * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
// 源码 $：写 shenRules 到 storage 后跳申购规则页
const goShenRules = () => {
  const b = product.value?.batch || {}
  const p = product.value || {}
  const rules = {
    ...b,
    title: p.name,
    draw_price: b.draw_price || p.draw_price,
    total_num: p.total_num,
    apply_rule: p.apply_rule || ''
  }
  try { localStorage.setItem('shenRules', JSON.stringify(rules)) } catch (e) {}
  router.push({ path: '/pages/product/detail/collection/shenRules' })
}

// 源码 ho c()：goods_type==BOX → OrderSubmit{id}；collection → OrderSubmit{id,batchId}
// 申购藏品带 isShenBuy=true，确认订单页用 draw_price 走申购下单
const goBuy = () => {
  const pid = route.query.id || 9
  const bid = route.query.batch_id || route.query.batchId || product.value?.batch?.id || 5
  const query = { id: String(pid), batchId: String(bid) }
  if (isDraw.value) query.isShenBuy = 'true'
  router.push({ path: '/pages/order/submit/index', query })
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/product/index/index')
}

const API = API_BASE
const token = ref('')
const load = async () => {
  const id = Number(route.query.id || 9)
  if (useMock.value) {
    // 9004 → 申购藏品；9001 可购买 / 9002 倒计时 / 9003 已售罄
    if (id === 9004) {
      product.value = { ...shenbuyProduct }
      codeInfo.value = { ...shenbuyCodeInfo }
    } else {
      product.value = getProductById(id)
    }
    return
  }
  const batchId = route.query.batch_id ? `?batch_id=${route.query.batch_id}` : ''
  try {
    const r = await fetch(`${API}/box/collection/ProductDetail/ids/${id}${batchId}`,
      { headers: { token: token.value } }).then((x) => x.json())
    if (r.code === 1 && r.data) {
      product.value = r.data
      // 申购藏品额外拉申购码
      if (product.value.batch?.open_draw) {
        try {
          const c = await fetch(`${API}/drawbuy/mycode`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
            body: JSON.stringify({ goods_id: product.value.id, goods_type: product.value.goods_type })
          }).then((x) => x.json())
          if (c.code === 1 && c.data) codeInfo.value = c.data
        } catch (e) { /* 申购码拿不到时保持空 */ }
      }
      return
    }
    showToast({ message: r.msg || '加载失败', icon: 'none' })
  } catch (e) {
    showToast({ message: '加载失败', icon: 'none' })
  }
}
load()
</script>

<style scoped>
/* 页面壳（白底） */
.collection-detail-page{min-height:100vh;background:#fff;padding-bottom:calc(5.5rem + env(safe-area-inset-bottom))}

/* 导航栏（源码 collection-detail-navbar 原值） */
.collection-detail-navbar{display:flex;align-items:center;justify-content:space-between;height:2.75rem;
  padding:.375rem .8125rem .375rem .9375rem;box-sizing:border-box;background:#fff}
.back-btn{width:1rem;height:1rem;cursor:pointer}
.collection-detail-navbar__logo{width:6.5rem;height:2rem}

/* 藏品展示（源码 collection-detail-show 原值） */
.collection-detail-show{margin:.625rem 1.75rem 0}
.collection-detail-show__image{display:block;width:19.9375rem;height:19.9375rem;border-radius:.75rem}
.collection-detail-show__name-row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;margin-top:.75rem}
.collection-detail-show__name{min-width:0;font-family:semibold,sans-serif;font-size:1.125rem;font-weight:600;
  line-height:1.1875rem;color:#0e0e0f;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.collection-detail-show__barcode{display:block;width:5.1875rem;height:1.75rem;flex:0 0 auto;margin-top:.3125rem}
.collection-detail-show__series{display:inline-flex;align-items:center;margin-top:.25rem;padding:.125rem .375rem;
  box-sizing:border-box;border:.03125rem solid #184aef;border-radius:.25rem;color:#184aef;
  font-family:regular,sans-serif;font-size:.625rem}
.collection-detail-show__publisher{position:relative;display:flex;align-items:center;margin-top:.5rem;
  padding:.75rem .9375rem;box-sizing:border-box;overflow:hidden;border-radius:.75rem;background-color:#f2f2f2}
.collection-detail-show__avatar{width:2.25rem;height:2.25rem;flex:0 0 auto;border-radius:.625rem}
.collection-detail-show__publisher-copy{z-index:1;margin-left:.375rem;color:rgba(0,0,0,.5);
  font-family:regular,sans-serif;font-size:.625rem;line-height:1.1875rem}
.collection-detail-show__publisher-name{margin-top:.125rem;color:#000;font-family:semibold,sans-serif;
  font-size:.8125rem;font-weight:600;line-height:1.125rem}
.collection-detail-show__watermark{position:absolute;right:.5625rem;top:50%;width:6.53125rem;height:2rem;
  transform:translateY(-50%)}

/* 发售数量/价格（源码 collection-detail-stats 原值） */
.collection-detail-stats{display:flex;align-items:center;margin-top:.6875rem;padding:.625rem 0 .5rem;
  border-top:.0625rem solid #ECECEC}
.collection-detail-stats__item{flex:1}
.collection-detail-stats__item--price{text-align:right}
.collection-detail-stats__item--price .collection-detail-stats__value{justify-content:flex-end}
.collection-detail-stats__label{color:#0e0e0f;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;
  line-height:1.1875rem}
.collection-detail-stats__value{display:flex;align-items:baseline;color:#0e0e0f;font-family:ttf-HYX,sans-serif;
  font-size:1.625rem;font-weight:400;line-height:2.25rem}
.collection-detail-stats__unit{margin-left:.125rem;font-size:.875rem;font-family:semibold,sans-serif;
  font-weight:600;line-height:1.125rem}
.collection-detail-stats__divider{width:.0625rem;height:2.1875rem;background:#ececec}
.collection-detail-stats__currency{margin-right:.25rem}
.collection-detail-stats__currency,.collection-detail-stats__price-minor{font-family:ttf-HYX,sans-serif;
  font-size:1rem;font-weight:400;line-height:1.375rem}
.collection-detail-stats__price-major{font-family:ttf-HYX,sans-serif;font-size:1.625rem;font-weight:400;
  line-height:2.25rem}

/* 藏品故事/须知（源码 collection-detail-info + w-ino-card collection-detail variant 原值） */
.collection-detail-info{margin:1rem 1rem 0;padding-bottom:.75rem}
.collection-detail-info__notice{margin-top:.75rem}
.w-ino-card--collection-detail .w-ino-card__title{color:#000;line-height:1.5625rem}
.w-ino-card__title{font-family:ttf-HYX,sans-serif;font-size:1.125rem;font-weight:400}
.w-ino-card__title .title-primary{color:#184aef}
.w-ino-card--collection-detail .w-ino-card__content{margin-top:.375rem;background-color:#f2f2f2;padding:.625rem;
  border-radius:.75rem}
.w-ino-card__content :deep(*){color:rgba(30,38,48,.5)!important;font-family:regular,sans-serif!important;
  font-size:.75rem!important;font-weight:400!important;line-height:1.125rem!important}
.collection-detail-info__notice :deep(*){color:#1e2630!important}

/* 购买栏（源码 product-action / w-footer-btn 原值） */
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

/* ===== 申购区（源码 collection-shen-* / 申购详情） ===== */
.collection-shen{margin:1rem 1rem 0;padding:.875rem 1rem;background:#f5f8fb;border-radius:.75rem;box-sizing:border-box}
.collection-shen__rule{display:flex;align-items:center;justify-content:space-between;font-size:.8125rem;
  font-weight:600;color:#184aef;cursor:pointer;padding-bottom:.75rem;border-bottom:.03125rem solid rgba(0,0,0,.06)}
.collection-shen__flows{display:flex;justify-content:space-between;margin-top:1rem}
.flow-step{flex:1;text-align:center;position:relative;opacity:.4}
.flow-step.light{opacity:1}
.flow-step__dot{width:.5rem;height:.5rem;margin:0 auto .375rem;border-radius:50%;background:#c61302}
.flow-step__name{font-size:.6875rem;color:#1e2630;font-weight:600}
.flow-step__time{margin-top:.125rem;font-size:.5625rem;color:rgba(30,38,48,.5)}
/* 申购详情 */
.shen-detail{margin:1rem 1rem 0;padding:1rem;background:#f5f8fb;border-radius:.75rem;box-sizing:border-box}
.shen-detail__summary{display:flex;align-items:center;justify-content:space-between;font-size:.8125rem;
  font-weight:600;color:#1e2630;padding-bottom:.75rem;border-bottom:.03125rem solid rgba(0,0,0,.06)}
.shen-detail__codes{margin-top:.5rem}
.shen-code{display:flex;align-items:center;gap:.5rem;padding:.5rem 0;border-bottom:.03125rem solid rgba(0,0,0,.04)}
.shen-code:last-child{border-bottom:0}
.shen-code__label{font-size:.6875rem;color:rgba(30,38,48,.5)}
.shen-code__value{font-family:ttf-HYX,sans-serif;font-size:.875rem;color:#1e2630;letter-spacing:.0625rem}
.shen-code__status{margin-left:auto;font-size:.625rem;padding:.125rem .375rem;border-radius:.25rem;color:#fff}
.shen-code__status.win{background-color:#02c664}
.shen-code__status.lose{background-color:#c61302}
</style>
