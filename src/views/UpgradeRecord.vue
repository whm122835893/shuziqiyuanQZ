<template>
  <div class="w-container">
    <!-- 顶部导航（源码 Al：标题「升级记录」白底 + number-safe-back） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        <span class="nav-title">升级记录</span>
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <div class="record-list" ref="scrollEl" @scroll="onScroll">
      <div v-for="item in list" :key="item.id" class="record-item">
        <img class="record-item__cover" :src="coverOf(item)" alt="">
        <div class="record-item__content">
          <div class="record-item__header">
            <text class="record-item__status">{{ Number(item.result_status) === 1 ? '升级成功' : '升级失败' }}</text>
            <text class="record-item__time">{{ fmtTime(item.create_time) }}</text>
          </div>
          <text class="record-item__meta">{{ Number(item.result_status) === 1 ? (' 获得藏品：' + (namesOf(item.result) || '无')) : '未获得藏品' }}</text>
          <text class="record-item__meta">{{ ' 销毁藏品：' + namesOf(item.consume) }}</text>
        </div>
      </div>

      <!-- 加载状态（源码 P 组件） -->
      <div v-if="status === 'loading'" class="load-status">加载中…</div>
      <div v-if="status === 'empty' && !list.length" class="record-empty">
        <img class="record-empty__image" src="/img/common/draw-code-empty.png" alt="">
        <text class="record-empty__text">暂无升级记录</text>
      </div>
      <div v-if="status === 'nomore' && list.length" class="load-status">没有更多了</div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 升级记录 · pages/collectionUpgrade/record（组件 Ii，scope data-v-27308899）
 * 真实接口：POST /synthesis/recordList {type:2,page,list_rows:15} → data{total,data,last_page,per_page}
 * 源码逻辑：page=1 清空；追加；o.length<per_page 或 page>=last_page → NO_MORE；total=0 → EMPTY
 * 封面：result_status=1 取 result[0].main_image || consume[0].main_image，否则 failure.png
 * 默认走 mock（src/mock/upgrade.js），带 ?real=1 才走上述真实接口。
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { recordList as mockRecordList } from '../mock/upgrade'

const route = useRoute()
const router = useRouter()
// 默认走 mock（src/mock/upgrade.js），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
// 本地 /img/ 直接返回，不再拼原站 CDN
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + (String(p).startsWith('/') ? p : '/' + p)) : '')
const FAILURE_IMG = '/img/upgrade/upgrade-result-failure.png'

const token = { value: '' }
const scrollEl = ref(null)
const list = ref([])
const status = ref('normal') // loading | normal | empty | nomore（初始 normal 避免首屏 guard 自锁）
const query = reactive({ type: 2, page: 1, list_rows: 15 })
let loading = false

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

const namesOf = (arr = []) => (arr || []).map((x) => x.name).filter(Boolean).join('、')
const coverOf = (item) => {
  if (Number(item.result_status) !== 1) return FAILURE_IMG
  const img = item.result?.[0]?.main_image || item.consume?.[0]?.main_image
  return img ? imgUrl(img) : '/img/common/shen-fail.png'
}
const fmtTime = (val) => {
  const n = Number(val)
  const ts = Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : NaN
  const d = new Date(ts)
  if (isNaN(d.getTime())) return String(val ?? '')
  const p = (x) => String(x).padStart(2, '0')
  return `${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const load = async (isRefresh = false) => {
  if (loading) return
  if (!isRefresh && [ 'loading', 'nomore' ].includes(status.value)) return
  loading = true
  status.value = 'loading'
  if (isRefresh || query.page === 1) list.value = []
  try {
    let rows, total, lastPage, perPage
    if (useMock.value) {
      rows = mockRecordList
      total = mockRecordList.length; lastPage = 1; perPage = query.list_rows
    } else {
      const r = await fetch(`${API}/synthesis/recordList`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ ...query }) }).then((x) => x.json())
      const d = r.data || {}
      rows = d.data || []; total = d.total || 0; lastPage = d.last_page || 0; perPage = d.per_page || query.list_rows
    }
    if (query.page === 1) list.value = []
    if (rows.length) list.value = [...list.value, ...rows]
    status.value = 'normal'
    if (rows.length < perPage || query.page >= lastPage) status.value = 'nomore'
    if (total === 0) status.value = 'empty'
  } catch (e) {
    status.value = list.value.length ? 'nomore' : 'empty'
  } finally {
    loading = false
  }
}

const onScroll = (e) => {
  const el = e.target
  if (status.value !== 'nomore' && el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
    query.page += 1
    load()
  }
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/collectionUpgrade/index')
}

onMounted(async () => {
  if (!useMock.value) await ensureToken()
  load()
})
</script>

<style scoped>
.w-container{display:flex;flex-direction:column;height:100vh;overflow:hidden;background:#fff}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.9375rem;background:#fff;border-bottom:.03125rem solid #f0f0f0}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.nav-title{color:#000;font-family:semibold,sans-serif;font-size:.9375rem;font-weight:600}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}

.record-list{box-sizing:border-box;flex:1;overflow-y:auto;padding:.875rem 1rem 0}
.record-item{width:100%;height:5.375rem;box-sizing:border-box;display:flex;align-items:center;padding:.6875rem;margin-bottom:.5rem;border:.0625rem solid #ebebeb;border-radius:.5rem;background-color:#fff}
.record-item__cover{width:3.875rem;height:3.875rem;border-radius:.25rem;flex-shrink:0;object-fit:cover}
.record-item__content{min-width:0;flex:1;margin-left:.5rem;display:flex;flex-direction:column}
.record-item__header{display:flex;align-items:center;justify-content:space-between}
.record-item__status{min-width:0;overflow:hidden;margin-right:.5rem;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;letter-spacing:0;color:#1e2630;text-overflow:ellipsis;white-space:nowrap}
.record-item__time,.record-item__meta{font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem;letter-spacing:0;color:#1e2630;opacity:.5}
.record-item__time{flex-shrink:0;text-align:right;white-space:nowrap}
.record-item__meta{display:block;overflow:hidden;margin-top:.375rem;text-overflow:ellipsis;white-space:nowrap}
.load-status{display:flex;align-items:center;justify-content:center;padding:1rem 0;color:#999;font-family:regular,sans-serif;font-size:.75rem}
.record-empty{display:flex;align-items:center;flex-direction:column;margin-top:4.6875rem}
.record-empty__image{width:5.5625rem;height:6.4375rem;object-fit:contain}
.record-empty__text{margin-top:.5625rem;color:#1e2630;font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem;text-align:center}
</style>
