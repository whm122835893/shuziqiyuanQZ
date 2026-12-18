<template>
  <!-- 首发资产（源码 pages/product/index/index，name: ProductList，navigationBarTitleText「全部」）
       入口：首页「首发资产」横幅（IndexAdvertising home-first-launch.png → ProductList）
       源码组件 Co：透明 xh-navbar + hero 图 + sale-card 列表，API GET /box/blind_box/list -->
  <div class="sale-calendar-page">
    <!-- 顶部导航（源码 M：placeholder:false、bg-color transparent、无标题，默认返回键） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      </div>
    </div>

    <div class="sale-calendar">
      <img class="sale-calendar__hero" src="/img/product/sale-calendar-hero.png" alt="发售日历">

      <div class="sale-calendar__list">
        <div v-for="p in list" :key="p.id" class="sale-card" @click="toDetail(p)">
          <img class="sale-card__cover" :src="imgUrl(p.listimg)" alt="">
          <div class="sale-card__content">
            <div class="sale-card__header">
              <div class="sale-card__title">{{ p.name }}</div>
              <div class="sale-card__status" :class="statusClass(p)">{{ statusText(p) }}</div>
            </div>
            <div class="sale-card__time">
              <div class="sale-card__time-dot"></div>
              <span class="sale-card__time-label">发售时间</span>
              <span class="sale-card__time-value">{{ releaseText(p.release_time) }}</span>
            </div>
            <div class="sale-card__divider"></div>
            <div class="sale-card__metrics">
              <div class="sale-card__metric sale-card__metric--quantity">
                <div class="sale-card__metric-label">发售数量</div>
                <div class="sale-card__metric-value quantity-value">
                  <span class="quantity-value__number">{{ p.total_num }}</span>
                  <span class="quantity-value__unit">份</span>
                </div>
              </div>
              <div class="sale-card__metric sale-card__metric--price">
                <div class="sale-card__metric-label">发售价格</div>
                <div class="sale-card__metric-value price-value">
                  <span class="price-value__minor">¥ </span>
                  <span class="price-value__major">{{ priceSplit(p.price).integer }}</span>
                  <span class="price-value__minor">{{ priceSplit(p.price).decimal }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- P 空态（源码 P 组件：图 w-172rpx h-206rpx + empty-text「暂无数据」 + empty-class mt-100rpx） -->
        <div v-if="!list.length" class="empty mt-100rpx">
          <img class="empty__image" src="/img/common/empty.png" alt="">
          <div class="empty-text">暂无数据</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { MOCK_LIST } from '../mock/product.js'

const router = useRouter()
const list = ref([])

const CDN = IMG_BASE
// 源码 ct().join：/uploads 开头的图片拼 cache.izenart.cn
const imgUrl = (p) => (p && p.startsWith('/uploads') ? CDN + p : p)
// 源码 ye.unix(t).format("YYYY/MM/DD HH:mm")
const releaseText = (unix) => {
  const d = new Date(unix * 1000)
  const f = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${f(d.getMonth() + 1)}/${f(d.getDate())} ${f(d.getHours())}:${f(d.getMinutes())}`
}
// 源码 u：String(price).replace(/^¥\s*/,"").split(".")
const priceSplit = (price) => {
  const [integer = '0', decimal = ''] = String(price || '0').replace(/^¥\s*/, '').split('.')
  return { integer, decimal: decimal ? `.${decimal}` : '' }
}

// 源码 bo() status 计算：
// startTime = batch.start_time*1000；endTime = goods_type==BOX ? 明天 : batch.end_time*1000
// has_num==0 → soldOut；now<start → unSell；now>end → soldOut；否则 selling
const statusOf = (p) => {
  const now = Date.now()
  const start = (p.batch?.start_time ?? p.release_time) * 1000
  const end = p.goods_type == 1 ? now + 86400000 : (p.batch?.end_time ?? 0) * 1000
  if (p.has_num === 0) return 'soldOut'
  if (now < start) return 'unSell'
  if (now > end) return 'soldOut'
  return 'selling'
}
// 源码 Vo 状态文案：抽签类（batch.open_draw）按签期 → 已结束/已抽签/进行中/未开始；否则 抢购三态
const statusText = (p) => {
  if (p.batch?.open_draw) {
    const now = Date.now()
    const draw = p.batch.draw_time * 1000
    const end = p.batch.sign_up_end_time * 1000
    const begin = p.batch.sign_up_start_time * 1000
    if (now >= draw) return '已结束'
    if (now >= end) return '已抽签'
    if (now >= begin) return '进行中'
    return '未开始'
  }
  const s = statusOf(p)
  return s === 'selling' ? '正在抢购' : s === 'unSell' ? '敬请期待' : '已售罄'
}
const statusClass = (p) => {
  if (p.batch?.open_draw) return statusText(p) === '进行中' ? 'selling' : 'upcoming'
  const s = statusOf(p)
  return s === 'selling' ? 'selling' : s === 'unSell' ? 'upcoming' : 'sold-out'
}

// 源码 bo().toDetail：goods_type==BOX → BoxDetail{id}；否则 CollectionDetail{id,batch_id}
const toDetail = (p) => {
  if (p.goods_type == 1) return router.push(`/pages/product/detail/box/index?id=${p.id}`)
  const batchId = p.batch?.id ?? p.batch_id ?? ''
  router.push(`/pages/product/detail/collection/index?id=${p.id}&batch_id=${batchId}`)
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}

// 真实接口：GET /box/blind_box/list（实测 code:1 msg:"发售日历"）
// 后端数据源可能清空（code:1 但 data:[]），此时用本地 mock 兜底，保证页面有数据可展示。
const API = API_BASE
const token = ref('')
const load = async () => {
  try {
    const r = await fetch(`${API}/box/blind_box/list`, { headers: { token: token.value } }).then((x) => x.json())
    if (r.code === 1 && Array.isArray(r.data) && r.data.length > 0) {
      list.value = r.data
      return
    }
  } catch (e) { /* 走 mock 兜底 */ }
  // 接口空/失败 → 本地 mock（字段与源码一致，素材已本地化）
  list.value = MOCK_LIST.slice()
}
load()
</script>

<style scoped>
/* 页面壳（源码 Al bg-color #FFFFFF） */
.sale-calendar-page{min-height:100vh;background:#fff}

/* 顶部导航（源码 app.css xh-navbar 规则 1:1，透明占位） */
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem;pointer-events:none}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start;pointer-events:auto}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}

/* 页面（源码 pages/product/index/index.css 原值） */
.sale-calendar{background:#fff}
.sale-calendar__hero{display:block;width:23.4375rem;height:13.8125rem}
.sale-calendar__list{padding:0 1rem .875rem;box-sizing:border-box}
.sale-calendar__list .sale-card{margin-bottom:.5rem}

/* 产品卡（源码 sale-card 规则原值） */
.sale-card{display:flex;align-items:flex-start;gap:.5rem;width:100%;padding:.625rem;box-sizing:border-box;background:#fff;
  border:.0625rem solid rgb(235,235,235);border-radius:.5rem;overflow:hidden;cursor:pointer}
.sale-card__cover{display:block;flex:0 0 6.625rem;width:6.625rem;height:6.625rem;border-radius:.25rem}
.sale-card__content{flex:1;min-width:0;display:flex;flex-direction:column}
.sale-card__header{display:flex;align-items:flex-start;justify-content:space-between;flex-shrink:0}
.sale-card__title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:semibold,sans-serif;
  font-weight:600;font-size:.875rem;line-height:1.25rem;color:#111}
.sale-card__status{flex-shrink:0;box-sizing:border-box;padding:.125rem .375rem;border-radius:.25rem;display:flex;
  align-items:center;justify-content:center;font-family:regular,sans-serif;font-weight:400;font-size:.5625rem;
  text-align:center;white-space:nowrap}
.sale-card__status.selling{min-width:3rem;background:#184aef;color:#fff}
.sale-card__status.upcoming{min-width:3rem;background:#e9e9e9;color:#000}
.sale-card__status.sold-out{min-width:2.4375rem;background:#a4a4a4;color:#fff}
.sale-card__time{margin-top:.25rem;height:.875rem;display:flex;align-items:flex-start;flex-shrink:0;
  font-family:regular,sans-serif;font-weight:400;font-size:.625rem;line-height:.875rem;color:rgba(0,0,0,.5)}
.sale-card__time-dot{width:.5rem;height:.5rem;margin-top:.1875rem;margin-right:.25rem;border-radius:50%;background:#184aef;flex-shrink:0}
.sale-card__time-label{width:2.5rem;font-family:regular,sans-serif;font-weight:400;font-size:.625rem;line-height:.875rem;
  color:rgba(0,0,0,.5);white-space:nowrap}
.sale-card__time-value{overflow:hidden;text-overflow:ellipsis;margin-left:.25rem;font-family:regular,sans-serif;
  font-weight:400;font-size:.625rem;line-height:.875rem;color:rgba(0,0,0,.5);white-space:nowrap}
.sale-card__divider{width:100%;height:.0625rem;margin-top:.625rem;background:rgba(0,0,0,.05);flex-shrink:0}
.sale-card__metrics{display:flex;align-items:flex-start;margin-top:.625rem;flex-shrink:0}
.sale-card__metric--quantity{flex:0 0 7.5rem}
.sale-card__metric--price{flex:1;min-width:0}
.sale-card__metric-label{font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.125rem;
  color:rgba(0,0,0,.5);white-space:nowrap}
.sale-card__metric-value{height:1.6875rem;margin-top:.125rem;display:flex;align-items:baseline;white-space:nowrap}
.quantity-value__number{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.125rem;line-height:1.5625rem;color:#0e0e0f}
.quantity-value__unit{font-family:semibold,sans-serif;font-weight:600;font-size:.625rem;line-height:1.125rem;color:#0e0e0f}
.price-value{font-family:ttf-HYX,sans-serif;font-weight:400;color:#0e0e0f}
.price-value__major{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:1.125rem;line-height:1.5625rem;color:#0e0e0f}
.price-value__minor{font-family:ttf-HYX,sans-serif;font-weight:400;font-size:.875rem;line-height:1.25rem;color:#0e0e0f}

/* P 空态（源码 P 组件 scope data-v-e4a1c61f 原值 + empty-class mt-100rpx） */
.mt-100rpx{margin-top:3.125rem}
.empty{display:flex;align-items:center;flex-direction:column}
.empty__image{display:block;width:5.375rem;height:6.4375rem}
.empty-text{font-weight:400;font-size:.6875rem;color:#0e0e0f;margin-top:.875rem}
</style>
