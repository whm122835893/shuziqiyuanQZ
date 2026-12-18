<template>
  <div class="team-page">
    <!-- 顶部（白字 + 背景图） -->
    <div class="hero" :style="{ backgroundImage: `url(/img/team/team-header-bg.png)` }">
      <div class="nav-bar">
        <img class="nav-back" src="/img/icon/number-safe-back.png" alt="" @click="goBack">
        <div class="nav-title">我的团队</div>
      </div>
      <!-- 团队卡 -->
      <div class="team-card">
        <img class="team-card__background" src="/img/team/benefits-card.png" alt="">
        <div class="team-card__level">LV.{{ level }}</div>
        <div class="team-card__name">
          <text class="team-card__name-text">{{ teamInfo.team_name || '--' }}</text>
          <img v-if="isLeader" class="team-card__edit" src="/img/team/team-edit-icon.png" alt="" @click="openEdit">
        </div>
        <div class="team-card__id" @click="copyText(teamInfo.id)">
          <text>ID:{{ teamInfo.id || '--' }}</text>
          <img v-if="teamInfo.id" class="team-card__copy" src="/img/team/team-copy-icon.png" alt="">
        </div>
        <div class="team-card__rights" @click="goContent">查看权益</div>
      </div>
    </div>

    <!-- 面板 -->
    <div class="team-panel">
      <!-- tabs -->
      <div class="team-tabs">
        <div v-for="tab in tabs" :key="tab.value" class="team-tab" :class="{ 'team-tab--active': state.currentTab === tab.value }" @click="state.currentTab = tab.value">
          {{ tab.label }}
        </div>
      </div>
      <div class="team-tabs__line" :style="{ left: state.currentTab === 'team_members' ? '25%' : '75%' }"></div>

      <!-- 搜索（成员 tab） -->
      <div v-if="state.currentTab === 'team_members'" class="team-search">
        <div class="team-search__field">
          <img class="team-search__icon" src="/img/team/team-search-icon.png" alt="">
          <input v-model="state.searchKeyword" class="team-search__input" type="text" placeholder="输入搜索内容">
        </div>
        <div class="team-search__button">搜索</div>
      </div>
    </div>

    <!-- 列表 -->
    <div class="team-list" :class="{ 'team-list--contribution': state.currentTab === 'member_contribution' }">
      <!-- 成员卡片 -->
      <template v-if="state.currentTab === 'team_members'">
        <div v-for="m in filteredMembers" :key="m.id" class="member-card">
          <img class="member-card__avatar" :src="imgUrl(m.avatar)" alt="">
          <div class="member-card__profile">
            <div class="member-card__name-row">
              <text class="member-card__name">{{ m.nickname }}</text>
              <text v-if="m.id == leaderId" class="member-card__leader">团队长</text>
            </div>
            <text class="member-card__mobile">{{ m.mobile }}</text>
          </div>
          <div class="member-card__meta">
            <div class="member-card__contact" @click="openContact(m)">
              <text class="member-card__contact-text">联系成员</text>
              <img class="member-card__contact-icon" src="/img/team/team-contact-icon.png" alt="">
            </div>
            <text class="member-card__date">{{ fmtTime(m.join_team_time) }}</text>
          </div>
        </div>
      </template>
      <!-- 贡献卡片 -->
      <template v-else>
        <div v-for="m in filteredMembers" :key="m.id" class="contribution-card">
          <div class="contribution-card__heading">
            <text class="contribution-card__date">{{ fmtTime(m.join_team_time) }}</text>
          </div>
          <div class="contribution-card__divider"></div>
          <div class="contribution-card__content">
            <img class="contribution-card__avatar" :src="imgUrl(m.avatar)" alt="">
            <div class="contribution-card__profile">
              <text class="contribution-card__name">{{ m.nickname }}</text>
              <text class="contribution-card__mobile">{{ m.mobile }}</text>
            </div>
            <div class="contribution-card__income">
              <div class="contribution-card__amount"><text class="contribution-card__currency">￥</text><text class="contribution-card__number">{{ m.buy_money }}</text></div>
              <text class="contribution-card__label">购买收入</text>
            </div>
          </div>
        </div>
      </template>
      <div v-if="!filteredMembers.length && !state.loading" class="empty-tip">暂无成员数据</div>
    </div>

    <!-- 联系成员弹窗 -->
    <div v-if="state.showContact" class="popup-mask" @click.self="state.showContact = false">
      <div class="contact-popup">
        <div class="contact-popup__header">
          <div class="contact-popup__title">联系成员</div>
          <img class="contact-popup__character" src="/img/team/business-mascot.png" alt="">
        </div>
        <div class="contact-popup__body">
          <div class="contact-popup__profile">
            <img class="contact-popup__avatar" :src="imgUrl(itemInfo.avatar)" alt="">
            <div class="contact-popup__user">
              <div class="contact-popup__name">{{ itemInfo.nickname }}</div>
              <div class="contact-popup__mobile">{{ itemInfo.mobile }}</div>
            </div>
          </div>
          <div class="contact-popup__row">
            <img class="contact-popup__qq" src="/img/team/team-contact-qq.png" alt="">
            <text class="contact-popup__value">{{ itemInfo.qq || '此人未留qq信息' }}</text>
            <text v-if="itemInfo.qq" class="contact-popup__copy" @click="copyText(itemInfo.qq)">复制</text>
          </div>
          <div class="contact-popup__row">
            <img class="contact-popup__wechat" src="/img/team/team-contact-wechat.png" alt="">
            <text class="contact-popup__value">{{ itemInfo.wx || '此人未留wx信息' }}</text>
            <text v-if="itemInfo.wx" class="contact-popup__copy" @click="copyText(itemInfo.wx)">复制</text>
          </div>
        </div>
        <img class="contact-popup__close" src="/img/team/business-close.png" alt="" @click="state.showContact = false">
      </div>
    </div>

    <!-- 修改团队名弹窗 -->
    <div v-if="state.showEdit" class="popup-mask" @click.self="state.showEdit = false">
      <div class="edit-popup">
        <div class="edit-popup__header">
          <div class="edit-popup__title">修改团队名称</div>
          <img class="edit-popup__character" src="/img/team/business-mascot.png" alt="">
        </div>
        <div class="edit-popup__body">
          <input v-model="state.teamName" class="edit-popup__input" type="text" placeholder="请输入团队名称">
          <div class="primary-btn edit-popup__submit" @click="saveTeamName">立即修改</div>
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
// 本地素材直出：头像统一用本地 logo，不再拼原站 CDN
const imgUrl = (p) => (p && String(p).startsWith('/img/') ? String(p) : '/img/info/logo.png')
const token = { value: '' }

