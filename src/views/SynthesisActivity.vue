<template>
  <div class="w-container">
    <!-- 顶部导航（源码 Al 默认 header：M navbar，背景=hero 图，number-safe-back 返回键） -->
    <div class="xh-navbar-inner" :style="{ backgroundImage: `url(/img/synthesis/upgrade-activity-hero.png)` }">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <div class="synthesis-activity">
      <!-- 标题区（覆盖在 hero 背景上） -->
      <div class="synthesis-activity__intro">
        <div class="synthesis-activity__title">合成活动</div>
        <div class="synthesis-activity__subtitle">参与合成，解锁专属数字藏品</div>
      </div>

      <!-- tabs（源码 w-tabs：gap 70rpx，line 56×6rpx #184aef） -->
      <div class="synthesis-activity__tabs">
        <div class="synthesis-tabs">
          <div class="inner">
            <div v-for="t in tabsList" :key="t.value" class="item"
              :class="{ active: activeType === t.value }" @click="switchTab(t.value)">{{ t.label }}</div>
            <div class="line" :style="{ left: lineLeft + 'px' }"></div>
          </div>
        </div>
      </div>

      <!-- 活动列表（真实接口 /synthesis/themeinfo → data.play） -->
      <div class="synthesis-activity__list-wrap">
        <div class="synthesis-activity__list">
          <div v-for="a in list" :key="a.id" class="activity-card" @click="onActivity(a)">
            <img class="activity-card__image" :src="imgUrl(a.image)" alt="">
            <div class="activity-card__content">
              <div class="activity-card__status" :class="`activity-card__status--${statusOf(a).className}`">
                <img class="activity-card__status-icon" :class="`activity-card__status-icon--${statusOf(a).className}`"
                  :src="statusOf(a).icon" alt="">
                <text>{{ statusOf(a).text }}</text>
              </div>
              <div class="activity-card__name">{{ a.title }}</div>
              <div class="activity-card__time">{{ fmt(a.real_start_time) }} 至 {{ fmt(a.real_end_time) }}</div>
            </div>
          </div>

          <!-- 空态（源码 P 组件：empty-image draw-code-empty.png + 暂无活动） -->
          <div v-if="!loading && !list.length" class="empty synthesis-activity__empty">
            <img class="empty__image" src="/img/common/draw-code-empty.png" alt="">
            <text class="empty-text">暂无活动</text>
          </div>
        </div>
      </div>
    </div>

    <!-- 通道选择弹窗（源码 material-popup：点活动→material 接口→列通道→参与合成） -->
    <van-popup v-model:show="showPop" position="bottom" :style="{ borderRadius: '1.5rem 1.5rem 0 0' }">
      <div class="material-popup">
        <img class="material-popup__close" src="/img/synthesis/scheme-detail-picker-close.png" alt="关闭" @click="showPop = false">
        <img class="material-popup__image" :src="imgUrl(popActivityImage)" alt="">
        <div class="material-popup__activity-name">{{ popActivityTitle }}</div>
        <div class="material-popup__list">
          <div v-for="(m, i) in materialsList" :key="`${m.play_id}-${m.grp}`" class="material-popup__item" @click="joinSynthesis(m)">
            <div class="material-popup__name">{{ channelName(i) }}</div>
            <div class="material-popup__button-wrap">
              <div class="material-popup__button">参与合成</div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 合成活动 · pages/synthesis/activity/index（组件 Ei，scope data-v-1a6020a8）
 * 真实接口（均 POST JSON + token header）：
 *   /synthesis/themeinfo  {thm:1,type:2|1}  → data.play[]（本账号实测为空）
 *   /synthesis/material   {play_id,classify} → data[]（通道列表）
 * 状态：0 未开始 upcoming / 1 进行中 active / 2 已结束 ended
 * code 3003 → 直接跳详情；4003 → toast「您未获得合成资格」
 * 默认走 mock 数据（src/mock/synthesis.js，两件藏品合成一件）；
 * 带 ?real=1 时改走上述真实接口。
 */
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Popup as VanPopup, showToast, showLoadingToast, closeToast } from 'vant'
import { themeinfo as mockThemeinfo, material as mockMaterial, PLAY_ID } from '../mock/synthesis'

const router = useRouter()
const route = useRoute()
// 默认用 mock 数据；带 ?real=1 时才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/') ? p : IMG + p) : '')
const token = ref('')

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}

const tabsList = [
  { label: '限时活动', value: 2 },
  { label: '常驻活动', value: 1 }
]
const activeType = ref(2)
const list = ref([])
const loading = ref(true)
let seq = 0

const STATUS = {
  0: { text: '未开始', className: 'upcoming', icon: '/img/icon/synthesis-status-upcoming.png' },
  1: { text: '进行中', className: 'active', icon: '/img/icon/synthesis-status-active.png' },
  2: { text: '已结束', className: 'ended', icon: '/img/icon/synthesis-status-upcoming.png' }
}
const statusOf = (e) => {
  if (Number(e.stock) === 0) return STATUS[2]
  const now = Date.now()
  const st = Number(e.real_start_time) * (String(e.real_start_time).length === 10 ? 1000 : 1)
  const et = Number(e.real_end_time) * (String(e.real_end_time).length === 10 ? 1000 : 1)
  const p = now < st ? 0 : now > et ? 2 : 1
  return STATUS[p] || STATUS[2]
}

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

