<template>
  <div class="team-page">
    <!-- 顶部 -->
    <div class="nav-bar">
      <img class="nav-back" src="/img/icon/number-safe-back.png" alt="" @click="goBack">
      <div class="nav-title">我的团队</div>
    </div>

    <div v-if="state.loading" class="loading-tip">加载中...</div>
    <div v-else class="team-rights">
      <!-- 等级卡 -->
      <div class="level-card">
        <img class="level-card__background" src="/img/team/team-level-card.png" alt="">
        <div class="level-card__level">LV.{{ teamInfo.team_level || '--' }}</div>

        <!-- 团长态：进度条 + 升级团队 -->
        <div v-if="isLeader" class="level-card__panel">
          <div class="progress-row">
            <div class="progress-row__label">一级</div>
            <div class="progress-row__track"><div class="progress-row__value" :style="{ width: pct(oneTotal, nextLevel.one_team_money) }"></div></div>
            <div class="progress-row__amount">{{ oneTotal }}/{{ nextLevel.one_team_money || 0 }}</div>
          </div>
          <div class="progress-row">
            <div class="progress-row__label">二级</div>
            <div class="progress-row__track"><div class="progress-row__value" :style="{ width: pct(twoTotal, nextLevel.two_team_money) }"></div></div>
            <div class="progress-row__amount">{{ twoTotal }}/{{ nextLevel.two_team_money || 0 }}</div>
          </div>
          <div class="level-card__action" @click="upgradeTeam">升级团队</div>
        </div>
        <!-- 成员态：联系团长 -->
        <div v-else class="level-card__panel level-card__panel--member">
          <div class="level-card__action" @click="state.showContact = true">联系团长</div>
        </div>
      </div>

      <!-- 等级选择器（横向滚动模拟 swiper） -->
      <div class="level-selector">
        <div class="level-selector__track">
          <div v-for="(lv, i) in levels" :key="lv.id" class="level-selector__item" @click="selectLevel(i)">
            <img class="level-selector__line" src="/img/team/team-level-selector.png" alt="">
            <div class="level-selector__levels">
              <div class="level-selector__side level-selector__side--previous">lv.{{ Number(lv.level) - 1 }}</div>
              <div class="level-selector__current" :class="{ 'level-selector__current--active': i === state.levelIdx }">lv.{{ lv.level }}</div>
              <div v-if="i + 1 !== levels.length" class="level-selector__side level-selector__side--next">lv.{{ Number(lv.level) + 1 }}</div>
            </div>
            <div class="level-selector__caption">相关权益</div>
          </div>
        </div>
      </div>

      <!-- 权益列表 -->
      <div class="rights-title">权益列表</div>
      <div class="rights-list">
        <div v-for="item in currentRights" :key="item.id" class="rights-item">
          <img class="rights-item__background" src="/img/team/team-benefit-card.png" alt="">
          <img class="rights-item__icon" src="/img/team/team-benefit-icon.png" alt="">
          <div class="rights-item__content">
            <div class="rights-item__name">{{ item.name }}</div>
            <div class="rights-item__detail">{{ item.detail }}</div>
          </div>
        </div>
        <div v-if="!currentRights.length" class="rights-empty">暂无权益</div>
      </div>
    </div>

    <!-- 底部按钮 -->
    <div v-if="!state.loading" class="team-rights__footer">
      <div class="primary-btn team-rights__button" @click="isLeader ? upgradeTeam() : (state.showQuit = true)">
        {{ isLeader ? '升级团队' : '退出团队' }}
      </div>
    </div>

    <!-- 联系团长弹窗 -->
    <div v-if="state.showContact" class="popup-mask" @click.self="state.showContact = false">
      <div class="contact-card">
        <img class="contact-avatar" :src="imgUrl(leaderInfo.avatar)" alt="">
        <div class="contact-name">{{ leaderInfo.nickname }}</div>
        <div class="contact-row">
          <img class="contact-icon" src="/img/common/QQ.png" alt="">
          <div class="contact-value">{{ leaderInfo.qq || '团队长什么都没留下' }}</div>
          <div v-if="leaderInfo.qq" class="contact-copy" @click="copyText(leaderInfo.qq)">复制</div>
        </div>
        <div class="contact-row">
          <img class="contact-icon" src="/img/common/WX.png" alt="">
          <div class="contact-value">{{ leaderInfo.wechat || '团队长什么都没留下' }}</div>
          <div v-if="leaderInfo.wechat" class="contact-copy" @click="copyText(leaderInfo.wechat)">复制</div>
        </div>
        <div class="contact-close" @click="state.showContact = false">关闭</div>
      </div>
    </div>

    <!-- 退出团队确认 -->
    <div v-if="state.showQuit" class="popup-mask" @click.self="state.showQuit = false">
      <div class="confirm-dialog">
        <div class="confirm-dialog__title">退出团队</div>
        <div class="confirm-dialog__msg">确定要退出团队吗？</div>
        <div class="confirm-dialog__actions">
          <div class="confirm-dialog__cancel" @click="state.showQuit = false">取消</div>
          <div class="confirm-dialog__ok" @click="quitTeam">确认</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'

