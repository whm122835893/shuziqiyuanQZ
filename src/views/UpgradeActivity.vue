<template>
  <div class="w-container">
    <!-- 顶部导航（源码 Al header：背景=hero 图 + number-safe-back 返回键） -->
    <div class="xh-navbar-inner" :style="{ backgroundImage: `url(/img/synthesis/upgrade-activity-hero.png)` }">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <div class="upgrade-activity">
      <!-- 标题区（覆盖在 hero 背景上） -->
      <div class="upgrade-activity__intro">
        <div class="upgrade-activity__title">升级活动</div>
        <div class="upgrade-activity__subtitle">参与升级，解锁专属数字藏品</div>
      </div>

      <!-- 活动列表（真实接口 POST /Synthesis/upCollectionList 当前 data:[] → 空态；有数据时渲染活动卡） -->
      <div class="upgrade-activity__list-wrap">
        <div class="upgrade-activity__list">
          <div v-for="a in list" :key="a.id" class="activity-card" @click="onActivity(a)">
            <img class="activity-card__image" :src="a.main_image" alt="">
            <div class="activity-card__content">
              <div class="activity-card__status" :style="{ backgroundColor: a.statusBg }">
                <img class="activity-card__status-icon" :src="a.statusIcon" alt="">
                <text>{{ a.statusText }}</text>
              </div>
              <div class="activity-card__name">{{ a.name }}</div>
              <div class="activity-card__time">{{ fmt(a.play_info.start_time) }} 至 {{ fmt(a.play_info.end_time) }}</div>
            </div>
          </div>

          <!-- 空态（源码 P 组件：empty-image draw-code-empty.png + 暂无活动） -->
          <div v-if="!list.length" class="empty upgrade-activity__empty">
            <img class="empty__image" src="/img/common/draw-code-empty.png" alt="">
            <text class="empty-text">暂无活动</text>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { API_BASE } from '../config'
import { activityList as mockActivityList } from '../mock/upgrade'

const router = useRouter()
const route = useRoute()
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/synthesis/index')
}

/**
 * 升级活动列表：默认走 mock（src/mock/upgrade.js），带 ?real=1 才走真实接口。
 * 真实接口：POST /api/Synthesis/upCollectionList {page:1, list_rows:20}
 * 原站实测返回（2026-12-10）：{code:1, msg:"可升级藏品", data:[]}（空）
 * 字段结构：list[{id, name, main_image, play_id, play_info:{start_time, end_time}}]
 */
const useMock = computed(() => route.query.real !== '1')
const list = ref([])

// 源码状态映射：0 未开始(rgba(30,38,48,1)/time) 1 进行中(rgba(24,74,239,1)/hot) 2 已结束(rgba(177,177,177,1)/time)
const STATUS = {
  0: { text: '未开始', bg: 'rgba(30,38,48,1)', icon: '/img/icon/synthesis-status-upcoming.png' },
  1: { text: '进行中', bg: 'rgba(24,74,239,1)', icon: '/img/icon/synthesis-status-active.png' },
  2: { text: '已结束', bg: 'rgba(177,177,177,1)', icon: '/img/icon/synthesis-status-upcoming.png' }
}
const statusOf = (item) => {
  const now = Date.now()
  const s = item.play_info.start_time * 1000
  const e = item.play_info.end_time * 1000
  const code = now < s ? 0 : now > e ? 2 : 1
  return { statusText: STATUS[code].text, statusBg: STATUS[code].bg, statusIcon: STATUS[code].icon }
}

// 源码时间格式 yyyy.mm.dd hh:MM
const fmt = (ts) => {
  const d = new Date(/^\d{10}$/.test(String(ts)) ? Number(ts) * 1000 : Number(ts))
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// 点击活动卡 → 升级详情（源码：v.go({name:'CollectionUpgradeDetail', query:{id}})）
const onActivity = (a) => {
  router.push({ path: '/pages/collectionUpgrade/detail', query: { id: a.play_id || a.id } })
}

const load = async () => {
  if (useMock.value) {
    list.value = mockActivityList.map((it) => ({ ...it, ...statusOf(it) }))
    return
  }
  try {
    const r = await fetch(`${API_BASE}/Synthesis/upCollectionList`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: 1, list_rows: 20 })
    }).then((x) => x.json())
    const raw = Array.isArray(r.data) ? r.data : (r.data?.list || [])
    list.value = raw.map((it) => ({ ...it, ...statusOf(it) }))
  } catch (e) {
    // 兜底仍用 mock，保证有内容展示
    list.value = mockActivityList.map((it) => ({ ...it, ...statusOf(it) }))
  }
}

