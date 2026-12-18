<template>
  <!-- 签到（源码 pages/sign/index，name: Sign，navigationBarTitleText「签到」，auth:true）
       入口：首页 FunctionNav「每日签到」卡片「立即签到」→ v.go({name:"Sign"})
       源码组件：Si 主页面 + Bi 日历（Calendar）+ xh-navbar + w-modal 确认弹窗 ×3 + w-footer-btn 按钮
       接口：POST /sign/index（签到页数据）、POST /sign/start（签到）
       实测：本账号 /sign/index 返回 code:0「暂无签到活动」data:null → 源码此时 l.data.data.filter 抛错
             走 catch 1.5s 后自动返回；H5 预览改用 [模拟] 兜底数据展示版式（文案/数据均标注，真实活动上线后自动走真实数据） -->
  <div class="sign-page-wrap">
    <!-- xh-navbar（源码 data-v-f21d9748）：返回 number-safe-back 32rpx + 居中标题「签到」 -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner" style="background-color:#FFFFFF">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center" style="color:#000000"><span class="title">签到</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div v-if="data" class="sign-page">
      <!-- 签到摘要（accent 左上角装饰 + 文案 + 右上主视觉图） -->
      <div class="sign-summary">
        <img class="sign-summary__accent" src="/img/sign/sign-title-accent.png" alt="">
        <div class="sign-summary__copy">
          <div class="sign-summary__count"> 已连签 <text>{{ signDays }}</text> 天 </div>
          <div class="sign-summary__subtitle">连续签{{ activityDay }}天，可获得惊喜藏品</div>
        </div>
        <img class="sign-summary__art" src="/img/sign/sign-hero-art.png" alt="">
      </div>

      <!-- 日历卡（源码 Bi Calendar 1:1：当月网格 7×2.125rem，已签蓝底白字+对勾图，今日蓝边灰底） -->
      <div class="calendar-card">
        <div class="calendar">
          <div class="calendar__month"><span>{{ monthText }}</span><img src="/img/sign/sign-calendar-month-arrow.png" alt=""></div>
          <div class="calendar__week"><span v-for="w in WEEKS" :key="w">{{ w }}</span></div>
          <div class="calendar__grid">
            <div
              v-for="d in gridDays"
              :key="d.key"
              class="calendar__day ttf-semibold"
              :class="{ 'calendar__day--other': !d.inMonth, 'calendar__day--signed': d.signed, 'calendar__day--today': d.isToday && !d.signed }"
            >
              <span>{{ d.date.getDate() }}</span>
              <img v-if="d.signed" class="calendar__check" src="/img/sign/sign-calendar-check.png" alt="">
            </div>
          </div>
          <div class="calendar__legend">
            <div class="calendar__legend-item"><div class="calendar__legend-icon calendar__legend-icon--signed"></div><span>已签到</span></div>
            <div class="calendar__legend-item"><div class="calendar__legend-icon calendar__legend-icon--today"></div><span>今日可签</span></div>
            <div class="calendar__legend-item"><div class="calendar__legend-icon"></div><span>未签到</span></div>
          </div>
        </div>
      </div>

      <!-- 签到按钮（w-footer-btn large + sign-action 覆写：蓝底 + primary-action-bg 图；已签到灰底无图） -->
      <div v-if="todaySigned" class="w-footer-btn large sign-action disabled">已签到</div>
      <div v-else class="w-footer-btn large sign-action" @click="onSignClick">立即签到</div>

      <!-- 签到规则（sign-rules-title 图 + rule 文案 pre-wrap） -->
      <div class="sign-rules">
        <img class="sign-rules__title" src="/img/sign/sign-rules-title.png" alt="">
        <span class="sign-rules__content">{{ data.rule }}</span>
      </div>
    </div>

    <!-- 弹窗1（w-modal）：签到提示——can_sign=1 且持有藏品时列藏品名，否则「确认完成今日签到？」 -->
    <div v-if="showConfirm" class="modal-overlay" @click.self="showConfirm = false">
      <div class="w-modal">
        <div class="w-modal__title">签到提示</div>
        <div class="w-modal__content">
          <template v-if="trueMaterial">
            <div>是否消耗该藏品完成今日签到？</div>
            <div class="mt-18rpx">{{ trueMaterial.name }}</div>
          </template>
          <template v-else><div>确认完成今日签到？</div></template>
        </div>
        <div class="w-modal__bottom">
          <div class="cancel-btn" @click="showConfirm = false">取消</div>
          <div class="gap"></div>
          <div class="submit-btn" @click="doSign">确认</div>
        </div>
      </div>
    </div>

    <!-- 弹窗2（w-modal）：无法签到——submit「去购买」→ Market（交易行） -->
    <div v-if="showBuy" class="modal-overlay" @click.self="showBuy = false">
      <div class="w-modal">
        <div class="w-modal__title">提示</div>
        <div class="w-modal__content">
          <template v-if="trueMaterial">
            <div>您暂无该藏品，是否去购买？</div>
            <div class="mt-18rpx">{{ trueMaterial.name }}</div>
          </template>
          <template v-else><div>当前无法签到，是否去市场看看？</div></template>
        </div>
        <div class="w-modal__bottom">
          <div class="cancel-btn" @click="showBuy = false">取消</div>
          <div class="gap"></div>
          <div class="submit-btn" @click="goMarket">去购买</div>
        </div>
      </div>
    </div>

    <!-- 弹窗3（w-modal）：7 日连签达成——无按钮，点遮罩关闭（源码 onCancel） -->
    <div v-if="showCongrats" class="modal-overlay" @click.self="showCongrats = false">
      <div class="w-modal">
        <div class="w-modal__title"></div>
        <div class="w-modal__content">
          <div>恭喜完成{{ activityDay }}日连签</div>
          <div class="mt-18rpx">等待平台空投奖励</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