const route = useRoute()
const router = useRouter()
const preview = computed(() => route.query.preview === '1')
const API = API_BASE
const IMG = IMG_BASE
const imgUrl = (p) => (p ? (String(p).startsWith('http') ? p : IMG + (String(p).startsWith('/') ? p : '/' + p)) : '/img/team/apply-character.png')
const token = { value: '' }

const VALID_IMG = '/uploads/20261211/22c4b243b353933d0afa161d89ab4624.jpg'
// preview 样例：真实探测到的 5 级配置
const PREVIEW_LEVELS = [
  { id: 1, level: 1, name: '一级', one_team_money: '0.00', two_team_money: '0.00', team_level_qy_list: [{ id: 1, name: '一级权益', detail: '基础权益' }] },
  { id: 2, level: 2, name: '二级', one_team_money: '500.00', two_team_money: '5000.00', team_level_qy_list: [{ id: 2, name: '二级权益', detail: '星币9.5折' }, { id: 3, name: '手续费减免', detail: '减免至3%' }] },
  { id: 3, level: 3, name: '三级', one_team_money: '2000.00', two_team_money: '30000.00', team_level_qy_list: [{ id: 4, name: '三级权益', detail: '专属客服' }] },
  { id: 4, level: 4, name: '四级', one_team_money: '5000.00', two_team_money: '50000.00', team_level_qy_list: [] },
  { id: 5, level: 5, name: '五级', one_team_money: '10000.00', two_team_money: '90000.00', team_level_qy_list: [] }
]
const PREVIEW_TEAM = { team_level: 2, team_name: '数字艺术先锋队', id: 10086 }
const PREVIEW_LEADER = { avatar: VALID_IMG, nickname: '团队长', qq: '123456789', wechat: 'team_leader' }

const state = reactive({ loading: true, levelIdx: 0, showContact: false, showQuit: false })
const teamInfo = ref({})
const leaderInfo = ref({})
const levels = ref([])
const oneTotal = ref(0)
const twoTotal = ref(0)
const isLeader = ref(true)

const currentRights = computed(() => (levels.value[state.levelIdx]?.team_level_qy_list) || [])
const nextLevel = computed(() => levels.value[state.levelIdx + 1] || levels.value[state.levelIdx] || {})

const pct = (cur, target) => {
  const c = Number(cur) || 0, t = Number(target) || 0
  return t ? `${Math.min(c / t * 100, 100)}%` : '0%'
}

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

