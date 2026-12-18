<template>
  <div class="lottery-container">
    <!-- 顶部导航（源码 M xh-navbar：bg rgba(255,255,255,1) + placeholder，title=中奖记录，右槽=中奖记录按钮） -->
    <div class="xh-navbar-inner">
      <div class="left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
      <div class="center"><div class="title">中奖记录</div></div>
      <div class="right">
        <div class="record-button" @click="goRecord">中奖记录</div>
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <!-- hero（源码 lottery-hero.png，23.4375×26.75rem） -->
    <img class="lottery-hero" src="/img/lottery/lottery-hero.png" alt="">

    <div class="lottery-main">
      <!-- 机会卡（margin-top:-3rem 叠压 hero 底部） -->
      <div class="chance-card">
        <div class="chance-card__top">
          <div class="collection-summary">
            <img v-if="main.image" class="collection-summary__image" :src="main.image" alt="">
            <div v-else class="collection-summary__image collection-summary__image--empty"></div>
            <div class="collection-summary__content">
              <div class="collection-summary__name">{{ main.name }}</div>
              <div class="collection-summary__count">{{ main.count }}</div>
            </div>
          </div>
          <div class="chance-count">
            <div class="chance-count__label">可抽次数</div>
            <div class="chance-count__value">
              <text class="chance-count__number">{{ cur.remaining ?? 0 }}</text>
              <text class="chance-count__unit">次</text>
            </div>
          </div>
        </div>
        <div class="chance-card__footer">
          <div class="chance-card__description">{{ description }}</div>
          <img class="chance-card__barcode" src="/img/lottery/chance-barcode.png" alt="">
        </div>
      </div>

      <!-- 抽奖按钮（文字烧在背景图里） -->
      <div class="draw-actions">
        <img class="draw-button" src="/img/lottery/lottery-draw-once-bg.png" alt="抽一次" @click="draw(1)">
        <img class="draw-button" src="/img/lottery/lottery-draw-five-bg.png" alt="抽五次" @click="draw(5)">
      </div>
    </div>

    <!-- 幸运奖池（真实接口 /lottery/statistics 当前 data:[] → mock 兜底，标注见 script） -->
    <div class="section-title">幸运奖池</div>
    <div class="prize-scroll">
      <div class="prize-list">
        <div v-for="p in prizeList" :key="p.id" class="prize-card">
          <img class="prize-card__image" :src="p.image" alt="">
          <div class="prize-card__content">
            <div class="prize-card__name">{{ p.name }}</div>
            <div class="prize-card__meta">{{ TYPE_NAMES[p.type] || '其他' }}</div>
            <div class="prize-card__meta">概率见规则</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 活动规则 -->
    <div class="section-title section-title--rules">活动规则</div>
    <div class="rules-card">
      <div class="rule-content" v-html="cur.content"></div>
    </div>

    <!-- 结果弹层（源码 E popup：蓝 header + 恭喜获得 + 奖品 + 完成） -->
    <van-popup v-model:show="showResult" round>
      <div class="result-popup">
        <div class="result-popup__brand">
          <img class="result-popup__brand-logo" src="/img/lottery/result-brand-logo.png" alt="">
          <div class="result-popup__brand-name">数字起源</div>
          <img class="result-popup__brand-mascot" src="/img/lottery/result-brand-mascot.png" alt="">
        </div>
        <div class="result-popup__body">
          <div class="result-popup__title">恭喜获得</div>
          <div v-if="prize.length === 1" class="result-prize">
            <img class="result-prize__image" :src="prize[0].image" alt="">
            <div class="result-prize__name">{{ prize[0].name }}</div>
            <div class="result-prize__quantity">X1</div>
          </div>
          <div v-else class="result-carousel" @scroll="onCarouselScroll">
            <div v-for="(p, i) in prize" :key="i" class="result-carousel__slide">
              <div class="result-prize" :class="{ 'result-prize--side': i !== resultIndex }">
                <img class="result-prize__image" :src="p.image" alt="">
                <div class="result-prize__name">{{ p.name }}</div>
                <div class="result-prize__quantity">X1</div>
              </div>
            </div>
          </div>
          <div class="result-popup__complete" @click="showResult = false">
            <img class="result-popup__complete-bg" src="/img/lottery/result-complete-bg.png" alt="">
            <div class="result-popup__complete-text">完成</div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Dialog as VanDialog, Popup as VanPopup, showToast, showLoadingToast, closeToast } from 'vant'