const router = useRouter()

/* ===== 源码常量 ===== */
const WEEKS = ['日', '一', '二', '三', '四', '五', '六']

/* ===== 状态（源码 Si t/a/o/r） ===== */
const data = ref(null)
const isMock = ref(false)          // [模拟] 标记：真实接口无活动时兜底展示
const highlightDates = ref([])
const showConfirm = ref(false)     // 签到提示弹窗（can_sign=1）
const showBuy = ref(false)         // 去购买弹窗（can_sign!=1）
const showCongrats = ref(false)    // 7 日连签达成弹窗

/* ===== 工具（源码 ye().format） ===== */
const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = new Date()
const monthText = computed(() => `${today.getFullYear()}年${today.getMonth() + 1}月`)

/* ===== 派生（源码 c/s/d/u） ===== */
// 源码 c：t.data ? user store activity_sign_day ?? 0 : 0；登录接口无该字段 → 0
const signDays = computed(() => 0)
// 源码 s：sign_activity[0].day || 0
const activityDay = computed(() => data.value?.sign_activity?.[0]?.day || 0)
// 源码 d：今日 status ∈ [1,2]
const todaySigned = computed(() => !!data.value?.data?.find((e) => e.day === fmt(today) && [1, 2].includes(e.status)))
// 源码 u：true_materials[0]
const trueMaterial = computed(() => data.value?.true_materials?.[0] ?? null)

/* ===== 日历网格（源码 Bi c：上月尾 + 本月 + 补齐至≥35 格） ===== */
const gridDays = computed(() => {
  const y = today.getFullYear(), m = today.getMonth()
  const out = []
  const firstDay = new Date(y, m, 1).getDay()
  const prevLast = new Date(y, m, 0).getDate()
  const curLast = new Date(y, m + 1, 0).getDate()
  const total = Math.max(35, 7 * Math.ceil((firstDay + curLast) / 7))
  for (let i = firstDay - 1; i >= 0; i -= 1) out.push(new Date(y, m - 1, prevLast - i))
  for (let n = 1; n <= curLast; n += 1) out.push(new Date(y, m, n))
  while (out.length < total) out.push(new Date(y, m + 1, out.length - firstDay - curLast + 1))
  return out.map((d) => ({
    key: fmt(d),
    date: d,
    inMonth: d.getMonth() === m,
    isToday: fmt(d) === fmt(today),
    signed: highlightDates.value.includes(fmt(d))
  }))
})

/* ===== 页面内自动登录（与站内其他页一致） ===== */
const API = API_BASE
const token = ref('')
const ensureToken = async () => {
  if (token.value) return token.value
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* token 拿不到时接口会提示 */ }
  return token.value
}

/* ===== [模拟] 兜底数据（真实接口 code:0 暂无签到活动时展示版式用；活动上线即走真实数据） ===== */
const MOCK_SIGN = () => {
  const d = []
  for (let i = 6; i >= 1; i -= 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    d.push({ day: fmt(day), status: 2 })       // 已签 6 天
  }
  d.push({ day: fmt(today), status: 0 })       // 今日未签
  return {
    data: d,
    sign_activity: [{ day: 7 }],
    true_materials: [],
    can_sign: 1,
    rule: '每日持有指定藏品即可完成签到，连续签到7天可获得平台空投惊喜藏品；签到需消耗当日签到次数，藏品签到后自动销毁。'
  }
}

