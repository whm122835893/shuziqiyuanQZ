<template>
  <div class="jc-page">
    <!-- 顶部导航 -->
    <div class="navbar">
      <img class="navbar__back" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      <span class="navbar__title">数字起源·潮仓</span>
    </div>

    <div class="jc-body" v-if="!loading">
      <!-- 活动卡 -->
      <div class="card activity-card">
        <div class="activity-card__head">
          <img class="activity-card__image" :src="imgUrl(detail.image)" alt="">
          <div class="activity-card__meta">
            <div class="activity-card__title">{{ detail.title }}</div>
            <div class="activity-card__period">{{ detail.start_time_text }} 至 {{ detail.end_time_text }}</div>
          </div>
        </div>
        <div class="activity-card__desc">{{ detail.description }}</div>
      </div>

      <!-- 我的寄存 -->
      <div class="section-title">我的寄存</div>
      <div class="card pledge-card">
        <div class="pledge-card__label">当前已寄存资产数量</div>
        <div class="pledge-card__count"><b>{{ detail.my_pledge_count }}</b><span>个</span></div>
        <div class="pledge-card__divider"></div>
        <div class="pledge-card__row">
          <span class="pledge-card__key">单个资产预估奖励</span>
          <span class="pledge-card__num"><b>{{ detail.reward_per_day?.amount ?? '--' }}</b><i>潮币积分/日</i></span>
        </div>
        <div class="pledge-card__row">
          <span class="pledge-card__key">总预估奖励</span>
          <span class="pledge-card__num"><b>{{ detail.total_reward_per_day?.amount ?? '--' }}</b><i>潮币积分/日</i></span>
        </div>
      </div>

      <!-- 寄存奖励发放说明 -->
      <div class="card reward-note">
        <div class="reward-note__title">寄存奖励发放说明</div>
        <div class="reward-note__content" v-html="detail.reward_detail || ''"></div>
      </div>

      <!-- 如何寄存 -->
      <div class="section-title">如何寄存</div>
      <div class="card steps-card">
        <div class="step" v-for="(s, i) in steps" :key="s.name">
          <div class="step__marker">
            <span class="step__dot">{{ i + 1 }}</span>
            <span class="step__line" v-if="i < steps.length - 1"></span>
          </div>
          <div class="step__body">
            <div class="step__name">{{ s.name }}</div>
            <div class="step__content">{{ s.content }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载中 -->
    <div class="loading-box" v-else>加载中...</div>

    <!-- 底部操作栏 -->
    <div class="jc-footer">
      <template v-if="detail.activity_status == 1">
        <button class="btn btn--plain" @click="lockShow = true">解锁</button>
        <button class="btn btn--primary" @click="jcShow = true">立即寄存</button>
      </template>
      <button class="btn btn--disabled" v-else-if="detail.activity_status == 2" disabled>活动已结束</button>
      <button class="btn btn--disabled" v-else disabled>活动未开始</button>
    </div>

    <!-- 解锁数量输入弹窗 -->
    <div class="mask" v-if="lockShow" @click.self="lockShow = false">
      <div class="pop">
        <div class="pop__title">请输入需要解锁的数量</div>
        <div class="stepper">
          <button class="stepper__btn" @click="buyNum = Math.max(1, buyNum - 1)">−</button>
          <span class="stepper__value">{{ buyNum }}</span>
          <button class="stepper__btn" @click="buyNum = Math.min(20, buyNum + 1)">+</button>
        </div>
        <div class="pop__desc">处于孵化中的{{ detail.title }}暂时无法寄售，若您需要寄售请点击解锁</div>
        <button class="pop__action" @click="lockShow = false; lockTipShow = true">立即解锁</button>
      </div>
    </div>

    <!-- 解锁确认弹窗 -->
    <div class="mask" v-if="lockTipShow" @click.self="lockTipShow = false">
      <div class="pop pop--confirm">
        <div class="confirm-modal__title">确认解锁</div>
        <div class="confirm-modal__body">
          <div class="confirm-modal__hint">你将对以下资产发起解锁流程</div>
          <div class="confirm-modal__asset">
            <img :src="imgUrl(detail.image)" alt="">
            <div class="confirm-modal__asset-meta">
              <div class="confirm-modal__asset-name">{{ detail.title }}</div>
              <div class="confirm-modal__asset-num">x{{ buyNum }}</div>
            </div>
          </div>
          <div class="confirm-modal__text">发起解锁后，资产将立即进入于{{ detail.unlock_hours }}小时等待期，时间结束后系统将自动返还至你的账户。</div>
          <div class="confirm-modal__strong">注意</div>
          <div class="confirm-modal__text">解锁等待期间，你可随时撤销解锁申请。撤销后，资产将立即恢复锁定孵化状态并重新计算龙蛋奖励。解锁中的资产将不再参与奖励计算，如积分累计，激励权益等，具体规则以通道说明为准。</div>
        </div>
        <button class="pop__action" @click="doUnlock">确认解锁</button>
      </div>
    </div>

    <!-- 孵化数量输入弹窗 -->
    <div class="mask" v-if="jcShow" @click.self="jcShow = false">
      <div class="pop">
        <div class="pop__title">请输入需要孵化的数量</div>
        <div class="stepper">
          <button class="stepper__btn" @click="jcNumber = Math.max(1, jcNumber - 1)">−</button>
          <span class="stepper__value">{{ jcNumber }}</span>
          <button class="stepper__btn" @click="jcNumber = Math.min(20, jcNumber + 1)">+</button>
        </div>
        <div class="pop__desc">孵化后您的{{ detail.title }}将锁定{{ detail.unlock_hours }}小时，锁定期结束后方可进入市场进行交易。</div>
        <button class="pop__action" @click="jcShow = false; jcTipShow = true">立即孵化</button>
      </div>
    </div>

    <!-- 孵化确认弹窗 -->
    <div class="mask" v-if="jcTipShow" @click.self="jcTipShow = false">
      <div class="pop pop--confirm">
        <div class="confirm-modal__title">确认孵化</div>
        <div class="confirm-modal__body">
          <div class="confirm-modal__hint">你将孵化以下资产至当前通道，孵化后资产将立即进入锁定状态:</div>
          <div class="confirm-modal__hint">锁定状态:</div>
          <div class="confirm-modal__asset">
            <img :src="imgUrl(detail.image)" alt="">
            <div class="confirm-modal__asset-meta">
              <div class="confirm-modal__asset-name">{{ detail.title }}</div>
              <div class="confirm-modal__asset-num">x{{ jcNumber }}</div>
            </div>
          </div>
          <div class="confirm-modal__text">孵化成功后，你可随时发起解锁操作，系统将在发起解锁后于{{ detail.unlock_hours }}小时自动返还。</div>
          <div class="confirm-modal__strong">注意</div>
          <div class="confirm-modal__text">解锁等待期间，你可随时撤销解锁申请。撤销后，资产将立即恢复锁定孵化状态并重新计算潮币奖励。解锁中的资产将不再参与奖励计算，如积分累计，激励权益等，具体规则以通道说明为准。</div>
        </div>
        <button class="pop__action" @click="doPledge">确认孵化</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'

const router = useRouter()
const route = useRoute()
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}