import {
  lotteryInfo as mockInfo,
  prizeList as mockPrizes,
  drawPrizes
} from '../mock/lottery'

const router = useRouter()
const route = useRoute()
// 默认走 mock（src/mock/lottery.js），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/synthesis/index')
}
// 源码：v.go({name:"LotteryRecord", query:{id, name}})——抽奖活动名（mock 时用兜底名）
const goRecord = () => {
  const id = info.value?.id ?? 1
  const name = encodeURIComponent(info.value?.name || '数字起源币福利抽奖')
  router.push(`/pages/lottery/record/index?id=${id}&name=${name}`)
}

const API = API_BASE
const token = ref('')
const info = ref(null)      // /lottery/info 真实数据；为 null 时用下方 mock 兜底展示版式
const prizeList = ref([])   // /lottery/statistics 真实数据
const TYPE_NAMES = { 10: '藏品', 20: '盲盒', 30: '积分', 40: '未中奖', 50: '其他' }

/**
 * 抽奖活动：默认走 mock（src/mock/lottery.js，数字起源币福利抽奖，抽一次/抽五次）；
 * 带 ?real=1 才走真实接口（原站实测 2026-12-11 /lottery/info 返回「暂无抽奖活动」、statistics 空）。
 */
const cur = computed(() => info.value || mockInfo)
const showResult = ref(false)
const drawNum = ref(1)
const prize = ref([])
const resultIndex = ref(0)
const isStarting = ref(false)

// 源码 computed m：藏品名/图（type 10 → 数字起源币 + exchange-do-coin）
const main = computed(() => ({
  name: cur.value.type === 10 ? '数字起源币' : (cur.value.name || '藏品名称'),
  image: cur.value.type === 10 ? '/img/lottery/exchange-do-coin.png' : (cur.value.image1 || ''),
  count: cur.value.type === 10 ? `可用 ${cur.value.remaining ?? 0} 次` : `持有 ${cur.value.remaining ?? 0} 份`
}))
// 源码 computed g：底部说明
const description = computed(() => cur.value.type === 10
  ? `每消耗${cur.value.integral_1 || 0}个数字起源币可获得1次抽奖机会`
  : '每持有1份藏品可获得1次抽奖机会')

// 源码 s：活动状态 0 未开始 1 进行中 2 已结束
const status = computed(() => {
  const now = Date.now()
  const s = new Date(cur.value.start_time).getTime()
  const e = new Date(cur.value.end_time).getTime()
  return now > s && now < e ? 1 : now < s ? 0 : 2
})

const loadData = async () => {
  if (useMock.value) {
    info.value = { ...mockInfo }
    prizeList.value = mockPrizes.slice()
    return
  }
  try {
    const r = await fetch(`${API}/lottery/info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ id: 1 })
    }).then((x) => x.json())
    if (r.code === 1 && r.data) {
      info.value = r.data
      const s2 = await fetch(`${API}/lottery/statistics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ lottery_id: r.data.id, status: 1 })
      }).then((x) => x.json())
      if (s2.code === 1 && s2.data) prizeList.value = s2.data
    }
  } catch (e) { /* 走 mock 兜底 */ }
  if (!prizeList.value.length) prizeList.value = mockPrizes.slice()
}

// 按用户要求：有资格（活动进行中 + 次数足够 + 非抽奖中）即直接抽，不弹确认框
// 原站实码是 free_number>0 直接抽、否则弹确认；此处依用户指令去掉确认环节
const draw = (num) => {
  drawNum.value = num
  const st = status.value
  if (st === 0) return showToast('暂未开始')
  if (st === 2) return showToast('活动已结束')
  if ((cur.value.remaining ?? 0) <= 0) return showToast('次数不足')
  if (isStarting.value) return showToast('抽奖进行中...')
  startLottery()
}

