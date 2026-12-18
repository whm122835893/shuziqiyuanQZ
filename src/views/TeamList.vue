<template>
  <div class="team-page">
    <!-- 搜索 -->
    <div class="team-search">
      <div class="team-search__field">
        <img class="team-search__icon" src="/img/team/team-search-icon.png" alt="">
        <input v-model="state.query.keyword" class="team-search__input" type="text" placeholder="输入团队名" @keyup.enter="refresh">
      </div>
      <div class="team-search__button" @click="refresh">搜索</div>
    </div>

    <!-- 空态 -->
    <div v-if="state.status === 'empty'" class="team-empty">
      <img class="team-empty__image" src="/img/team/team-list-empty.png" alt="">
      <div class="team-empty__text">暂无团队</div>
    </div>

    <!-- 列表 -->
    <div v-else class="team-list">
      <div v-for="item in state.list" :key="item.id" class="team-card">
        <div class="team-card__profile">
          <img class="team-card__avatar" :src="imgUrl(item.avatar)" alt="">
          <div class="team-card__name">{{ item.team_name }}</div>
        </div>
        <div class="team-card__action" @click="openJoin(item)">申请加入该团队</div>
      </div>
      <div class="list-state">
        <span v-if="state.status === 'loading'">加载中...</span>
        <span v-else-if="state.status === 'nomore' && state.list.length">没有更多了</span>
      </div>
    </div>

    <!-- 底部操作栏：创建团队（→开通页）/ 绑定团队（邀请码） -->
    <div class="team-footer">
      <div class="team-footer__actions">
        <div class="team-footer__button" @click="router.push('/pages/myTeam/apply')">创建团队</div>
        <div class="team-footer__button team-footer__button--ghost" @click="state.showBind = !state.showBind">绑定团队</div>
      </div>
    </div>

    <!-- 绑定团队弹窗（原生遮罩，不依赖 vant 组件注册） -->
    <div v-if="state.showBind" class="popup-mask" @click.self="state.showBind = false">
      <div class="bind-popup">
        <div class="bind-popup__header">
          <div class="bind-popup__title">填写团队名称</div>
          <img class="bind-popup__character" src="/img/team/business-mascot.png" alt="">
        </div>
        <div class="bind-popup__body">
          <div class="bind-popup__description">
            <div class="bind-popup__description-line">邀请人绑定成功后将同步加入邀请人社区，无法修改;</div>
            <div class="bind-popup__description-line">请谨慎填写</div>
          </div>
          <input v-model="state.teamCode" class="bind-popup__input" type="text" placeholder="请输入名称">
          <div class="primary-btn bind-popup__submit" @click="bindTeam">完成</div>
        </div>
      </div>
    </div>

    <!-- 申请加入确认 -->
    <div v-if="state.showJoin" class="popup-mask" @click.self="state.showJoin = false">
      <div class="confirm-dialog">
        <div class="confirm-dialog__title">申请加入团队</div>
        <div class="confirm-dialog__msg">是否申请加入该团队？</div>
        <div class="confirm-dialog__actions">
          <div class="confirm-dialog__cancel" @click="state.showJoin = false">取消</div>
          <div class="confirm-dialog__ok" @click="joinTeam">确认</div>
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
import { getTeamList } from '../mock/team'

const route = useRoute()
const router = useRouter()
// 默认走 mock，带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
// 本地 /img/、data:、http 一律直出，不再拼原站 CDN（零原站请求）
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') || String(p).startsWith('data:') ? p : IMG + (String(p).startsWith('/') ? p : '/' + p)) : '')
const token = { value: '' }

const state = reactive({
  query: { page: 1, list_rows: 20, keyword: '' },
  list: [],
  status: 'normal', // loading | normal | empty | nomore
  showBind: false,
  showJoin: false,
  teamCode: '',
  itemInfo: {}
})
let loading = false

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

const load = async (isRefresh = false) => {
  if (loading) return
  if (!isRefresh && [ 'loading', 'nomore' ].includes(state.status)) return
  loading = true
  if (isRefresh || state.query.page === 1) { state.list = []; state.query.page = 1 }
  try {
    let rows, total, lastPage, perPage
    if (useMock.value) {
      const d = getTeamList({ ...state.query })
      rows = d.data; total = d.total; lastPage = d.last_page; perPage = d.per_page
    } else {
      const r = await fetch(`${API}/user/team_list`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ ...state.query }) }).then((x) => x.json())
      const d = r.data || {}
      rows = d.data || []; total = d.total || 0; lastPage = d.last_page || 0; perPage = d.per_page || state.query.list_rows
    }
    if (state.query.page === 1) state.list = []
    if (rows.length) state.list = [ ...state.list, ...rows ]
    state.status = 'normal'
    if (rows.length < perPage || state.query.page >= lastPage) state.status = 'nomore'
    if (total === 0) state.status = 'empty'
  } catch (e) {
    state.status = state.list.length ? 'nomore' : 'empty'
  } finally {
    loading = false
  }
}
const refresh = () => { state.query.page = 1; state.status = 'normal'; load(true) }
const loadMore = () => { state.query.page++; load() }
const openJoin = (item) => { state.itemInfo = item; state.showJoin = true }