const load = async () => {
  const cur = ++seq
  loading.value = true
  if (useMock.value) {
    // mock：限时/常驻都展示同一场「两件藏品合成」活动
    list.value = mockThemeinfo.play.map((x) => ({ ...x, play_id: x.play_id || x.id }))
    loading.value = false
    return
  }
  try {
    const r = await fetch(`${API}/synthesis/themeinfo`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ thm: 1, type: activeType.value })
    }).then((x) => x.json())
    if (cur !== seq) return
    const play = Array.isArray(r.data?.play) ? r.data.play : []
    list.value = play.map((x) => ({ ...x, play_id: x.play_id || x.id }))
  } catch (e) {
    if (cur === seq) list.value = []
  } finally {
    if (cur === seq) loading.value = false
  }
}

const switchTab = async (v) => {
  if (activeType.value === v) return
  activeType.value = v
  list.value = []
  await nextTick()
  updateLine()
}
const updateLine = () => {
  const el = document.querySelector('.synthesis-tabs .item.active')
  if (el) lineLeft.value = el.offsetLeft + el.offsetWidth / 2
}
const lineLeft = ref(0)

// 源码时间格式 yyyy.mm.dd hh:MM
const fmt = (ts) => {
  const d = new Date(/^\d{10}$/.test(String(ts)) ? Number(ts) * 1000 : Number(ts))
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
const channelName = (i) => `通道${['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][i] || i + 1}`

// 点击活动：进行中且有库存→material 接口→弹通道；3003 直接跳详情
const showPop = ref(false)
const materialsList = ref([])
const popActivityImage = ref('')
const popActivityTitle = ref('')
const currentClassify = ref('regular')
const onActivity = async (e) => {
  if (Number(e.stock) === 0 || statusOf(e).className !== 'active') return
  showLoadingToast({ message: '加载中', forbidClick: true, duration: 0 })
  try {
    let r
    if (useMock.value) {
      r = { code: 1, data: mockMaterial.filter((m) => String(m.play_id) === String(e.play_id || e.id)) }
    } else {
      r = await fetch(`${API}/synthesis/material`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ play_id: e.play_id || e.id, classify: e.classify })
      }).then((x) => x.json())
    }
    const arr = Array.isArray(r.data) ? r.data : []
    if (String(r.code) === '3003') {
      goDetail({ play_id: e.play_id || e.id, classify: e.classify, grp: '' })
      return
    }
    if (arr.length) {
      materialsList.value = arr
      popActivityImage.value = e.image
      popActivityTitle.value = e.title
      currentClassify.value = e.classify || 'regular'
      showPop.value = true
    }
  } catch (err) {
    if (String(err?.code) === '4003') showToast({ message: '您未获得合成资格', icon: 'none' })
  } finally {
    closeToast()
  }
}
const joinSynthesis = (m) => {
  showPop.value = false
  goDetail({ play_id: m.play_id, classify: currentClassify.value, grp: m.grp || '' })
}
const goDetail = (q) => {
  router.push({ path: '/pages/synthesis/schemeDetails', query: {
    play_id: q.play_id, classify: q.classify || 'regular', grp: q.grp || ''
  } })
}

watch(activeType, () => { load() })
onMounted(async () => { await ensureToken(); updateLine(); load() })
</script>

<style scoped>
/* ===== w-container 页面壳（源码 Al：bg-color + bg-image 750rpx auto 铺顶） ===== */
.w-container{display:flex;flex-direction:column;min-height:100vh;overflow:hidden;background-color:#f4f7fc;
  background-image:url(/img/synthesis/upgrade-activity-hero.png);background-size:100% auto;background-repeat:no-repeat;background-position:top}

/* 顶部导航 */
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem;background-size:100% auto;background-repeat:no-repeat;background-position:top}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}

/* ===== 主体（源码 pages/synthesis/activity/index.css 原值） ===== */
.synthesis-activity{display:flex;box-sizing:border-box;height:calc(100vh - 2.75rem);flex-direction:column;
  padding-top:1.75rem;overflow:hidden}
.synthesis-activity__intro{margin-left:1.125rem}
.synthesis-activity__title{width:9.0625rem;height:3.625rem;color:#000;font-family:ttf-HYX,serif;font-size:2.375rem;
  font-weight:400;line-height:3.625rem;white-space:nowrap}
.synthesis-activity__subtitle{width:9.75rem;height:1.0625rem;color:rgba(20,21,26,.5);font-family:regular,sans-serif;
  font-size:.75rem;font-weight:400;line-height:1.0625rem;white-space:nowrap}