// 源码 y：POST /lottery/start {lotteryId, number} → prize → 结果弹层（「抽奖中」loading + 遮罩）
const startLottery = async () => {
  if (isStarting.value) return
  isStarting.value = true
  showLoadingToast({ message: '抽奖中', forbidClick: true, duration: 0 })
  try {
    if (useMock.value) {
      // mock 模式：本地模拟开奖，走完整动画流程，不发任何网络请求
      await new Promise((r) => setTimeout(r, 900))
      closeToast()
      prize.value = drawPrizes(drawNum.value)
      if (info.value && info.value.remaining != null) {
        info.value.remaining = Math.max(0, info.value.remaining - drawNum.value)
      }
      showResult.value = true
      return
    }
    const r = await fetch(`${API}/lottery/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ lotteryId: info.value.id, number: drawNum.value })
    }).then((x) => x.json())
    closeToast()
    if (r.code === 1 && r.data) {
      prize.value = r.data
      showResult.value = true
      loadData()
    } else {
      showToast(r.msg || '抽奖失败')
    }
  } catch (e) {
    closeToast()
    showToast('抽奖失败')
  } finally {
    isStarting.value = false
    resultIndex.value = 0
  }
}

// 结果轮播：滑动更新居中索引（中间大、两侧小）
const onCarouselScroll = (e) => {
  const slideW = e.target.querySelector('.result-carousel__slide')?.offsetWidth || 1
  resultIndex.value = Math.round(e.target.scrollLeft / slideW)
}

onMounted(async () => {
  if (!useMock.value) {
    try {
      const r = await fetch(`${API}/user/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
      }).then((x) => x.json())
      token.value = r.data?.userinfo?.token || ''
    } catch (e) { /* token 拿不到时接口会 401，走 mock 兜底 */ }
  }
  loadData()
})
</script>