const load = async () => {
  if (preview.value) {
    teamInfo.value = PREVIEW_TEAM
    leaderInfo.value = PREVIEW_LEADER
    levels.value = PREVIEW_LEVELS
    oneTotal.value = 680
    twoTotal.value = 5200
    state.levelIdx = Math.max(0, PREVIEW_LEVELS.findIndex((x) => x.level == PREVIEW_TEAM.team_level))
    state.loading = false
    return
  }
  try {
    const r = await fetch(`${API}/user/my_team_info`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }, body: '{}' }).then((x) => x.json())
    const d = r.data || {}
    teamInfo.value = d.team_info || {}
    leaderInfo.value = d.team_leader_info || {}
    levels.value = d.team_level_info || []
    oneTotal.value = d.one_total_money || 0
    twoTotal.value = d.two_total_money || 0
    const idx = levels.value.findIndex((x) => x.level == teamInfo.value.team_level)
    state.levelIdx = idx < 0 ? 0 : idx
  } catch (e) {
    levels.value = []
  } finally {
    state.loading = false
  }
}

const selectLevel = (i) => { state.levelIdx = i }
const copyText = (val) => {
  if (!val) return
  if (navigator.clipboard) navigator.clipboard.writeText(String(val)).catch(() => {})
  showToast({ message: '复制成功' })
}
const upgradeTeam = async () => {
  if (preview.value) return showToast({ message: '升级成功' })
  try {
    const r = await fetch(`${API}/user/team_upgrade`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }, body: '{}' }).then((x) => x.json())
    if (r.code === 1) { showToast({ message: '升级成功' }); load() }
    else showToast({ message: r.msg || '升级失败' })
  } catch (e) { showToast({ message: '网络错误' }) }
}
const quitTeam = async () => {
  state.showQuit = false
  if (preview.value) return showToast({ message: '已退出团队' })
  try {
    const r = await fetch(`${API}/user/quit_team`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }, body: '{}' }).then((x) => x.json())
    if (r.code === 1) router.push('/pages/tabbar/user/index')
    else showToast({ message: r.msg || '退出失败' })
  } catch (e) { showToast({ message: '网络错误' }) }
}
const goBack = () => router.back()

onMounted(async () => {
  if (!preview.value) await ensureToken()
  load()
})
</script>

