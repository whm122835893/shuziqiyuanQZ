<template>
  <div class="record-container">
    <!-- 顶部导航（源码 M：title 中奖记录 白字，左槽自定义白色返回键，背景=页面蓝色渐变） -->
    <div class="record-navbar">
      <div class="left">
        <button class="back" aria-label="返回" @click="onBack">
          <img class="back-icon" src="/img/lottery/record-back.png" alt="">
        </button>
      </div>
      <div class="center"><div class="title">中奖记录</div></div>
      <div class="right"></div>
    </div>
    <div class="record-navbar-placeholder"></div>

    <div class="record-page">
      <!-- 中奖统计（真实接口 /lottery/statistics 当前 data:[] → mock 兜底，标注见 script） -->
      <div class="summary">
        <div class="summary-title">{{ summaryTitle }}</div>
        <template v-if="summaryList.length">
          <div v-for="(row, i) in summaryList" :key="i" class="summary-row"
            :style="{ color: levelColor(row.level_name || row.name) }">
            <text class="summary-label">{{ row.level_name || row.name }}</text>
            <text class="summary-count">{{ row.num }}次</text>
          </div>
        </template>
        <div v-else class="empty record-empty summary-empty">
          <img class="empty__image" src="/img/common/empty-state.png" alt="">
          <text class="empty-text">暂无中奖统计</text>
        </div>
      </div>

      <!-- 中奖记录表（真实接口 /lottery/record 当前 total:0 → mock 兜底） -->
      <div class="record-table">
        <div class="table-header table-columns">
          <text>编号</text>
          <text>抽奖时间</text>
          <text>抽奖结果</text>
        </div>
        <div class="table-body">
          <div v-for="(row, i) in recordList" :key="i" class="record-row table-columns">
            <text class="record-number">{{ i + 1 }}</text>
            <text class="record-time">{{ fmt(row.create_time) }}</text>
            <text class="record-result" :style="{ color: levelColor(row.lottery_lv) }">{{ row.lottery_lv || '谢谢参与' }}</text>
          </div>
        </div>
        <div v-if="!recordList.length" class="empty record-empty table-empty">
          <img class="empty__image" src="/img/common/empty-state.png" alt="">
          <text class="empty-text">暂无中奖记录</text>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  statistics as mockStatistics,
  records as mockRecords
} from '../mock/lottery'

const route = useRoute()
const router = useRouter()
// 默认走 mock（src/mock/lottery.js），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/lottery/index')
}

const API = API_BASE
const token = ref('')
const summaryList = ref([])
const recordList = ref([])

// 抽奖记录：默认走 mock（src/mock/lottery.js），带 ?real=1 才走真实接口
// 原站实测（2026-12-11）statistics/record 均空，mock 用于展示版式。

// 源码 u()：结果文字颜色——一等奖红、谢谢惠顾/谢谢参与橙、其余黑
const levelColor = (name) => {
  if (name === '一等奖') return '#de0b14'
  if (name && name !== '谢谢惠顾' && name !== '谢谢参与') return '#000'
  return '#e47121'
}

// 源码 m()：dayjs YYYY-MM-DD HH:mm:ss（秒级时间戳 ×1000）
const fmt = (ts) => {
  if (!ts) return '--'
  const d = new Date(ts < 1e12 ? ts * 1000 : ts)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

// 源码：标题取路由 query.name（encodeURIComponent），否则 --
const summaryTitle = ref('--')

const loadData = async () => {
  let lotteryId = Number(route.query.id || 0) || 1
  if (useMock.value) {
    summaryList.value = mockStatistics.slice()
    recordList.value = mockRecords.slice()
    return
  }
  try {
    const s = await fetch(`${API}/lottery/statistics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ lottery_id: lotteryId })
    }).then((x) => x.json())
    if (s.code === 1 && s.data?.length) summaryList.value = s.data
    const r = await fetch(`${API}/lottery/record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ type: 10, lottery_id: lotteryId, page: 1 })
    }).then((x) => x.json())
    if (r.code === 1 && r.data?.data?.length) recordList.value = r.data.data
  } catch (e) { /* 走 mock 兜底 */ }
  if (!summaryList.value.length) summaryList.value = mockStatistics.slice()
  if (!recordList.value.length) recordList.value = mockRecords.slice()
}

