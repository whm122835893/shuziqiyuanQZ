<template>
  <div class="team-page">
    <!-- 顶部 -->
    <div class="nav-bar">
      <img class="nav-back" src="/img/icon/number-safe-back.png" alt="" @click="goBack">
      <div class="nav-title">我的团队</div>
      <div class="business-entry" @click="state.showBusiness = true">联系商务</div>
    </div>

    <div v-if="state.loading" class="loading-tip">加载中...</div>
    <div v-else class="team-body">
      <div class="process-title">开通流程</div>
      <!-- 流程步骤条 -->
      <div class="timeline">
        <div class="timeline__line"></div>
        <div v-for="(step, i) in steps" :key="i" class="timeline__step">
          <div class="timeline__dot" :class="{ 'timeline__dot--active': currentStep >= i }"></div>
          <div class="timeline__text" :class="{ 'timeline__text--active': currentStep >= i }">{{ step }}</div>
        </div>
      </div>

      <!-- 状态0：未申请 -->
      <div v-if="currentStep === 0" class="step-one status-panel">
        <img class="team-character" src="/img/team/apply-character.png" alt="">
        <div class="team-description">您还未开通店长功能，满足以下条份可申请加入店长，申请成功后，可获取以下权益:① 可获得星币9.5折福利;② 赠送手续费减免至3%。</div>
        <div class="invite-row">
          <div class="invite-row__text">直邀好友</div>
          <div class="invite-row__text">大于{{ inviteCount }}人</div>
        </div>
        <input v-model="state.teamName" class="team-name-input" type="text" placeholder="请输入创建团队的名称">
        <div class="apply-tip">确认申请后，将在3个工作日内完成审核，请耐心等待，申请期间不支持撤回，申请成功后，60天内不支持取消。</div>
        <div class="primary-btn apply-button" @click="applyLeader">申请开通</div>
      </div>

      <!-- 状态1：审核中 -->
      <div v-else-if="currentStep === 1" class="status-panel">
        <img class="team-character" src="/img/team/apply-character.png" alt="">
        <div class="status-title">审核中</div>
        <div class="status-description">确认申请后，将在3个工作日内完成审核，请耐心等待，申请期间不支持撤回，申请成功后，60天内不支持取消。</div>
      </div>

      <!-- 状态3：审核未通过 -->
      <div v-else-if="currentStep === 3" class="status-panel">
        <div class="status-visual">
          <img class="team-character" src="/img/team/apply-character.png" alt="">
          <img class="status-icon" src="/img/team/status-error.png" alt="">
        </div>
        <div class="status-title">审核未通过</div>
        <div class="status-description">{{ refuseReason }}</div>
        <div class="retry-button" @click="state.isReset = true">重新申请</div>
      </div>

      <!-- 状态2：审核通过 -->
      <div v-else-if="currentStep === 2" class="status-panel">
        <div class="status-visual">
          <img class="team-character" src="/img/team/apply-character.png" alt="">
          <img class="status-icon" src="/img/team/status-success.png" alt="">
        </div>
        <div class="status-title">审核通过</div>
        <div class="benefits-card">
          <img class="benefits-card__background" src="/img/team/benefits-card.png" alt="">
          <div class="benefits-card__level">LV.{{ teamInfo.team_level || '--' }}</div>
          <div class="benefits-card__name">
            <text class="benefits-card__name-text">{{ teamInfo.team_name }}</text>
          </div>
          <div class="benefits-card__id" @click="copyText(teamInfo.id)">
            <text>ID:{{ teamInfo.id }}</text>
          </div>
          <div class="benefits-card__rights" @click="goContent">查看权益</div>
        </div>
        <div class="primary-btn enter-button" @click="goIndex">进入我的团队</div>
      </div>
    </div>

    <!-- 联系商务弹窗 -->
    <div v-if="state.showBusiness" class="popup-mask" @click.self="state.showBusiness = false">
      <div class="business-dialog">
        <div class="business-card">
          <div class="business-card__header">
            <div class="business-title">联系商务</div>
            <img class="business-mascot" src="/img/team/business-mascot.png" alt="">
          </div>
          <div class="business-card__body">
            <div class="contact-row">
              <div class="contact-row__info">
                <img class="contact-icon" src="/img/common/QQ.png" alt="">
                <div class="contact-value">{{ qq || '此人未留qq信息' }}</div>
              </div>
              <div v-if="qq" class="contact-copy" @click="copyText(qq)">复制</div>
            </div>
            <div class="contact-row">
              <div class="contact-row__info">
                <img class="contact-icon" src="/img/common/WX.png" alt="">
                <div class="contact-value">{{ wx || '此人未留wx信息' }}</div>
              </div>
              <div v-if="wx" class="contact-copy" @click="copyText(wx)">复制</div>
            </div>
          </div>
        </div>
        <img class="business-close" src="/img/team/business-close.png" alt="" @click="state.showBusiness = false">
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'