<style scoped>
.team-page{min-height:100vh;background:#fff;padding-bottom:5rem;box-sizing:border-box}
.nav-bar{position:relative;display:flex;height:2.75rem;align-items:center;justify-content:center;background:#fff}
.nav-back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem}
.nav-title{font-size:1rem;font-weight:600;color:#1e2630}
.loading-tip{text-align:center;padding:4rem;color:#999;font-size:.875rem}
.level-card{position:relative;width:21.8125rem;height:8.5rem;margin:1.3125rem .8125rem;overflow:hidden;border-radius:1rem}
.level-card__background{position:absolute;inset:0;width:100%;height:100%}
.level-card__level{position:absolute;top:.4375rem;left:6.6875rem;color:#184aef;font-size:1.75rem;font-weight:600;line-height:2.6875rem}
.level-card__panel{position:absolute;left:1.0625rem;bottom:.875rem;width:9.5rem}
.progress-row{display:flex;align-items:center;gap:.25rem;margin-bottom:.25rem}
.progress-row__label{width:1.6rem;flex-shrink:0;font-size:.5625rem;color:#1e2630}
.progress-row__track{flex:1;height:.3125rem;border-radius:.1875rem;background:rgba(255,255,255,.75);overflow:hidden}
.progress-row__value{height:100%;background:#184aef;border-radius:.1875rem;transition:width .3s}
.progress-row__amount{width:4.4rem;flex-shrink:0;font-size:.5rem;color:#1e2630;text-align:right;font-weight:600}
.level-card__action{display:inline-flex;padding:.2rem .875rem;margin-top:.25rem;border-radius:.875rem;background:#184aef;color:#fff;font-size:.6875rem;cursor:pointer}
.level-card__panel--member{bottom:1rem}
.level-selector{margin:.5rem 0 1rem}
.level-selector__track{display:flex;overflow-x:auto;scrollbar-width:none}
.level-selector__track::-webkit-scrollbar{display:none}
.level-selector__item{position:relative;flex-shrink:0;width:12rem;text-align:center}
.level-selector__line{width:100%;height:1.25rem;object-fit:contain}
.level-selector__levels{display:flex;align-items:center;justify-content:center;gap:.5rem;margin-top:-.25rem}
.level-selector__side{font-size:.75rem;color:#c8c9cc}
.level-selector__current{font-size:1rem;font-weight:600;color:#c8c9cc}
.level-selector__current--active{color:#184aef}
.level-selector__caption{margin-top:.25rem;font-size:.6875rem;color:rgba(30,38,48,.4)}
.rights-title{padding:0 1rem;font-size:1rem;font-weight:600;color:#1e2630;margin-bottom:.75rem}
.rights-list{padding:0 1rem}
.rights-item{position:relative;height:4.5rem;margin-bottom:.75rem;overflow:hidden;border-radius:.75rem}
.rights-item__background{position:absolute;inset:0;width:100%;height:100%}
.rights-item__icon{position:absolute;left:1rem;top:1rem;width:2.5rem;height:2.5rem;object-fit:contain}
.rights-item__content{position:absolute;left:4rem;top:1rem;right:1rem}
.rights-item__name{font-size:.875rem;font-weight:600;color:#1e2630}
.rights-item__detail{margin-top:.375rem;font-size:.75rem;color:rgba(30,38,48,.6)}
.rights-empty{text-align:center;padding:2rem;color:#999;font-size:.875rem}
.team-rights__footer{position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:10;width:23.4375rem;padding:.5rem 1rem calc(.5rem + env(safe-area-inset-bottom,0));background:#fff;box-sizing:border-box}
.primary-btn{display:flex;align-items:center;justify-content:center;height:2.75rem;border-radius:1.375rem;background:#184aef;color:#fff;font-size:.9375rem;font-weight:600;cursor:pointer}
.popup-mask{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);padding:1rem;box-sizing:border-box}
.contact-card{position:relative;width:100%;padding:2.375rem 1.25rem 1.5rem;box-sizing:border-box;background:#fff;border-radius:1.125rem;text-align:center}
.contact-avatar{width:4.625rem;height:4.625rem;border-radius:50%;object-fit:cover;margin:0 auto}
.contact-name{margin-top:.625rem;font-size:.875rem;font-weight:600}
.contact-row{display:flex;align-items:center;justify-content:space-between;padding:.625rem;margin-top:1rem;border-radius:.75rem;background:#f5f8fb;text-align:left}
.contact-icon{width:1.625rem;height:1.625rem;object-fit:contain}
.contact-value{flex:1;margin-left:.5rem;font-size:.875rem;font-weight:600;color:#1e2630}
.contact-copy{font-size:.875rem;font-weight:600;color:#184aef}
.contact-close{margin-top:1.25rem;color:rgba(30,38,48,.5);font-size:.875rem}
.confirm-dialog{width:100%;padding:1.5rem;box-sizing:border-box;background:#fff;border-radius:1rem;text-align:center}
.confirm-dialog__title{font-size:1rem;font-weight:600;color:#1e2630}
.confirm-dialog__msg{margin-top:.75rem;font-size:.875rem;color:rgba(30,38,48,.6)}
.confirm-dialog__actions{display:flex;gap:.75rem;margin-top:1.5rem}
.confirm-dialog__cancel,.confirm-dialog__ok{flex:1;height:2.5rem;display:flex;align-items:center;justify-content:center;border-radius:1.25rem;font-size:.875rem;cursor:pointer}
.confirm-dialog__cancel{background:#f1f2f5;color:#1e2630}
.confirm-dialog__ok{background:#184aef;color:#fff}
</style>