const tabs = [ { label: '团队成员', value: 'team_members' }, { label: '成员贡献', value: 'member_contribution' } ]
const VALID_IMG = '/img/info/logo.png'
const PREVIEW_TEAM = { id: 10086, team_name: '数字艺术先锋队', team_level: 2 }
const PREVIEW_MEMBERS = [
  { id: 10086, nickname: '团队长小明', mobile: '138****8888', avatar: VALID_IMG, join_team_time: 1780000000, buy_money: '1280.00', qq: '123456', wx: 'leader_xm' },
  { id: 10087, nickname: '收藏达人', mobile: '139****6666', avatar: VALID_IMG, join_team_time: 1780100000, buy_money: '680.00', qq: '', wx: '' },
  { id: 10088, nickname: '数字先锋', mobile: '137****5555', avatar: VALID_IMG, join_team_time: 1780200000, buy_money: '320.00', qq: '888888', wx: '' },
  { id: 10089, nickname: '新成员', mobile: '136****3333', avatar: VALID_IMG, join_team_time: 1780300000, buy_money: '0.00', qq: '', wx: '' }
]

const state = reactive({ loading: true, currentTab: 'team_members', searchKeyword: '', showContact: false, showEdit: false, teamName: '' })
const teamInfo = ref({})
const members = ref([])
const itemInfo = ref({})
const leaderId = ref(0)
const userInfo = ref({})

const level = computed(() => teamInfo.value.team_level || userInfo.value.level || '--')
const isLeader = computed(() => Number(userInfo.value.is_team_leader) === 1)
const filteredMembers = computed(() => {
  let arr = [ ...members.value ]
  // 团队长置顶
  const idx = arr.findIndex((m) => m.id == leaderId.value)
  if (idx > 0) arr.unshift(arr.splice(idx, 1)[0])
  if (state.searchKeyword && state.currentTab === 'team_members') arr = arr.filter((m) => (m.nickname || '').includes(state.searchKeyword))
  return arr
})

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
    userInfo.value = r.data?.userinfo || {}
    leaderId.value = userInfo.value.is_team_leader || 0
  } catch (e) {}
}

const load = async () => {
  if (preview.value) {
    teamInfo.value = PREVIEW_TEAM
    members.value = PREVIEW_MEMBERS
    leaderId.value = 10086
    userInfo.value = { is_team_leader: 1, level: 2 }
    state.loading = false
    return
  }
  try {
    const r = await fetch(`${API}/user/my_team_info`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }, body: '{}' }).then((x) => x.json())
    const d = r.data || {}
    teamInfo.value = d.team_info || {}
    members.value = d.user_count_info || []
  } catch (e) {
    members.value = []
  } finally {
    state.loading = false
  }
}