const bindTeam = async () => {
  if (!state.teamCode) return showToast({ message: '请输入团队邀请码' })
  if (useMock.value) { state.showBind = false; showToast({ message: '绑定成功' }); return }
  try {
    const r = await fetch(`${API}/user/bind_join_team`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ team_code: state.teamCode }) }).then((x) => x.json())
    if (r.code === 1) { state.showBind = false; showToast({ message: '绑定成功' }) }
    else showToast({ message: r.msg || '绑定失败' })
  } catch (e) { showToast({ message: '网络错误' }) }
}
const joinTeam = async () => {
  if (useMock.value) { state.showJoin = false; showToast({ message: '申请成功' }); return }
  try {
    const r = await fetch(`${API}/user/join_team`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ team_id: state.itemInfo.id }) }).then((x) => x.json())
    if (r.code === 1) showToast({ message: '申请成功' })
    else showToast({ message: r.msg || '申请失败' })
  } catch (e) { showToast({ message: '网络错误' }) }
}

onMounted(async () => {
  if (!useMock.value) await ensureToken()
  load()
})

defineExpose({ loadMore })
</script>

<style scoped>
.team-page{min-height:100vh;background:#f5f8fb;padding-bottom:5rem;box-sizing:border-box}
.team-search{display:flex;width:100%;height:2.75rem;padding:.1875rem 1rem;box-sizing:border-box;align-items:center;justify-content:space-between;background:#fff}
.team-search__field{display:flex;min-width:0;flex:1;align-items:center;padding-left:.625rem;height:2.375rem;border:.0625rem solid #171717;border-radius:1.1875rem}
.team-search__icon{width:1.125rem;height:1.125rem;flex-shrink:0;opacity:.4}
.team-search__input{min-width:0;height:1.125rem;flex:1;margin-left:.3125rem;border:0;outline:none;color:#14151a;font-size:.8125rem;font-family:regular,sans-serif}
.team-search__button{display:flex;width:3.625rem;height:2.375rem;flex-shrink:0;align-items:center;justify-content:center;margin-left:.5rem;border-radius:1.1875rem;color:#fff;background:#184aef;font-size:.8125rem;font-weight:600}
.team-empty{display:flex;flex-direction:column;align-items:center;padding-top:9rem}
.team-empty__image{width:8rem;height:8rem;object-fit:contain}
.team-empty__text{margin-top:1rem;color:rgba(30,38,48,.5);font-size:.875rem}
.team-list{padding:.75rem 1rem}
.team-card{display:flex;align-items:center;justify-content:space-between;padding:.875rem;margin-bottom:.75rem;border-radius:.75rem;background:#fff}
.team-card__profile{display:flex;align-items:center;min-width:0}
.team-card__avatar{width:2.75rem;height:2.75rem;flex-shrink:0;border-radius:50%;object-fit:cover;background:#eee}
.team-card__name{margin-left:.75rem;font-size:.875rem;font-weight:600;color:#1e2630;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.team-card__action{flex-shrink:0;margin-left:.5rem;padding:.4rem .75rem;border-radius:1rem;background:#184aef;color:#fff;font-size:.75rem}
.list-state{text-align:center;color:#999;font-size:.75rem;padding:.75rem}
.team-footer{position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:10;width:23.4375rem;padding:.5rem 1rem calc(.5rem + env(safe-area-inset-bottom,0));background:#fff;box-sizing:border-box}
.team-footer__actions{display:flex;gap:.625rem}
.primary-btn{display:flex;align-items:center;justify-content:center;height:2.75rem;border-radius:1.375rem;background:#184aef;color:#fff;font-size:.875rem;font-weight:600;cursor:pointer}
.team-footer__button{flex:1;display:flex;align-items:center;justify-content:center;height:2.75rem;border-radius:1.375rem;background:#184aef;color:#fff;font-size:.9375rem;font-weight:600}
.team-footer__button--ghost{background:#f5f8fb;color:#184aef}
.popup-mask{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);padding:1rem;box-sizing:border-box}
.bind-popup{position:relative;display:flex;flex-direction:column;align-items:center;width:100%;padding:1.5rem 0 1.5rem;box-sizing:border-box;background:#fff;border-radius:1.125rem}
.bind-popup__header{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:2.5rem}
.bind-popup__title{font-size:1rem;font-weight:600;color:#1e2630;white-space:nowrap}
.bind-popup__character{position:absolute;right:-1rem;top:-2.25rem;width:2.5rem;height:2.5rem;object-fit:contain;pointer-events:none;opacity:.9}
.confirm-dialog{width:100%;padding:1.5rem;box-sizing:border-box;background:#fff;border-radius:1rem;text-align:center}
.confirm-dialog__title{font-size:1rem;font-weight:600;color:#1e2630}
.confirm-dialog__msg{margin-top:.75rem;font-size:.875rem;color:rgba(30,38,48,.6)}
.confirm-dialog__actions{display:flex;gap:.75rem;margin-top:1.5rem}
.confirm-dialog__cancel,.confirm-dialog__ok{flex:1;height:2.5rem;display:flex;align-items:center;justify-content:center;border-radius:1.25rem;font-size:.875rem;cursor:pointer}
.confirm-dialog__cancel{background:#f1f2f5;color:#1e2630}
.confirm-dialog__ok{background:#184aef;color:#fff}
.bind-popup__body{width:100%;padding:0 1.25rem;box-sizing:border-box;margin-top:1.25rem}
.bind-popup__description{margin-bottom:1rem;color:rgba(30,38,48,.5);font-size:.75rem;line-height:1.2rem}
.bind-popup__input{width:100%;height:2.75rem;padding:0 .875rem;box-sizing:border-box;border:.0625rem solid #eee;border-radius:.5rem;background:#f5f8fb;outline:none;font-size:.875rem}
.bind-popup__submit{width:100%;margin-top:1.25rem}
</style>