onMounted(load)
</script>

<style scoped>
/* ===== w-container 页面壳（源码 Al：bg-color rgba(244,247,252,1) + bg-image 750rpx auto 铺顶） ===== */
.w-container{display:flex;flex-direction:column;min-height:100vh;overflow:hidden;background-color:#f4f7fc;
  background-image:url(/img/synthesis/upgrade-activity-hero.png);background-size:100% auto;background-repeat:no-repeat;background-position:top}

/* 顶部导航（源码 xh-navbar：背景=hero 图，与页面背景衔接） */
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem;background-size:100% auto;background-repeat:no-repeat;background-position:top}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}

/* ===== 主体（源码 pages/collectionUpgrade/index.css 原值） ===== */
.upgrade-activity{display:flex;box-sizing:border-box;height:calc(100vh - 2.75rem);flex-direction:column;
  padding-top:1.75rem;overflow:hidden}
.upgrade-activity__intro{margin-left:1.125rem}
.upgrade-activity__title{width:9.0625rem;height:3.625rem;color:#000;font-family:ttf-HYX,serif;font-size:2.375rem;
  font-weight:400;line-height:3.625rem;white-space:nowrap}
.upgrade-activity__subtitle{width:9.75rem;height:1.0625rem;color:rgba(20,21,26,.5);font-family:regular,sans-serif;
  font-size:.75rem;font-weight:400;line-height:1.0625rem;white-space:nowrap}
.upgrade-activity__list-wrap{height:0;min-height:0;margin-top:5.25rem;overflow:hidden;flex:1 1 auto;overflow-y:auto}
.upgrade-activity__list{display:flex;box-sizing:border-box;min-height:100%;flex-direction:column;gap:.625rem;
  padding:0 1rem 2rem}

/* 活动卡（有数据时渲染，样式取源码原值） */
.activity-card{display:flex;box-sizing:border-box;width:21.4375rem;height:6.5rem;padding:.4375rem;overflow:hidden;
  background:#fff;border:.06349rem solid rgb(235,235,235);border-radius:.5rem;cursor:pointer}
.activity-card:active{opacity:.88}
.activity-card__image{width:5.5rem;height:5.5rem;border-radius:.5rem;flex-shrink:0;object-fit:cover}
.activity-card__content{min-width:0;margin-left:.8125rem;padding-top:.625rem;flex:1}
.activity-card__status{display:flex;width:3.0625rem;height:1rem;align-items:center;justify-content:center;gap:.125rem;
  color:#fff;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;border-radius:.5rem}
.activity-card__status-icon{display:block;width:.5rem;height:.5rem;flex-shrink:0}
.activity-card__name{width:13rem;margin-top:.5rem;overflow:hidden;color:#1e2630;font-family:semibold,sans-serif;
  font-size:.875rem;font-weight:600;line-height:1.25rem;text-overflow:ellipsis;white-space:nowrap}
.activity-card__time{width:13rem;margin-top:.4375rem;overflow:hidden;color:rgba(30,38,48,.5);
  font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem;text-overflow:ellipsis;
  white-space:nowrap}

/* 空态（源码 P 组件 + upgrade-activity__empty 覆盖） */
.empty{display:flex;align-items:center;flex-direction:column}
.upgrade-activity__empty{margin-top:4.6875rem}
.upgrade-activity__empty .empty__image{width:5.5625rem;height:6.4375rem;object-fit:contain}
.upgrade-activity__empty .empty-text{margin-top:.5625rem;color:#1e2630;font-family:regular,sans-serif;
  font-size:.6875rem;font-weight:400;line-height:1rem;text-align:center}
</style>