onMounted(async () => {
  const name = String(route.query.name || '')
  try { summaryTitle.value = decodeURIComponent(name) || '数字起源币福利抽奖' } catch { summaryTitle.value = name || '数字起源币福利抽奖' }
  if (!useMock.value) {
    try {
      const r = await fetch(`${API}/user/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
      }).then((x) => x.json())
      token.value = r.data?.userinfo?.token || ''
    } catch (e) { /* 401 时走 mock 兜底 */ }
  }
  loadData()
})
</script>

<style scoped>
/* ===== 页面容器（源码 .record-container：蓝→白 100vh 渐变） ===== */
.record-container{min-height:100vh;box-sizing:border-box;
  background-image:linear-gradient(180deg,#1a51f7,#fff);background-size:100% 100vh;
  background-repeat:no-repeat}

/* 导航（源码 record-navbar：白字标题 + 白色返回键，浮在渐变上） */
.record-navbar{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem}
.record-navbar .left,.record-navbar .right{flex:1;flex-shrink:0;display:flex;align-items:center}
.record-navbar .left{justify-content:flex-start}
.record-navbar .center{display:flex;align-items:center;height:2.75rem}
.record-navbar .center .title{display:block;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;
  line-height:1.375rem;color:#fff;max-width:9.375rem;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.record-navbar-placeholder{height:2.75rem;flex-shrink:0}
.back{display:flex;align-items:center;width:2.25rem;height:2.75rem;padding-left:.1875rem;margin:0;padding:0;
  padding-left:.1875rem;background:transparent;border:0;cursor:pointer}
.back .back-icon{width:1rem;height:1rem}

/* 主体（源码原值） */
.record-page{box-sizing:border-box;min-height:100%;padding:.5625rem 1rem 1.25rem}

/* 中奖统计卡（源码：粉→青渐变底 + 白色行卡） */
.summary{box-sizing:border-box;padding:.8125rem .6875rem 1.0625rem .75rem;border-radius:.75rem;
  background:linear-gradient(89.894deg,#ffe1e4,#dffefe 51.4689%,#d7fff2)}
.summary-title{display:block;margin:0 .3125rem .6875rem;color:#1b52f8;font-size:1.125rem;font-weight:600;
  line-height:1.5625rem;overflow-wrap:anywhere}
.summary-row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;min-height:3.25rem;
  box-sizing:border-box;padding:.75rem;border-radius:.75rem;background:#fff}
.summary-row+.summary-row{margin-top:.625rem}
.summary-label,.summary-count{font-size:1rem;font-weight:600;line-height:1.375rem}
.summary-label{min-width:0;overflow-wrap:anywhere}
.summary-count{flex-shrink:0;padding-right:.0625rem}

/* 记录表（源码：白卡 + 蓝头 18%/54%/28% 三列） */
.record-table{margin-top:1rem;overflow:hidden;border-radius:.75rem;background:#fff;padding-bottom:1.375rem}
.table-columns{display:grid;grid-template-columns:18% 54% 28%;align-items:center}
.table-header{min-height:2.875rem;padding:0 .25rem;background:#1b52f8;color:#fff;font-size:.8125rem;
  font-weight:400;line-height:1.125rem;text-align:center}
.table-header>:last-child{text-align:right;padding-right:1rem}
.table-body{padding:0 .25rem}
.record-row{min-height:2.875rem;box-sizing:border-box;border-bottom:.03125rem solid #eee;padding:.625rem 0;
  color:#000;font-size:.8125rem;font-weight:600;line-height:1.125rem}
.record-number,.record-time{min-width:0;text-align:center;overflow-wrap:anywhere}
.record-result{min-width:0;padding:0 1rem 0 .3125rem;text-align:right;font-size:.875rem;font-weight:600;
  line-height:1.25rem;overflow-wrap:anywhere}

/* 空态（源码 w-empty：empty-state.png 7.375×7.5rem） */
.empty{display:flex;align-items:center;flex-direction:column}
.summary-empty{padding-top:9.8125rem}
.table-empty{padding-top:1rem}
.empty__image{width:7.375rem;height:7.5rem;object-fit:contain}
.empty-text{margin-top:.75rem;color:rgba(0,0,0,.3);font-size:.9375rem;font-weight:400;line-height:1.3125rem;
  text-align:center}
</style>