.synthesis-activity__tabs{box-sizing:border-box;height:1.875rem;margin-top:5.25rem;padding-left:1rem;
  border-bottom:.0625rem solid rgba(0,0,0,.05);flex-shrink:0}

.synthesis-tabs{display:flex;align-items:flex-end;height:1.8125rem}
.synthesis-tabs .inner{display:flex;width:max-content;align-items:flex-end;position:relative}
.synthesis-tabs .item{flex-shrink:0;color:rgba(30,38,48,.5);font-family:semibold,sans-serif;font-size:1.4rem;
  font-weight:600;line-height:1.8125rem;cursor:pointer}
.synthesis-tabs .item.active{color:#1e2630}
.synthesis-tabs .item+.item{margin-left:3.5rem}
.synthesis-tabs .line{position:absolute;bottom:0;width:2.8rem;height:.1875rem;margin-left:-1.4rem;
  background:#184aef;border-radius:.125rem;transition:left .25s ease}

.synthesis-activity__list-wrap{height:0;min-height:0;margin-top:.9375rem;overflow:hidden;flex:1 1 auto;overflow-y:auto}
.synthesis-activity__list{display:flex;box-sizing:border-box;min-height:100%;flex-direction:column;gap:.625rem;padding:0 1rem 2rem}

.activity-card{display:flex;box-sizing:border-box;width:21.4375rem;height:6.5rem;padding:.4375rem;overflow:hidden;
  background:#fff;border:.06349rem solid rgb(235,235,235);border-radius:.5rem;cursor:pointer}
.activity-card:active{opacity:.88}
.activity-card__image{width:5.5rem;height:5.5rem;border-radius:.375rem;flex-shrink:0;object-fit:cover}
.activity-card__content{min-width:0;margin-left:.8125rem;padding-top:.625rem;flex:1}
.activity-card__status{display:flex;width:3.0625rem;height:1rem;align-items:center;justify-content:center;gap:.125rem;
  color:#fff;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;border-radius:.5rem}
.activity-card__status--active{background:#184aef}
.activity-card__status--upcoming{background:#1e2630}
.activity-card__status--ended{background:#b1b1b1}
.activity-card__status-icon{display:block;width:.5rem;height:.5rem;flex-shrink:0}
.activity-card__status-icon--active{height:.625rem}
.activity-card__name{width:13rem;margin-top:.5rem;overflow:hidden;color:#1e2630;font-family:semibold,sans-serif;
  font-size:.875rem;font-weight:600;line-height:1.25rem;text-overflow:ellipsis;white-space:nowrap}
.activity-card__time{width:13rem;margin-top:.4375rem;overflow:hidden;color:rgba(30,38,48,.5);
  font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem;text-overflow:ellipsis;white-space:nowrap}

/* 空态 */
.empty{display:flex;align-items:center;flex-direction:column}
.synthesis-activity__empty{margin-top:4.6875rem}
.synthesis-activity__empty .empty__image{width:5.5625rem;height:6.4375rem;object-fit:contain}
.synthesis-activity__empty .empty-text{margin-top:.5625rem;color:#1e2630;font-family:regular,sans-serif;
  font-size:.6875rem;font-weight:400;line-height:1rem;text-align:center}

/* 通道弹窗（源码 material-popup） */
.material-popup{position:relative;box-sizing:border-box;width:23.4375rem;max-height:28.875rem;padding:1.25rem 1rem 2rem;
  overflow-x:hidden;overflow-y:auto;background:#fff;border-radius:1.5rem 1.5rem 0 0}
.material-popup__close{position:absolute;top:1.25rem;right:1rem;width:.8125rem;height:.8125rem;cursor:pointer}
.material-popup__image{display:block;width:5.25rem;height:5.25rem;margin:0 auto;border:.0625rem solid rgb(0,0,0);border-radius:.75rem;object-fit:cover}
.material-popup__activity-name{margin-top:.625rem;overflow:hidden;color:#14151a;font-family:semibold,sans-serif;font-size:.875rem;
  font-weight:600;line-height:1.25rem;text-align:center;text-overflow:ellipsis;white-space:nowrap}
.material-popup__list{display:flex;width:100%;margin-top:1rem;flex-direction:column;gap:.5rem}
.material-popup__item{display:flex;box-sizing:border-box;width:100%;height:3.375rem;align-items:center;justify-content:space-between;
  padding:.5625rem .625rem;background:#fff;border:.0625rem solid rgb(235,235,235);border-radius:.5rem;cursor:pointer}
.material-popup__name{min-width:0;flex:1;overflow:hidden;color:#1e2630;font-family:semibold,sans-serif;font-size:.875rem;
  font-weight:600;line-height:1.25rem;text-overflow:ellipsis;white-space:nowrap}
.material-popup__button-wrap{width:5.375rem;height:2.25rem;margin-left:.625rem;flex-shrink:0}
.material-popup__button{display:flex;width:100%;height:2.25rem;align-items:center;justify-content:center;color:#fff;
  font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:2.25rem;background:#184aef;border-radius:.625rem}
</style>