const route = useRoute()
const router = useRouter()
const preview = computed(() => route.query.preview === '1')
const API = API_BASE
const token = { value: '' }

// 源码状态枚举 ji: NOAPPLY:0 APPLYING:1 APPLIED:2 REJECTED:3
const steps = [ '申请开通', '审核中', '审核结果' ]
const state = reactive({ loading: true, isReset: false, showBusiness: false, teamName: '', status: 0 })
const teamInfo = ref({})
const qq = ref('')
const wx = ref('')
const inviteCount = ref(0)
const refuseReason = ref('')

const currentStep = computed(() => state.isReset ? 0 : state.status)

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
    const info = r.data?.userinfo || {}
    qq.value = info.qq || ''
    wx.value = info.wechat || info.wx || ''
    inviteCount.value = r.data?.team_invite_count ?? 0
  } catch (e) {}
}

const load = async () => {
  if (preview.value) {
    // 样例：未申请态
    state.status = 0
    qq.value = ''
    wx.value = ''
    inviteCount.value = 3
    state.loading = false
    return
  }
  try {
    const r = await fetch(`${API}/user/my_team_info`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }, body: '{}' }).then((x) => x.json())
    const info = r.data || {}
    teamInfo.value = info.team_info || {}
    state.status = Number(info.apply_team_status ?? 0)
    refuseReason.value = info.refuse_reason || '暂未填写拒绝原因'
  } catch (e) {
    state.status = 0
  } finally {
    state.loading = false
  }
}

const applyLeader = async () => {
  if (!state.teamName) return showToast({ message: '请输入创建团队的名称' })
  if (preview.value) { state.status = 1; showToast({ message: '申请成功' }); return }
  try {
    const r = await fetch(`${API}/user/apply_team_leader`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ team_name: state.teamName }) }).then((x) => x.json())
    if (r.code === 1) { state.status = 1; showToast({ message: '申请成功' }) }
    else showToast({ message: r.msg || '申请失败' })
  } catch (e) { showToast({ message: '网络错误' }) }
}

const copyText = (val) => {
  if (!val) return
  if (navigator.clipboard) navigator.clipboard.writeText(String(val)).catch(() => {})
  showToast({ message: '复制成功' })
}
const goBack = () => router.back()
const goContent = () => router.push('/pages/myTeam/content')
const goIndex = () => router.push('/pages/myTeam/index')

onMounted(async () => {
  if (!preview.value) await ensureToken()
  load()
})
</script>