const fmtTime = (val) => {
  const n = Number(val)
  const ts = Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : NaN
  const d = new Date(ts)
  if (isNaN(d.getTime())) return '--'
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
const copyText = (val) => {
  if (val == null || val === '') return
  if (navigator.clipboard) navigator.clipboard.writeText(String(val)).catch(() => {})
  showToast({ message: '复制成功' })
}
const openContact = (m) => { itemInfo.value = m; state.showContact = true }
const openEdit = () => { state.teamName = teamInfo.value.team_name || ''; state.showEdit = true }
const saveTeamName = async () => {
  if (!state.teamName) return showToast({ message: '请输入团队名称' })
  if (preview.value) { teamInfo.value.team_name = state.teamName; state.showEdit = false; return showToast({ message: '修改成功' }) }
  try {
    const r = await fetch(`${API}/user/updateTeamName`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ team_name: state.teamName }) }).then((x) => x.json())
    if (r.code === 1) { state.showEdit = false; showToast({ message: '修改成功' }); load() }
    else showToast({ message: r.msg || '修改失败' })
  } catch (e) { showToast({ message: '网络错误' }) }
}
const goContent = () => router.push('/pages/myTeam/content')
const goBack = () => router.back()

onMounted(async () => {
  if (!preview.value) await ensureToken()
  load()
})
</script>

