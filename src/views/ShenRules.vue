<template>
  <!-- 申购规则页（源码 pages/product/detail/collection/shenRules，name: shenRules）
       数据：uni.getStorage('shenRules') JSON（由申购页写入）
       纯展示：藏品信息卡 + 申购规则富文本 + 申购流程时间线 + 结果与退款时间线
       源码用原子类，本页转成等义 scoped class -->
  <div class="shen-rules-page">
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      </div>
      <div class="xh-navbar-title">申购规则</div>
    </div>

    <div class="rules-content">
      <!-- 藏品信息卡 -->
      <div class="info-card">
        <div class="info-row">
          <span class="info-label">藏品名称</span>
          <span class="info-value">{{ info.title || '--' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">申购价格</span>
          <span class="info-value">{{ info.draw_price || '--' }}元/份</span>
        </div>
        <div class="info-row">
          <span class="info-label">发行总量</span>
          <span class="info-value">{{ info.total_num || '--' }}份</span>
        </div>
        <div class="info-row">
          <span class="info-label">申购时间</span>
          <span class="info-value">{{ info.sign_up_start_time || '--' }} - {{ info.sign_up_end_time || '--' }}</span>
        </div>
      </div>

      <!-- 申购规则 -->
      <div class="section-title"><span class="title-primary">申购</span><span>规则</span></div>
      <div class="rule-dark-card">
        <div class="rule-dark-title">单个用户最大申购数量：{{ info.max_buy_draw_num || '--' }}份</div>
        <div class="rule-dark-desc" v-html="info.apply_rule || ''"></div>
      </div>

      <!-- 申购流程 -->
      <div class="section-title"><span class="title-primary">申购</span><span>流程</span></div>
      <div class="timeline-card">
        <div class="timeline-item">
          <div class="timeline-title">用户可在申购时间内进行申购</div>
          <div class="timeline-desc">{{ info.sign_up_start_time }} - {{ info.sign_up_end_time }}</div>
        </div>
        <div class="timeline-item">
          <div class="timeline-title">每个用户最多申购<span class="color-theme">{{ info.max_buy_draw_num }}份</span></div>
          <div class="timeline-desc">按账户实名信息计算</div>
        </div>
        <div class="timeline-item timeline-item--last">
          <div class="timeline-title">申购价格为<span class="color-theme">{{ info.draw_price }}/份</span></div>
          <div class="timeline-desc">申购时需确保账户余额充足</div>
        </div>
      </div>

      <!-- 结果与退款 -->
      <div class="section-title"><span class="title-primary">结果</span><span>与退款</span></div>
      <div class="timeline-card">
        <div class="timeline-item">
          <div class="timeline-title">申购结束后公布中签结果</div>
          <div class="timeline-desc">申购失败的资金将自动退回至原支付账户</div>
        </div>
        <div class="timeline-item">
          <div class="timeline-title">未中签的申购金额将<span class="color-theme">全额原路退回</span></div>
          <div class="timeline-desc">申购失败的资金将自动退回至原支付账户</div>
        </div>
        <div class="timeline-item timeline-item--last">
          <div class="timeline-title">退款将在申购结束后<span class="color-theme">1-3个工作日</span>内完成</div>
          <div class="timeline-desc">申购失败的资金将自动退回至原支付账户</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * 申购规则 · pages/product/detail/collection/shenRules（组件 Eo，无 scopeId，原子类）
 * 数据来源：uni.getStorage('shenRules') → JSON.parse（H5 环境对应 localStorage）
 * 由申购页（OrderSubmit / ProductList 申购分支）写入；?preview=1 样例仅供 UI 核验
 */
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { product as shenbuyProduct } from '../mock/shenbuy'

const route = useRoute()
const router = useRouter()
const preview = route.query.preview === '1'

const info = reactive({
  title: '', draw_price: '', total_num: '',
  sign_up_start_time: '', sign_up_end_time: '',
  max_buy_draw_num: '', apply_rule: ''
})

const PREVIEW = {
  title: '星海典藏·申购藏品',
  draw_price: '88',
  total_num: '1000',
  sign_up_start_time: '2026-12-10 10:00',
  sign_up_end_time: '2026-12-15 18:00',
  max_buy_draw_num: '5',
  apply_rule: '申购采用摇号中签机制，中签结果将于申购结束后统一公布，请留意账户通知。'
}

// 时间戳 → YYYY-MM-DD HH:mm（mock 用秒级时间戳，历史 localStorage 可能已是字符串）
const fmt = (v) => {
  if (!v) return '--'
  if (typeof v === 'string' && !/^\d+$/.test(v)) return v
  const d = new Date(Number(v) * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

try {
  if (preview) {
    Object.assign(info, PREVIEW)
  } else {
    const raw = localStorage.getItem('shenRules')
    let d
    if (raw) d = JSON.parse(raw)
    if (!d || !d.title) {
      // 兜底：用 shenbuy mock 的 batch（详情页点击规则入口会写入，直链访问也能显示）
      const b = shenbuyProduct.batch
      d = {
        ...b,
        title: shenbuyProduct.name,
        draw_price: b.draw_price || shenbuyProduct.draw_price,
        total_num: shenbuyProduct.total_num,
        apply_rule: shenbuyProduct.apply_rule
      }
    }
    Object.assign(info, d, {
      sign_up_start_time: fmt(d.sign_up_start_time),
      sign_up_end_time: fmt(d.sign_up_end_time)
    })
  }
} catch (e) {}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/product/index/index')
}
</script>

<style scoped>
.shen-rules-page{min-height:100vh;background:#fff;padding-top:2.75rem;padding-bottom:2rem;box-sizing:border-box}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;width:100vw;display:flex;align-items:center;
  padding:0 .75rem;box-sizing:border-box;background:#fff;border-bottom:.03125rem solid rgba(0,0,0,.05)}
.xh-navbar-inner__left{display:flex;align-items:center}
.back-btn{width:1rem;height:1rem;cursor:pointer}
.xh-navbar-title{position:absolute;left:50%;transform:translateX(-50%);font-size:.9375rem;font-weight:600;color:#1e2630}

.rules-content{padding:1rem .75rem;box-sizing:border-box}
.info-card{background:#f5f8fb;border-radius:1rem;padding:1.5rem 1.5rem}
.info-row{display:flex;align-items:center;justify-content:space-between;margin-top:1.0625rem;font-size:.75rem}
.info-row:first-child{margin-top:0}
.info-label{color:rgba(30,38,48,.3)}
.info-value{color:#1e2630;max-width:70%;text-align:right}

.section-title{margin-top:2.5rem;font-family:ttf-HYX,sans-serif;font-size:1.125rem;font-weight:400;color:#000;line-height:1.5625rem}
.section-title .title-primary{color:#184aef}

.rule-dark-card{margin-top:.75rem;background:#1e2630;border-radius:1rem;padding:1.75rem 1.5rem}
.rule-dark-title{color:#fff;font-size:.875rem;font-weight:600}
.rule-dark-desc{margin-top:.5rem;color:rgba(255,255,255,.3);font-size:.75rem;line-height:1.125rem}
.rule-dark-desc :deep(*){color:rgba(255,255,255,.3)!important;font-size:.75rem!important}

.timeline-card{margin-top:.75rem;background:#f5f8fb;border-radius:1rem;padding:1.5rem}
.timeline-item{position:relative;padding-left:1.375rem;padding-bottom:2.125rem;border-left:.0625rem solid rgba(0,0,0,.06);margin-left:.3125rem}
.timeline-item::before{content:"";position:absolute;left:-.28125rem;top:.0625rem;width:.5625rem;height:.5625rem;
  border-radius:50%;background:#c61302}
.timeline-item--last{border-left-color:transparent;padding-bottom:0}
.timeline-title{position:relative;font-size:.875rem;font-weight:600;color:#1e2630;line-height:1.25rem}
.timeline-desc{margin-top:.25rem;font-size:.6875rem;color:rgba(30,38,48,.3);line-height:1rem}
.color-theme{color:#c61302}
</style>