const API = API_BASE
const CDN = IMG_BASE
const token = ref('')
// 本地素材直出：不再拼原站 CDN
const imgUrl = (p) => (p && String(p).startsWith('/img/') ? String(p) : '/img/common/empty.png')
const isPreview = () => route.query.preview === '1'

const state = reactive({
  loading: true, activityId: '', detail: {},
  lockShow: false, lockTipShow: false, buyNum: 1,
  jcShow: false, jcTipShow: false, jcNumber: 1
})
const loading = ref(true)
const detail = ref({})
const lockShow = ref(false), lockTipShow = ref(false), jcShow = ref(false), jcTipShow = ref(false)
const buyNum = ref(1), jcNumber = ref(1)

const steps = ref([
  { name: '发起寄存', content: '勾选目标资产并确认提交，资产随后转为锁定状态并进入寄存通道' },
  { name: '结算奖励', content: '寄存生效期间，系统按日自动结算并累计"寄存奖励"至您的账户' },
  { name: '解除锁定', content: '' }
])

const loadDetail = async () => {
  state.loading = true; loading.value = true
  if (isPreview()) {
    const d = {
      activity_status: 1,
      image: '/img/collections/collection-b.jpg',
      title: '龙蛋孵化寄存通道',
      start_time_text: '2025.12.01', end_time_text: '2026.12.31',
      description: '将您的资产寄存至潮仓，按日结算潮币积分奖励，随时可申请解锁取回。',
      my_pledge_count: 3,
      reward_per_day: { amount: 12 }, total_reward_per_day: { amount: 36 },
      reward_detail: '寄存奖励将于每日 00:00 自动结算至您的账户，奖励数量以实际寄存资产数量与通道规则为准。',
      unlock_hours: 24
    }
    detail.value = d
    steps.value[2].content = `您可随时申请取回资产，系统将在${d.unlock_hours}倒计时结束后，自动解锁并原路返回`
    state.loading = false; loading.value = false
    return
  }
  try {
    const r = await fetch(`${API}/pledge/activityDetail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ activity_id: state.activityId })
    }).then((x) => x.json())
    const d = r.data || {}
    detail.value = d
    if (d.unlock_hours) steps.value[2].content = `您可随时申请取回资产，系统将在${d.unlock_hours}倒计时结束后，自动解锁并原路返回`
  } catch (e) { /* 活动不存在，detail 空 */ }
  state.loading = false; loading.value = false
}

const doUnlock = async () => {
  if (isPreview()) {
    lockTipShow.value = false
    showToast({ message: '解锁成功' })
    return
  }
  showToast({ message: '解锁中' })
  try {
    await fetch(`${API}/pledge/doUnlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ activity_id: state.activityId, number: buyNum.value })
    }).then((x) => x.json())
    showToast({ message: '解锁成功' })
    lockTipShow.value = false
    setTimeout(loadDetail, 1000)
  } catch (e) { showToast({ message: '操作失败' }) }
}
const doPledge = async () => {
  if (isPreview()) {
    jcTipShow.value = false
    showToast({ message: '孵化成功' })
    return
  }
  showToast({ message: '孵化中' })
  try {
    await fetch(`${API}/pledge/doPledge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ activity_id: state.activityId, number: jcNumber.value })
    }).then((x) => x.json())
    showToast({ message: '孵化成功' })
    jcTipShow.value = false
    setTimeout(loadDetail, 1000)
  } catch (e) { showToast({ message: '操作失败' }) }
}

onMounted(async () => {
  state.activityId = route.query.activity_id || ''
  if (isPreview()) { loadDetail(); return }
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* ignore */ }
  loadDetail()
})
</script>

<style scoped>
.jc-page{min-height:100vh;background:#f5f6f8;padding-bottom:5.5rem;box-sizing:border-box}
.navbar{position:relative;display:flex;align-items:center;justify-content:center;height:2.75rem;background:#fff;border-bottom:.03125rem solid #f0f0f0}
.navbar__back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem;cursor:pointer}
.navbar__title{font-size:.9375rem;font-weight:600;color:#1e2630}
.jc-body{padding:.6875rem 1rem 1rem}
.card{background:#f5f8fb;border-radius:.5rem;padding:.75rem;margin-bottom:.75rem;box-sizing:border-box}
.activity-card__head{display:flex;gap:.5rem}
.activity-card__image{width:3.875rem;height:3.875rem;border-radius:.25rem;object-fit:cover;flex-shrink:0}
.activity-card__meta{min-width:0;flex:1;display:flex;flex-direction:column}
.activity-card__title{font-size:.875rem;font-weight:600;color:#1e2630}
.activity-card__period{display:inline-block;align-self:flex-start;margin-top:.5rem;background:#c61302;color:#fff;font-size:.875rem;padding:.0625rem .25rem;border-radius:.125rem}
.activity-card__desc{margin-top:.625rem;font-size:.6875rem;color:rgba(30,38,48,.3);line-height:1.5}
.section-title{margin:1rem 0 .375rem;font-size:1.125rem;font-weight:600;color:#1e2630}
.pledge-card__label{font-size:.875rem;color:#1e2630;text-align:center}
.pledge-card__count{text-align:center;margin-top:.375rem}
.pledge-card__count b{font-size:2.625rem;font-weight:600;color:#1e2630}
.pledge-card__count span{font-size:.875rem;font-weight:600;color:#000;margin-left:.375rem}
.pledge-card__divider{height:.03125rem;margin:1.25rem 0;border-top:.0625rem dashed rgba(30,38,48,.08)}
.pledge-card__row{display:flex;align-items:center;justify-content:space-between;margin-top:.75rem}
.pledge-card__key{font-size:.6875rem;color:rgba(30,38,48,.3)}
.pledge-card__num{display:flex;align-items:baseline}
.pledge-card__num b{font-size:1.0625rem;font-weight:600;color:#000}
.pledge-card__num i{font-style:normal;font-size:.6875rem;margin-left:.125rem;color:#1e2630}
.reward-note{background:rgba(198,19,2,.06)}
.reward-note__title{font-size:.875rem;font-weight:600;color:#1e2630}
.reward-note__content{margin-top:.375rem;font-size:.6875rem;color:rgba(30,38,48,.3);line-height:1.5}
.steps-card{padding-top:1rem}
.step{display:flex;gap:.5rem}
.step__marker{display:flex;flex-direction:column;align-items:center}
.step__dot{width:1.125rem;height:1.125rem;border-radius:50%;background:#c61302;color:#fff;font-size:.6875rem;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.step__line{width:.03125rem;flex:1;min-height:1.5rem;background:#c61302;opacity:.3;margin:.125rem 0}
.step__body{flex:1;padding-bottom:.9375rem}
.step__name{font-size:.875rem;font-weight:600;color:#1e2630}
.step__content{margin-top:.125rem;font-size:.6875rem;color:rgba(30,38,48,.3);line-height:1.5}
.loading-box{display:flex;align-items:center;justify-content:center;height:60vh;color:rgba(0,0,0,.4);font-size:.875rem}
.jc-footer{position:fixed;left:0;right:0;bottom:0;z-index:10;display:flex;align-items:center;gap:.9375rem;padding:.5625rem 1rem;padding-bottom:calc(.5625rem + env(safe-area-inset-bottom));background:#fff;border-top:.03125rem solid #e6ecf3}
.btn{flex:1;height:2.625rem;border-radius:.5rem;font-size:.875rem;font-weight:600;cursor:pointer}
.btn--plain{background:#fff;border:.03125rem solid #e6ecf3;color:#1e2630}
.btn--primary{background:#c61302;border:0;color:#fff}
.btn--disabled{background:#e5e7eb;border:0;color:#9ca3af;cursor:not-allowed}
.mask{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7)}
.pop{width:21.4375rem;background:#fff;border-radius:.5rem;padding:1.375rem 1.25rem 1.25rem;box-sizing:border-box;display:flex;flex-direction:column;align-items:center}
.pop--confirm{padding:0;overflow:hidden}
.pop__title{font-size:1.125rem;font-weight:600;color:#14151a;text-align:center;margin-bottom:1.875rem}
.stepper{display:flex;align-items:center;gap:1.25rem}
.stepper__btn{width:2.25rem;height:2.25rem;border:0;border-radius:.375rem;background:#f0f1f3;color:#1e2630;font-size:1.25rem;cursor:pointer}
.stepper__value{min-width:3rem;text-align:center;font-size:1.5rem;font-weight:600;color:#000}
.pop__desc{margin:1.75rem 0 1.875rem;font-size:.6875rem;color:#1e2630;text-align:center;line-height:1.5}
.pop__action{width:18.9375rem;height:3rem;border:0;border-radius:.5rem;background:#c61302;color:#fff;font-size:1rem;font-weight:600;cursor:pointer}
.confirm-modal__title{padding:1.375rem 0;font-size:1.0625rem;font-weight:600;color:#1e2630;width:100%;text-align:center;border-bottom:.03125rem solid #f0f0f0}
.confirm-modal__body{width:100%;padding:1rem 1.25rem;box-sizing:border-box}
.confirm-modal__hint{font-size:.6875rem;color:#1e2630;line-height:1.5}
.confirm-modal__asset{display:flex;gap:.5rem;margin:.5rem 0;padding:.375rem;border-radius:.5rem;background:#f5f8fb;box-shadow:0 .3125rem 1.25rem rgba(0,0,0,.05)}
.confirm-modal__asset img{width:3.25rem;height:3.25rem;border-radius:.25rem;object-fit:cover}
.confirm-modal__asset-meta{display:flex;flex-direction:column;margin-top:.25rem}
.confirm-modal__asset-name{font-size:.875rem;font-weight:600;color:#1e2630}
.confirm-modal__asset-num{margin-top:.4375rem;font-size:.75rem;color:rgba(30,38,48,.3)}
.confirm-modal__strong{margin-top:1.125rem;font-size:.875rem;font-weight:600;color:#1e2630}
.confirm-modal__text{margin-top:.25rem;font-size:.6875rem;color:#1e2630;line-height:1.5}
.pop--confirm .pop__action{margin:0 1.25rem 1.25rem;width:calc(100% - 2.5rem)}
</style>