<style scoped>
.team-page{min-height:100vh;background:#fff;padding-bottom:2rem;box-sizing:border-box}
.hero{background-size:cover;background-position:center top;background-color:#184aef;padding-bottom:1.375rem}
.nav-bar{position:relative;display:flex;height:2.75rem;align-items:center;justify-content:center}
.nav-back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem;filter:brightness(0) invert(1)}
.nav-title{font-size:1rem;font-weight:600;color:#fff}
.team-hero{padding:1.3125rem .8125rem 1.375rem}
.team-card{position:relative;width:21.8125rem;height:8.5rem;margin:1.3125rem .8125rem;overflow:hidden;border-radius:1rem}
.team-card__background{position:absolute;inset:0;width:100%;height:100%}
.team-card__level{position:absolute;top:.4375rem;left:6.6875rem;color:#184aef;font-size:1.75rem;font-weight:600;line-height:2.6875rem}
.team-card__name{position:absolute;top:4.125rem;left:1.0625rem;display:flex;max-width:12rem;align-items:center}
.team-card__name-text{overflow:hidden;font-size:.875rem;font-weight:600;line-height:1.25rem;text-overflow:ellipsis;white-space:nowrap;color:#1e2630}
.team-card__edit{width:.8125rem;height:.75rem;flex-shrink:0;margin-left:.4375rem;cursor:pointer}
.team-card__id{position:absolute;top:5.9375rem;left:1.0625rem;display:flex;align-items:center;color:rgba(30,38,48,.5);font-size:.6875rem;cursor:pointer}
.team-card__copy{width:.6875rem;height:.6875rem;margin-left:.5rem}
.team-card__rights{position:absolute;top:5.3125rem;right:1.375rem;display:flex;padding:0 .75rem;height:1.625rem;align-items:center;justify-content:center;border-radius:.875rem;color:#fff;background:#184aef;font-size:.75rem;font-weight:600}
.team-panel{position:relative;width:100%;padding:.75rem 1rem;box-sizing:border-box;border-radius:1.25rem 1.25rem 0 0;background:#fff;margin-top:-.5rem}
.team-tabs{display:flex;justify-content:space-around}
.team-tab{padding-bottom:.5rem;font-size:1.0625rem;font-weight:600;color:rgba(30,38,48,.4)}
.team-tab--active{color:#1e2630}
.team-tabs__line{position:absolute;bottom:.35rem;width:1.75rem;height:.25rem;margin-left:-.875rem;background:#184aef;border-radius:.125rem;transition:left .3s}
.team-search{display:flex;width:100%;height:2.75rem;margin-top:.5rem;padding:.1875rem;box-sizing:border-box;align-items:center;justify-content:space-between;border:.0625rem solid #171717;border-radius:12.375rem;background:#fff}
.team-search__field{display:flex;min-width:0;flex:1;align-items:center;padding-left:.625rem}
.team-search__icon{width:1.125rem;height:1.125rem;flex-shrink:0;opacity:.4}
.team-search__input{min-width:0;height:1.125rem;flex:1;margin-left:.3125rem;border:0;outline:none;color:#14151a;font-size:.8125rem}
.team-search__button{display:flex;width:3.625rem;height:2.375rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:1.1875rem;color:#fff;background:#184aef;font-size:.8125rem;font-weight:600}
.team-list{min-height:60vh;padding:0 1rem 1rem;box-sizing:border-box;background:#fff}
.member-card{display:flex;align-items:center;padding:.875rem 0;border-bottom:.03125rem solid #f0f0f0}
.member-card__avatar{width:2.75rem;height:2.75rem;flex-shrink:0;border-radius:50%;object-fit:cover;background:#eee}
.member-card__profile{flex:1;min-width:0;margin-left:.625rem}
.member-card__name-row{display:flex;align-items:center;gap:.375rem}
.member-card__name{font-size:.875rem;font-weight:600;color:#1e2630}
.member-card__leader{padding:.05rem .375rem;border-radius:.25rem;background:rgba(24,74,239,.1);color:#184aef;font-size:.5625rem}
.member-card__mobile{display:block;margin-top:.25rem;color:rgba(30,38,48,.5);font-size:.75rem}
.member-card__meta{display:flex;flex-direction:column;align-items:flex-end;flex-shrink:0}
.member-card__contact{display:flex;align-items:center;color:#184aef;font-size:.75rem}
.member-card__contact-icon{width:.875rem;height:.875rem;margin-left:.25rem}
.member-card__date{margin-top:.375rem;color:rgba(30,38,48,.4);font-size:.625rem}
.contribution-card{padding:.875rem 0;border-bottom:.03125rem solid #f0f0f0}
.contribution-card__heading{color:rgba(30,38,48,.6);font-size:.6875rem}
.contribution-card__divider{height:.03125rem;background:#f0f0f0;margin:.625rem 0}
.contribution-card__content{display:flex;align-items:center}
.contribution-card__avatar{width:2.5rem;height:2.5rem;flex-shrink:0;border-radius:50%;object-fit:cover;background:#eee}
.contribution-card__profile{flex:1;min-width:0;margin-left:.625rem}
.contribution-card__name{display:block;font-size:.875rem;font-weight:600;color:#1e2630}
.contribution-card__mobile{display:block;margin-top:.25rem;color:rgba(30,38,48,.5);font-size:.75rem}
.contribution-card__income{text-align:right;flex-shrink:0}
.contribution-card__amount{color:#ff5155;font-size:1rem;font-weight:600}
.contribution-card__currency{font-size:.75rem}
.contribution-card__label{display:block;color:rgba(30,38,48,.5);font-size:.625rem}
.empty-tip{text-align:center;padding:3rem;color:#999;font-size:.875rem}
.popup-mask{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);padding:1rem;box-sizing:border-box}
.contact-popup,.edit-popup{position:relative;display:flex;flex-direction:column;align-items:center;width:100%;padding:1.5rem 0;box-sizing:border-box;background:#fff;border-radius:1.125rem}
.contact-popup__header,.edit-popup__header{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:2.5rem}
.contact-popup__title,.edit-popup__title{display:block;font-family:regular,'PingFang SC',sans-serif;font-size:1rem;font-weight:600;white-space:nowrap;color:#1e2630;line-height:1.5;letter-spacing:0}
.contact-popup__character,.edit-popup__character{position:absolute;right:-1rem;top:-2.25rem;width:2.5rem;height:2.5rem;object-fit:contain;pointer-events:none;opacity:.9}
.contact-popup__body{width:100%;padding:0 1.25rem;box-sizing:border-box;margin-top:1rem}
.contact-popup__profile{display:flex;align-items:center;padding-bottom:1rem;border-bottom:.03125rem solid #f0f0f0}
.contact-popup__avatar{width:3rem;height:3rem;border-radius:50%;object-fit:cover;background:#eee}
.contact-popup__user{margin-left:.75rem}
.contact-popup__name{font-size:.875rem;font-weight:600}
.contact-popup__mobile{margin-top:.25rem;color:rgba(30,38,48,.5);font-size:.75rem}
.contact-popup__row{display:flex;align-items:center;padding:.75rem 0;border-bottom:.03125rem solid #f0f0f0}
.contact-popup__qq,.contact-popup__wechat{width:1.5rem;height:1.5rem;object-fit:contain}
.contact-popup__value{flex:1;margin-left:.625rem;font-size:.875rem;color:#1e2630}
.contact-popup__copy{font-size:.875rem;color:#184aef;cursor:pointer}
.contact-popup__close{display:block;width:1.75rem;height:1.75rem;margin:1.25rem auto 0}
.edit-popup__body{width:100%;padding:0 1.25rem;box-sizing:border-box;margin-top:1.25rem}
.edit-popup__input{width:100%;height:2.75rem;padding:0 .875rem;box-sizing:border-box;border:.0625rem solid #eee;border-radius:.5rem;background:#f5f8fb;outline:none;font-size:.875rem}
.primary-btn{display:flex;align-items:center;justify-content:center;height:2.75rem;border-radius:1.375rem;background:#184aef;color:#fff;font-size:.9375rem;font-weight:600;cursor:pointer}
.edit-popup__submit{width:100%;margin-top:1.25rem}
</style>