<style scoped>
/* ===== 页面容器（源码 .lottery-container 原值） ===== */
.lottery-container{width:23.4375rem;min-height:100vh;background-color:#fff;box-sizing:border-box}

/* 导航栏（源码 xh-navbar：bg 白、placeholder、title semibold 1rem） */
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem;background-color:#fff}
.xh-navbar-inner .left,.xh-navbar-inner .right,.xh-navbar-inner .center{height:2.75rem;font-size:1rem}
.xh-navbar-inner .left,.xh-navbar-inner .right{flex:1;flex-shrink:0;display:flex;align-items:center}
.xh-navbar-inner .left{justify-content:flex-start}
.xh-navbar-inner .left .back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.xh-navbar-inner .right{justify-content:flex-end}
.xh-navbar-inner .center{display:flex;align-items:center}
.xh-navbar-inner .center .title{display:block;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;
  line-height:1.375rem;max-width:9.375rem;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;color:#1e2630}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}
.record-button{width:4.25rem;height:1.5rem;margin-right:.1875rem;border:.0625rem solid rgb(30,38,48);
  border-radius:1.5rem;box-sizing:border-box;font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;
  line-height:1.4375rem;color:#1e2630;text-align:center;cursor:pointer}

/* hero（源码原值） */
.lottery-hero{display:block;width:23.4375rem;height:26.75rem}
.lottery-main{padding:0 .875rem;box-sizing:border-box}

/* 机会卡（源码原值） */
.chance-card{width:21.6875rem;height:6rem;margin-top:-3rem;padding:.5rem;position:relative;z-index:1;
  background-color:#fff;border:.0625rem solid rgb(238,238,238);border-radius:.5625rem;box-sizing:border-box}
.chance-card__top{display:flex;height:3.625rem}
.chance-card__footer{display:flex;align-items:center;justify-content:space-between;height:.875rem;
  margin-top:.5rem;padding-right:.1875rem;box-sizing:border-box}
.chance-card__description{max-width:13.75rem;overflow:hidden;font-family:regular,sans-serif;font-weight:400;
  font-size:.625rem;line-height:.875rem;color:rgba(0,0,0,.5);white-space:nowrap;text-overflow:ellipsis}
.chance-card__barcode{width:5.1875rem;height:.75rem;object-fit:contain}
.collection-summary{width:14.875rem;height:3.625rem;padding:.375rem;display:flex;align-items:center;
  background-color:#eee;border-radius:.375rem;box-sizing:border-box}
.collection-summary__image{width:2.875rem;height:2.875rem;flex-shrink:0;border-radius:.3125rem;
  background-color:#f5f8fb;object-fit:cover}
.collection-summary__image--empty{background-image:linear-gradient(135deg,rgba(24,74,239,.12),rgba(24,74,239,.3))}
.collection-summary__content{min-width:0;margin-left:.5rem}
.collection-summary__name{max-width:10rem;overflow:hidden;font-family:semibold,sans-serif;font-weight:600;
  font-size:.875rem;line-height:1.25rem;color:#000;white-space:nowrap;text-overflow:ellipsis}
.collection-summary__count{margin-top:.3125rem;font-family:regular,sans-serif;font-weight:400;font-size:.625rem;
  line-height:.875rem;color:#000}
.chance-count{flex:1;padding-top:.25rem;display:flex;flex-direction:column;align-items:center;box-sizing:border-box}
.chance-count__label{font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:#000}
.chance-count__value{display:flex;align-items:flex-end;height:2.4375rem}
.chance-count__number{font-family:ttf-HYX,serif;font-weight:400;font-size:1.75rem;line-height:2.4375rem;color:#0e0e0f}
.chance-count__unit{margin:0 0 .4375rem .1875rem;font-family:semibold,sans-serif;font-weight:600;font-size:.75rem;
  line-height:1.0625rem;color:#000}

/* 抽奖按钮（源码 grid 2 列，图内含文字） */
.draw-actions{display:grid;grid-template-columns:repeat(2,1fr);gap:.4375rem;margin-top:.8125rem}
.draw-actions .draw-button{width:10.5rem;height:3.4375rem;border-radius:0;cursor:pointer}

/* 区块标题（源码原值，HYXingHeJianDui） */
.section-title{display:block;margin:.8125rem 1rem 0;font-family:ttf-HYX,serif;font-weight:400;font-size:1.125rem;
  line-height:1.6875rem;color:#000}
.section-title--rules{margin-top:.75rem}

/* 奖池横滑（源码原值） */
.prize-scroll{width:23.4375rem;height:15.875rem;margin-top:.3125rem;overflow-x:auto;overflow-y:hidden}
.prize-list{display:flex;gap:.625rem;height:15.875rem;padding:0 1rem;box-sizing:border-box;width:max-content}
.prize-card{width:8.375rem;height:15.875rem;flex-shrink:0;background-color:#fff;border-radius:.5rem;
  box-sizing:border-box}
.prize-card__image{display:block;width:8.375rem;height:11.1875rem;border-radius:.5rem;object-fit:cover;
  background-color:#f5f8fb}
.prize-card__content{padding:.375rem .5rem .6875rem;box-sizing:border-box}
.prize-card__name{overflow:hidden;font-family:semibold,sans-serif;font-weight:600;font-size:.875rem;
  line-height:1.25rem;color:#1e2630;white-space:nowrap;text-overflow:ellipsis}
.prize-card__meta{font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:#1e2630}

/* 规则卡（源码原值） */
.rules-card{min-height:11.25rem;margin:.375rem 1rem 1.3125rem;padding:.625rem;background-color:#fff;
  border:.0625rem solid rgb(243,243,243);border-radius:.5rem;box-sizing:border-box}
.rule-content{font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.125rem;
  color:rgba(30,38,48,.5)}
.rule-content :deep(p),.rule-content :deep(div),.rule-content :deep(span){
  font-family:regular,sans-serif !important;font-weight:400 !important;font-size:.75rem !important;
  line-height:1.125rem !important;color:rgba(30,38,48,.5) !important}

/* 结果弹层（源码原值） */
.result-popup{width:21.4375rem;height:31.25rem;margin-top:-1.9375rem;position:relative}
.result-popup__brand{width:21.4375rem;height:6.3125rem;position:relative;background-color:#004cff;
  border-radius:.625rem .625rem 0 0;box-sizing:border-box}
.result-popup__brand-logo{width:8.8125rem;height:.875rem;position:absolute;top:1.0625rem;left:1.375rem;
  object-fit:contain}
.result-popup__brand-name{width:5.75rem;height:2.25rem;position:absolute;top:2.125rem;left:1.375rem;
  font-family:ttf-HYX,serif;font-weight:400;font-size:1.5rem;line-height:2.125rem;color:#fff;white-space:nowrap}
.result-popup__brand-mascot{width:4rem;height:4.125rem;position:absolute;top:.3125rem;right:1.0625rem;
  object-fit:contain}
.result-popup__body{width:21.4375rem;height:25.9375rem;position:absolute;left:0;bottom:0;z-index:1;
  background-color:#fff;border-radius:.5rem;box-shadow:0 .3125rem .625rem .0625rem rgba(0,0,0,.05);
  box-sizing:border-box}
.result-popup__title{width:7.625rem;height:3.0625rem;margin:.5rem auto 0;font-family:ttf-HYX,serif;
  font-weight:400;font-size:2rem;line-height:2rem;color:#000;text-align:center;white-space:nowrap}
.result-popup__complete{width:18.9375rem;height:3.375rem;position:absolute;left:1.25rem;bottom:.875rem;cursor:pointer}
.result-popup__complete-bg{display:block;width:18.9375rem;height:3.375rem}
.result-popup__complete-text{position:absolute;top:1rem;left:0;width:18.9375rem;height:1.375rem;
  font-family:semibold,sans-serif;font-weight:600;font-size:1rem;line-height:1rem;color:#fff;text-align:center}
.result-prize{display:flex;flex-direction:column;align-items:center;width:9.875rem;height:16.6875rem;
  margin:.75rem auto 0}
.result-prize--side{width:7.625rem;height:12.8125rem;margin-top:1.875rem}
.result-prize--side .result-prize__image{width:7.625rem;height:10.1875rem}
.result-prize--side .result-prize__name{width:4.875rem;height:.875rem;margin-top:.5rem;font-size:.625rem;
  line-height:.875rem}
.result-prize--side .result-prize__quantity{width:7.625rem;height:.875rem;margin-top:.375rem;font-size:.625rem;
  line-height:.875rem}
.result-prize__image{display:block;width:9.875rem;height:13.1875rem;flex-shrink:0;border-radius:.5rem;
  background-color:#f5f8fb;object-fit:cover}
.result-prize__name{width:9.875rem;height:1.25rem;margin-top:.625rem;overflow:hidden;font-family:semibold,sans-serif;
  font-weight:600;font-size:.875rem;line-height:1.25rem;color:#1e2630;text-align:center;white-space:nowrap;
  text-overflow:ellipsis}
.result-prize__quantity{width:9.875rem;height:1.25rem;margin-top:.375rem;font-family:semibold,sans-serif;
  font-weight:600;font-size:.875rem;line-height:1.25rem;color:#1e2630;text-align:center}
.result-carousel{width:21.4375rem;height:16.6875rem;margin-top:.75rem;overflow-x:auto;display:flex;
  scroll-snap-type:x mandatory;scrollbar-width:none}
.result-carousel::-webkit-scrollbar{display:none}
.result-carousel__slide{width:9.875rem;flex-shrink:0;display:flex;justify-content:center;scroll-snap-align:center}
.result-prize{transition:width .25s,height .25s,margin .25s}
</style>

<style>
/* ===== 原站 w-popup 入场动画（zoomIn 0.3s ease-in，scale .2→1） ===== */
@keyframes lottery-zoom-in{0%{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
.van-popup--round{animation:lottery-zoom-in .3s ease-in}
</style>