<style scoped>
.team-page{min-height:100vh;background:#f5f8fb;padding-bottom:2rem;box-sizing:border-box}
.nav-bar{position:relative;display:flex;height:2.75rem;align-items:center;justify-content:center;background:#fff}
.nav-back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem}
.nav-title{font-size:1rem;font-weight:600;color:#1e2630}
.business-entry{position:absolute;right:1rem;font-size:.8125rem;color:#184aef}
.loading-tip{text-align:center;padding:4rem;color:#999;font-size:.875rem}
.team-body{padding:1rem}
.process-title{font-size:1rem;font-weight:600;color:#1e2630;margin-bottom:1rem}
.timeline{position:relative;display:flex;justify-content:space-between;padding:0 1rem 1rem}
.timeline__line{position:absolute;left:2rem;right:2rem;top:.3125rem;height:.0625rem;background:#e5e5e5}
.timeline__step{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;flex:1}
.timeline__dot{width:.625rem;height:.625rem;border-radius:50%;background:#d0d0d0}
.timeline__dot--active{background:#184aef}
.timeline__text{margin-top:.375rem;font-size:.75rem;color:#999}
.timeline__text--active{color:#184aef;font-weight:600}
.status-panel{display:flex;flex-direction:column;align-items:center;padding:1.5rem 1rem;background:#fff;border-radius:.75rem}
.team-character{width:8rem;height:8rem;object-fit:contain}
.team-description{margin-top:1rem;color:rgba(30,38,48,.7);font-size:.8125rem;line-height:1.4rem;text-align:center}
.invite-row{display:flex;justify-content:space-between;width:100%;margin-top:1.25rem;padding:.75rem 0;color:#1e2630;font-size:.875rem;font-weight:600}
.team-name-input{width:100%;height:2.75rem;padding:0 .875rem;box-sizing:border-box;border:.0625rem solid #eee;border-radius:.5rem;background:#f5f8fb;outline:none;font-size:.875rem}
.apply-tip{margin:1rem 0;color:rgba(30,38,48,.5);font-size:.75rem;line-height:1.2rem}
.primary-btn{display:flex;align-items:center;justify-content:center;height:2.75rem;border-radius:1.375rem;background:#184aef;color:#fff;font-size:.9375rem;font-weight:600;cursor:pointer}
.apply-button,.enter-button{width:100%}
.status-title{margin-top:1rem;font-size:1.125rem;font-weight:600;color:#1e2630}
.status-description{margin-top:.75rem;color:rgba(30,38,48,.6);font-size:.8125rem;line-height:1.4rem;text-align:center}
.status-visual{position:relative}
.status-icon{position:absolute;right:-1rem;bottom:0;width:3rem;height:3rem;object-fit:contain}
.retry-button{margin-top:1.25rem;padding:.625rem 2rem;border:.0625rem solid #184aef;border-radius:1.25rem;color:#184aef;font-size:.875rem;cursor:pointer}
.benefits-card{position:relative;width:100%;height:8.5rem;margin-top:1.25rem;overflow:hidden;border-radius:1rem}
.benefits-card__background{position:absolute;inset:0;width:100%;height:100%}
.benefits-card__level{position:absolute;top:.4375rem;left:6.6875rem;color:#184aef;font-size:1.75rem;font-weight:600}
.benefits-card__name{position:absolute;top:4.125rem;left:1.0625rem;font-size:.875rem;font-weight:600;color:#1e2630}
.benefits-card__id{position:absolute;top:5.9375rem;left:1.0625rem;color:rgba(30,38,48,.5);font-size:.6875rem}
.benefits-card__rights{position:absolute;top:5.3125rem;right:1.375rem;padding:.25rem .75rem;border-radius:.875rem;background:#184aef;color:#fff;font-size:.75rem}
.popup-mask{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);padding:1rem;box-sizing:border-box}
.business-dialog{position:relative;width:100%}
.business-card{background:#fff;border-radius:1.125rem;overflow:hidden;padding-bottom:1.5rem}
.business-card__header{position:relative;display:flex;align-items:center;justify-content:center;height:3rem;margin-bottom:1rem}
.business-title{font-size:1rem;font-weight:600;white-space:nowrap}
.business-mascot{position:absolute;right:-1rem;top:-2.25rem;width:2.5rem;height:2.5rem;object-fit:contain;pointer-events:none;opacity:.9}
.business-card__body{padding:0 1.25rem}
.contact-row{display:flex;align-items:center;justify-content:space-between;padding:.75rem;margin-bottom:.5rem;border-radius:.75rem;background:#f5f8fb}
.contact-row__info{display:flex;align-items:center}
.contact-icon{width:1.625rem;height:1.625rem;object-fit:contain}
.contact-value{margin-left:.5rem;font-size:.875rem;font-weight:600;color:#1e2630}
.contact-copy{font-size:.875rem;font-weight:600;color:#184aef}
.business-close{display:block;width:2rem;height:2rem;margin:1.25rem auto 0}
</style>