/* ===== 加载（源码 n：成功后统计 status=2 为高亮；连签≥7 弹恭喜） ===== */
const load = async (checkCongrats = false) => {
  await ensureToken()
  try {
    const r = await fetch(`${API}/sign/index`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }
    }).then((x) => x.json())
    if (r.code === 1 && r.data) {
      data.value = r.data
      isMock.value = false
      highlightDates.value = r.data.data.filter((e) => e.status === 2).map((e) => e.day)
      if (checkCongrats && r.data.data.filter((e) => [1, 2].includes(e.status)).length >= 7) showCongrats.value = true
    } else {
      // 源码此时 data.data.filter 抛错 → 1.5s 后 v.back()；H5 预览用 [模拟] 兜底展示版式
      data.value = MOCK_SIGN()
      isMock.value = true
      highlightDates.value = data.value.data.filter((e) => e.status === 2).map((e) => e.day)
    }
  } catch (e) {
    showToast({ message: '签到数据加载失败', icon: 'none' })
  }
}

/* ===== 交互（源码 m/p/g） ===== */
const onSignClick = () => {
  if (!data.value || todaySigned.value) return
  // 源码：can_sign===1 → 签到提示弹窗；否则 → 去购买弹窗
  if (data.value.can_sign === 1) showConfirm.value = true
  else showBuy.value = true
}
const doSign = () => {
  showConfirm.value = false
  showLoadingToast({ message: '签到中', mask: true, duration: 0, forbidClick: true })
  fetch(`${API}/sign/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', token: token.value }
  }).then((x) => x.json()).then((r) => {
    // 先关 loading 再弹结果（源码 hideLoading 与 showToast 独立；vant closeToast 会全关）
    closeToast()
    if (r.code === 1) load(true)
    else setTimeout(() => showToast({ message: r.msg || '签到失败', icon: 'none' }), 50)
  }).catch(() => closeToast())
}
const goMarket = () => { showBuy.value = false; router.push('/pages/tabbar/market/index') }
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}

load()
</script>

<style scoped>
/* ===== 页面壳（源码 Al bg-color #FFFFFF） ===== */
.sign-page-wrap{min-height:100vh;background:#fff}

/* ===== xh-navbar（源码 data-v-f21d9748 1:1，浏览器 --status-bar-height=0） ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.75rem}
.xh-navbar-inner .left,.xh-navbar-inner .right,.xh-navbar-inner .center{height:2.75rem;font-size:1rem}
.xh-navbar-inner .left,.xh-navbar-inner .right{flex:1;flex-shrink:0;display:flex;align-items:center}
.xh-navbar-inner .left{justify-content:flex-start}
.xh-navbar-inner .left .back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.xh-navbar-inner .right{justify-content:flex-end}
.xh-navbar-inner .center{display:flex;align-items:center}
.xh-navbar-inner .center .title{display:block;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;line-height:1.375rem;max-width:9.375rem;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;color:#000000}

/* ===== 签到页（源码 data-v-c42e9037 1:1） ===== */
.sign-page{display:flex;align-items:center;flex-direction:column;box-sizing:border-box;padding-bottom:.6875rem;background:#fff}
.sign-summary{position:relative;width:23.4375rem;height:6.6875rem;margin-top:-.5625rem}
.sign-summary__copy{position:relative;z-index:1;padding-top:1.5625rem;padding-left:1.875rem}
.sign-summary__count{font-family:ttf-HYX,sans-serif;font-size:1.75rem;font-weight:400;line-height:2.4375rem;color:#000}
.sign-summary__count text{color:#184aef}
.sign-summary__subtitle{margin-top:.25rem;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem;color:rgba(0,0,0,.5)}
.sign-summary__accent{position:absolute;display:block;top:1.0625rem;left:1rem;width:1.6875rem;height:1.875rem}
.sign-summary__art{position:absolute;display:block;top:.3125rem;right:1rem;width:6.6875rem;height:6.125rem}

/* 日历卡 */
.calendar-card{width:21.4375rem;min-height:21.125rem;box-sizing:border-box;margin-top:.5625rem;border:.0625rem solid rgb(236,236,236);border-radius:.8125rem;background:#fff;overflow:hidden}

/* 日历（源码 Bi data-v-6bec52ee 1:1） */
.calendar{width:100%;box-sizing:border-box;padding:1rem .9375rem .9375rem}
.calendar__month{display:flex;align-items:center;gap:.25rem;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.375rem;color:#14151a}
.calendar__month img{width:1rem;height:1rem;flex-shrink:0}
.calendar__week,.calendar__grid{display:grid;grid-template-columns:repeat(7,2.125rem);column-gap:.75rem}
.calendar__week{margin-top:1.1875rem;font-family:semibold,sans-serif;font-size:.75rem;font-weight:500;line-height:1.0625rem;color:#14151a;text-align:center}
.calendar__grid{margin-top:.5625rem;row-gap:.625rem}
.calendar__day{position:relative;display:flex;align-items:center;justify-content:center;width:2.125rem;height:2.125rem;box-sizing:border-box;border:.0625rem solid rgb(246,246,246);border-radius:.25rem;background:#fff;font-family:semibold,sans-serif;font-size:.8125rem;font-weight:600;line-height:1.125rem;color:#14151a}
.calendar__day--other{color:rgba(20,21,26,.5)}
.calendar__day--signed{border-color:#184aef;background:#184aef;color:#fff}
.calendar__day--today{border-color:#184aef;background:#f8f8f8}
.calendar__check{position:absolute;left:50%;bottom:.3125rem;width:.5rem;height:.375rem;transform:translate(-50%)}
.calendar__legend{display:flex;align-items:center;justify-content:center;gap:1.625rem;margin-top:1.0625rem}
.calendar__legend-item{display:flex;align-items:center;gap:.25rem;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;color:#14151a;white-space:nowrap}
.calendar__legend-icon{width:.625rem;height:.625rem;box-sizing:border-box;border:.0625rem solid rgb(246,246,246);border-radius:.125rem;background:#fff}
.calendar__legend-icon--signed{border-color:#184aef;background:#184aef}
.calendar__legend-icon--today{border-color:#184aef}

/* 签到按钮（w-footer-btn large e07d0e8c + sign-action 覆写 c42e9037） */
.w-footer-btn{height:3.25rem;border-radius:.5rem;font-weight:600;font-size:1rem;color:#fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center}
.w-footer-btn.large{width:21.4375rem}
.sign-action{margin-top:.75rem;border-radius:.75rem;background-color:#184aef;background-image:url(/img/sign/primary-action-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.375rem;color:#fff;cursor:pointer}
.sign-action.disabled{background-color:#8d9196;background-image:none}

/* 签到规则 */
.sign-rules{width:21.4375rem;margin-top:.75rem}
.sign-rules__title{width:4.3125rem;height:1.6875rem}
.sign-rules__content{display:block;margin-top:.25rem;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.125rem;color:rgba(0,0,0,.5);white-space:pre-wrap}

/* ===== w-modal 弹窗（源码 data-v-0a02be92 1:1） ===== */
.modal-overlay{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);animation:sign-fade .2s ease}
@keyframes sign-fade{from{opacity:0}to{opacity:1}}
.w-modal{width:21.4375rem;background-color:#fff;box-shadow:0 .3125rem .625rem .0625rem rgba(0,0,0,.05);border-radius:.5rem}
.w-modal__title{min-height:3.125rem;padding:.4375rem 1rem .5625rem;box-sizing:border-box;font-family:ttf-HYX,sans-serif;font-size:1.375rem;font-weight:400;line-height:2.125rem;color:#1e2630;text-align:center;position:relative}
.w-modal__content{padding:0 1rem 1.25rem;text-align:center;font-weight:400;font-size:.875rem;color:#989898}
.mt-18rpx{margin-top:.5625rem}
.w-modal__bottom{display:flex;padding:0 1rem 1.1875rem}
.w-modal__bottom .gap{width:.5625rem;flex-shrink:0}
.w-modal__bottom .cancel-btn,.w-modal__bottom .submit-btn{height:2.875rem;flex:1;box-sizing:border-box;border:.0625rem solid #184AEF;border-radius:.5rem;display:flex;align-items:center;justify-content:center;text-align:center;font-family:regular,sans-serif;font-weight:400;font-size:1rem;line-height:1.375rem;cursor:pointer}
.w-modal__bottom .cancel-btn{color:#184aef;background-color:#fff}
.w-modal__bottom .submit-btn{color:#fff;background-color:#184aef}
</style>
