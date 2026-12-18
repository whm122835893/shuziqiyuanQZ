<template>
  <div class="record-page">
    <!-- 顶部导航 -->
    <div class="navbar">
      <img class="navbar__back" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      <span class="navbar__title">兑换记录</span>
    </div>

    <!-- 记录列表 -->
    <div class="list" v-if="status !== 'empty'">
      <div class="record-item" v-for="(item, idx) in list" :key="item.order_id || idx">
        <div class="record-item__info">
          <div class="record-item__name">{{ item.goods_name }}*{{ item.number }}</div>
          <div class="record-item__cost"> 消耗{{ item.crystal_number }}DO币 </div>
        </div>
        <div class="record-item__time">{{ fmtTime(item.create_time) }}</div>
      </div>
      <div class="list-state">{{ status === 'loading' ? '加载中...' : status === 'nomore' && list.length ? '没有更多了' : '' }}</div>
    </div>

    <!-- 空态 -->
    <div class="state-box" v-else>
      <img class="state-box__image" src="/img/common/empty.png" alt="">
      <div class="state-box__text">暂无兑换记录</div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, reactive, onMounted, onActivated } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/shop/index')
}

const API = API_BASE
const token = ref('')
const state = reactive({ list: [], status: 'normal', query: { page: 1, list_rows: 15 } })
const list = ref([])
const status = ref('normal')
const sync = () => { list.value = state.list; status.value = state.status }

const fmtTime = (ts) => {
  if (!ts) return ''
  const n = Number(ts)
  const d = n > 1e12 ? new Date(n) : new Date(n * 1000)
  if (isNaN(d.getTime())) return ''
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const isPreview = () => new URLSearchParams(location.hash.split('?')[1] || '').get('preview') === '1'

const load = async (q) => {
  if (['loading', 'nomore'].includes(state.status)) return
  state.status = 'loading'; sync()
  if (isPreview()) {
    const rows = [
      { order_id: '1', goods_name: '星际探索者·典藏版', number: 2, crystal_number: 40, create_time: 1765449600 },
      { order_id: '2', goods_name: '潮流先锋·限量款', number: 1, crystal_number: 50, create_time: 1765363200 },
      { order_id: '3', goods_name: '数字艺术·纪念卡', number: 5, crystal_number: 500, create_time: 1765276800 },
      { order_id: '4', goods_name: '未来之城·珍藏', number: 1, crystal_number: 10, create_time: 1765190400 }
    ]
    state.query = q
    state.list = q.page === 1 ? rows : []
    state.status = rows.length < q.list_rows || q.page >= 1 ? 'nomore' : 'normal'
    sync()
    return
  }
  try {
    const r = await fetch(`${API}/crystal_goods/exchangeRecord`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify(q)
    }).then((x) => x.json())
    const d = r.data || {}
    const total = Number(d.total) || 0
    const perPage = Number(d.per_page) || 15
    const lastPage = Number(d.last_page) || 0
    const rows = d.data || []
    if (q.page === 1) state.list = []
    if (rows.length) { state.query = q; state.list = [...state.list, ...rows] }
    state.status = total === 0 ? 'empty' : (rows.length < perPage || q.page >= lastPage ? 'nomore' : 'normal')
  } catch (e) {
    if (q.page === 1) state.status = 'empty'
  }
  sync()
}
const refresh = () => {
  state.status = 'normal'; state.list = []; state.query.page = 1; sync()
  load({ ...state.query })
}
const loadMore = () => {
  const q = { ...state.query, page: state.query.page + 1 }
  load(q)
}
const onScroll = () => {
  const el = document.documentElement
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) loadMore()
}

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  if (isPreview()) { load({ ...state.query }); return }
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* ignore */ }
  load({ ...state.query })
})
onActivated(() => { /* keep-alive 复用时数据保持 */ })
</script>

<style scoped>
.record-page{min-height:100vh;background:#fff}
.navbar{position:relative;display:flex;align-items:center;justify-content:center;height:2.75rem;background:#fff;border-bottom:.03125rem solid #f0f0f0}
.navbar__back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem;cursor:pointer}
.navbar__title{font-size:.9375rem;font-weight:600;color:#1e2630}
.list{padding:.75rem 1rem 0}
.record-item{width:100%;height:3.875rem;box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between;padding:.625rem .75rem;margin-bottom:.5rem;border-radius:.5rem;background-color:#fff;box-shadow:0 0 .375rem rgba(0,0,0,.03)}
.record-item__info{min-width:0;flex:1;margin-right:.75rem}
.record-item__name{overflow:hidden;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#1e2630;text-overflow:ellipsis;white-space:nowrap}
.record-item__cost{overflow:hidden;margin-top:.375rem;font-size:.6875rem;line-height:1rem;color:#1e2630;text-overflow:ellipsis;white-space:nowrap}
.record-item__time{width:6.75rem;flex:0 0 6.75rem;margin-top:.25rem;font-size:.6875rem;line-height:1rem;color:#1e2630;text-align:right;opacity:.5;white-space:nowrap}
.list-state{text-align:center;color:rgba(0,0,0,.4);font-size:.6875rem;padding:.75rem 0}
.state-box{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.state-box__image{width:7.375rem;height:7.5rem;object-fit:contain}
.state-box__text{margin-top:.75rem;font-size:.8125rem;color:rgba(0,0,0,.4)}
</style>
