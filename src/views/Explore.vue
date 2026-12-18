<script setup>
import { ref, reactive, computed, nextTick, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  seriesList as mockSeries,
  marketList,
  top10List as mockTop10,
  getMarketList
} from '../mock/market'

const route = useRoute()
const router = useRouter()

/* ===== 数据（全部 mock，零原站依赖）=====
 * 原站数据为空态；复刻工程按统一 mock 模式填充，字段对齐源码行卡片。 */
/* ===== 榜单走势线：对齐原站 marketTrendCanvas 绘制算法 =====
 * 原站：数据 [yesterday_min_price, ...zst_list] → min-max 归一化 →
 * 二次贝塞尔取相邻点中点平滑 → 线下渐变填充(0.4→0) → 红涨绿跌 → 末端实心点。
 * 工程用 SVG 复刻同一算法；数据源用 mock 的 trend 序列，涨跌方向由首末值推断。 */
const TREND_W = 85.5   // 原站 171rpx（1rem=16px, 750rpx=375px）
const TREND_H = 46     // 原站 92rpx
const TREND_PAD = 4    // 原站 8rpx
const buildTrend = (m) => {
  const arr = (m.trend || []).map(Number).filter(Number.isFinite)
  if (!arr.length) return null
  const pts = arr.length === 1 ? [arr[0], arr[0]] : arr
  const iw = TREND_W - 2 * TREND_PAD
  const ih = TREND_H - 2 * TREND_PAD
  const mx = Math.max(...pts), mn = Math.min(...pts)
  const mg = mx - mn || 1
  const color = pts[pts.length - 1] >= pts[0] ? '#E64B4B' : '#13C38C'  // 涨红 / 跌绿
  const h = pts.map((v, j) => ({
    x: TREND_PAD + j * (iw / (pts.length - 1)),
    y: TREND_PAD + ih - (v - mn) / mg * ih
  }))
  let d = `M ${h[0].x} ${h[0].y}`
  for (let t = 0; t < h.length - 1; t++) {
    const a = h[t], b = h[t + 1]
    d += ` Q ${a.x} ${a.y} ${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`
  }
  const last = h[h.length - 1]
  d += ` L ${last.x} ${last.y}`
  const fillD = `${d} L ${TREND_PAD + iw} ${TREND_PAD + ih} L ${TREND_PAD} ${TREND_PAD + ih} Z`
  return { d, fillD, color, endX: last.x, endY: last.y, gradId: `trend-grad-${m.id}` }
}

const seriesList = ref([...mockSeries])   // 系列胶囊
const top10List = ref([...mockTop10].map((m) => ({ ...m, tv: buildTrend(m) })))  // Top10 榜单（横滑）
const list = ref([...marketList])         // 当前列表（按 tab/系列/排序过滤后）

const seriesId = ref(0)
const pickSeries = (id) => { seriesId.value = id; refreshList() }

// 收藏态（本地维护，点收藏心即时切换；"我的关注" tab 据此增减）
const liked = reactive(new Map(marketList.map((it) => [it.id, it.is_like === 1])))
const toggleLike = (it, e) => {
  if (e) e.stopPropagation()
  liked.set(it.id, !liked.get(it.id))
  refreshList()
}
const isLiked = (it) => !!liked.get(it.id)

/** 重新计算列表（tab + 系列 + 排序），关注 tab 依据当前收藏态实时过滤 */
const refreshList = () => {
  let rows
  if (isFollowTab.value) {
    rows = marketList.filter((it) => isLiked(it))
  } else {
    rows = getMarketList({ tab: 'activity', seriesId: seriesId.value, sortKey: '', sortDir: 0 })
  }
  if (sortKey.value && sortDir.value) {
    const field = sortKey.value === 'price' ? 'min_price' : 'sale_count'
    rows = [...rows].sort((a, b) => {
      const av = Number(a[field]) || 0, bv = Number(b[field]) || 0
      return sortDir.value === 1 ? av - bv : bv - av
    })
  }
  list.value = rows.map((it) => ({ ...it, is_like: isLiked(it) }))
}

/** 点行卡片 → 市场挂单列表（源码 v.go MarketList {id, model}） */
const goDetail = (it) => {
  router.push({ path: '/pages/market/list/index', query: { id: String(it.id), model: String(it.goods_type || 2) } })
}

/* ===== 顶部标题 tabs（源码 tabsList）===== */
const tabsList = [
  { lable: '我的关注', series_id: -2, goods_type: 2, id: 2 },
  { lable: '活动市场', series_id: 0, goods_type: 2, id: 0 },
]
const currentTabsId = ref(0)
const itemEls = ref([])
const innerEl = ref(null)
const lineLeft = ref(0)

/* ===== 排序（源码 sort 逻辑：0 无 → 1 升 → 2 降 循环）===== */
const sorts = [
  { label: '地板价', field: 'min_price', key: 'price' },
  { label: '成交量', field: 'sale_count', key: 'volume' },
]
const sortKey = ref('')
const sortDir = ref(0)
const arrowSrc = (key, dir) => {
  const state = sortKey.value === key && sortDir.value === (dir === 'up' ? 1 : 2)
  return `/img/market/sort-${dir}-${state ? 'active' : 'inactive'}.png`
}
const toggleSort = (item) => {
  if (sortKey.value === item.key) {
    sortDir.value = (sortDir.value + 1) % 3
    if (sortDir.value === 0) sortKey.value = ''
  } else {
    sortKey.value = item.key
    sortDir.value = 1
  }
  refreshList()
}

const activeTab = computed(() => tabsList.find(t => t.id === currentTabsId.value))
const isFollowTab = computed(() => currentTabsId.value === 2)

const switchTab = (t) => {
  if (t.id === currentTabsId.value) return
  currentTabsId.value = t.id
  sortKey.value = ''
  sortDir.value = 0
  refreshList()
  nextTick(updateLine)
}
const updateLine = () => {
  const i = tabsList.findIndex(t => t.id === currentTabsId.value)
  const el = itemEls.value[i]
  if (el) lineLeft.value = el.offsetLeft + el.offsetWidth / 2
}

onMounted(() => { refreshList(); nextTick(updateLine) })
</script>

<template>
  <div class="index-page market-page">
    <div class="market-header">
      <div class="market-tabs">
        <div class="market-tabs__tabs">
          <div class="w-tabs">
            <div class="inner" ref="innerEl">
              <div v-for="(t, i) in tabsList" :key="t.id" :ref="el => (itemEls[i] = el)"
                class="item" :class="{ active: currentTabsId === t.id }"
                @click="switchTab(t)">{{ t.lable }}</div>
              <div class="line" :style="{ left: lineLeft + 'px' }"></div>
            </div>
          </div>
        </div>
        <img class="market-brand" src="/img/market/market-header-brand.png" alt="DO+ DIGITAL ORIGIN">
      </div>

      <!-- 我的关注 -->
      <template v-if="isFollowTab">
        <div class="market-follow-sort">
          <div class="sort-bar-items">
            <div class="sort-title"><text>藏品名称</text><div class="sort-divider"></div><text>发行流通</text></div>
            <div v-for="s in sorts" :key="s.key" class="sort-item" :class="{ active: sortKey === s.key }" @click="toggleSort(s)">
              <text>{{ s.label }}</text>
              <div class="sort-arrows sort-arrows--image">
                <img :src="arrowSrc(s.key, 'up')" alt=""><img :src="arrowSrc(s.key, 'down')" alt="">
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 活动市场（默认） -->
      <template v-else-if="currentTabsId === 0">
        <!-- Top10 榜单（横滑，源码 market-ranking-card） -->
        <div class="ranking-scroll" v-if="top10List.length">
          <div class="ranking-scroll__list">
            <div v-for="m in top10List" :key="m.id" class="ranking-card" @click="goDetail(m)">
              <div class="ranking-card__rank">
                <img class="ranking-card__chevron" src="/img/market/market-ranking-chevron.png" alt="">
                <text class="ranking-card__rank-text">TOP{{ m.rank }}</text>
                <img class="ranking-card__barcode" src="/img/market/market-ranking-barcode.png" alt="">
              </div>
              <div class="ranking-card__body">
                <div class="ranking-card__top">
                  <img class="ranking-card__image" :src="m.image" alt="">
                  <div class="ranking-card__content">
                    <div class="ranking-card__name">{{ m.name }}</div>
                    <div class="ranking-card__meta">{{ m.series_name }} · 成交 {{ m.sale_count }}</div>
                  </div>
                </div>
                <div class="ranking-card__bottom">
                  <div class="ranking-card__left">
                    <div class="ranking-card__price"><text class="ranking-card__currency">¥</text>{{ m.min_price }}</div>
                    <div class="ranking-card__action">去下单</div>
                  </div>
                  <svg v-if="m.tv" class="ranking-card__trend" viewBox="0 0 85.5 46" preserveAspectRatio="none">
                    <defs>
                      <linearGradient :id="m.tv.gradId" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" :stop-color="m.tv.color" stop-opacity="0.4"/>
                        <stop offset="1" :stop-color="m.tv.color" stop-opacity="0"/>
                      </linearGradient>
                    </defs>
                    <path :d="m.tv.fillD" :fill="`url(#${m.tv.gradId})`"/>
                    <path :d="m.tv.d" fill="none" :stroke="m.tv.color" stroke-width="2"/>
                    <circle :cx="m.tv.endX" :cy="m.tv.endY" r="2" :fill="m.tv.color"/>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="series-scroll">
          <div class="series-scroll__list">
            <div class="series-chip" :class="{ 'is-active': seriesId === 0 }" @click="pickSeries(0)">全部</div>
            <div v-for="s in seriesList" :key="s.series_id" class="series-chip"
              :class="{ 'is-active': seriesId === s.series_id }" @click="pickSeries(s.series_id)">
              {{ s.series_name }}<text v-if="s.is_tui === 1" class="series-chip__recommend">推荐</text>
            </div>
          </div>
        </div>
        <div class="sort-bar-items">
          <div class="sort-title"><text>藏品名称</text><div class="sort-divider"></div><text>发行流通</text></div>
          <div v-for="s in sorts" :key="s.key" class="sort-item" :class="{ active: sortKey === s.key }" @click="toggleSort(s)">
            <text>{{ s.label }}</text>
            <div class="sort-arrows sort-arrows--image">
              <img :src="arrowSrc(s.key, 'up')" alt=""><img :src="arrowSrc(s.key, 'down')" alt="">
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- 列表区（源码 market-list → 行卡片 market-row-card variant=table） -->
    <div v-if="list.length" class="market-list">
      <div v-for="m in list" :key="m.id" class="market-row-card" @click="goDetail(m)">
        <div class="market-row-card__product">
          <img class="market-row-card__image" :src="m.image" alt="">
          <div class="market-row-card__info">
            <div class="market-row-card__name-wrap">
              <div class="market-row-card__name">{{ m.name }}</div>
              <text v-if="m.is_retired" class="market-row-card__retired">已退市</text>
            </div>
            <div class="market-row-card__meta">{{ m.meta }}</div>
          </div>
        </div>
        <button class="market-row-card__like" @click="toggleLike(m, $event)" :aria-label="isLiked(m) ? '取消关注' : '关注'">
          <img :src="isLiked(m) ? '/img/market/follow-active.png' : '/img/market/follow-inactive.png'" alt="">
        </button>
        <div class="market-row-card__price">{{ m.is_retired ? '—' : m.min_price }}</div>
        <div class="market-row-card__volume">{{ m.sale_count }}</div>
      </div>
    </div>
    <div class="empty mt-200rpx" v-if="!list.length">
      <img class="empty__image" src="/img/common/empty.png" alt="">
      <div class="empty-text">暂无数据</div>
    </div>
    <div class="market-bottom-space"></div>
  </div>
</template>

<style scoped>
/* ===== 顶部（源码 pages/tabbar/market/index.css 1:1）===== */
.market-header{background:#fff}
.market-tabs{position:relative;height:2.75rem;display:flex;align-items:center;padding:0 .875rem;box-sizing:border-box}
.market-tabs__tabs{width:calc(100% - 3.875rem)}
.market-tabs__tabs .w-tabs{display:flex;align-items:flex-end;height:2.75rem;padding-bottom:.25rem;box-sizing:border-box}
.market-tabs__tabs .w-tabs .inner{display:flex;width:max-content;align-items:flex-end;position:relative}
.market-tabs__tabs .w-tabs .item{flex-shrink:0;font-family:ttf-HYX,serif;font-size:1.125rem;font-weight:400;
  line-height:1.625rem;color:#95979B;transition:color .3s}
.market-tabs__tabs .w-tabs .item.active{color:#0E0E0F}
.market-tabs__tabs .w-tabs .item+.item{margin-left:.75rem}
.market-tabs__tabs .w-tabs .line{position:absolute;bottom:-.25rem;width:1.75rem;height:.25rem;margin-left:-.875rem;
  background:#184AEF;border-radius:.25rem;transition:left .3s ease}
.market-brand{position:absolute;right:.75rem;top:.75rem;width:3.5rem;height:1.3125rem}

/* 系列胶囊 */
.series-scroll{width:100%;height:3.125rem;white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
.series-scroll::-webkit-scrollbar{display:none}
.series-scroll__list{display:inline-flex;gap:.75rem;padding:.5rem .875rem 0}
.series-chip{position:relative;min-width:3.125rem;height:1.625rem;padding:0 .75rem;display:flex;align-items:center;justify-content:center;
  box-sizing:border-box;border-radius:.875rem;background:#f1f2f5;color:rgba(30,38,48,.5);
  font-family:regular,sans-serif;font-size:.8125rem;font-weight:500;line-height:1.125rem;white-space:nowrap;
  border:0;margin:0;cursor:pointer}
.series-chip.is-active{background:#184aef;color:#fff}
.series-chip__recommend{position:absolute;top:-.5rem;right:-.25rem;min-width:1.25rem;padding:0 .25rem;display:flex;align-items:center;justify-content:center;
  border-radius:.4375rem;background:#ff5155;font-family:regular,sans-serif;font-size:.625rem;font-weight:500;line-height:.875rem;color:#fff}

/* 排序条 */
.sort-bar-items{display:flex;align-items:center;width:100%;padding:0 .875rem;box-sizing:border-box}
.sort-bar-items .sort-title,.sort-bar-items .sort-item{display:flex;align-items:center;font-family:regular,sans-serif;
  font-size:.75rem;font-weight:400;line-height:1.0625rem;color:rgba(23,23,25,.5);white-space:nowrap}
.sort-bar-items .sort-title{flex:1}
.sort-bar-items .sort-divider{width:.03125rem;height:.5625rem;margin:0 .5rem;background:#999}
.sort-bar-items .sort-item{justify-content:flex-end;width:4.625rem;cursor:pointer}
.sort-bar-items .sort-item.active{color:#184aef;font-family:semibold,sans-serif;font-weight:600}
.sort-arrows{width:.375rem;height:.5625rem;margin-left:.25rem;display:flex;flex-direction:column;gap:.0625rem}
.sort-arrows--image{justify-content:space-between;width:.21625rem;height:.50406rem;margin-left:.30531rem;gap:0}
.sort-arrows--image img{width:.21625rem;height:.19156rem;display:block}
.market-follow-sort{padding:.625rem 0}

/* 列表容器（源码 .market-list padding 1.25rem .875rem 0） */
.market-list{padding:1.25rem .875rem 0}
.market-list__item+.market-list__item{margin-top:1.625rem}
/* fixed tabbar 高 4.4375rem，叠加原站 cushon 3.125rem，避免末行被遮挡 */
.market-bottom-space{height:calc(7.5625rem + env(safe-area-inset-bottom,0))}

/* ===== 空态（源码 P 组件 EMPTY 分支 1:1）===== */
.empty{display:flex;align-items:center;flex-direction:column}
.mt-200rpx{margin-top:6.25rem}
.empty__image{width:5.375rem;height:6.4375rem;display:block}
.empty-text{font-weight:400;font-size:.6875rem;color:#0e0e0f;margin-top:.875rem;font-family:hykt,'PingFang SC',sans-serif}

/* ===== Top10 榜单横滑（源码 market-ranking-card 1:1）===== */
.ranking-scroll{width:100%;height:8.4375rem;white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
.ranking-scroll::-webkit-scrollbar{display:none}
.ranking-scroll__list{display:inline-flex;gap:.75rem;padding:.875rem .875rem 0}
.ranking-card{position:relative;box-sizing:border-box;width:12.25rem;height:6.8125rem;padding:.625rem .625rem .375rem 1.1875rem;
  border:.0625rem solid #eee;border-radius:0 .5rem .5rem 0;background:linear-gradient(180deg,#fff,#e4ebf2);
  overflow:hidden;display:flex;flex-shrink:0;cursor:pointer}
.ranking-card__rank{position:absolute;top:0;left:0;width:.8125rem;height:6.8125rem;background:#184aef;padding:.25rem 0;
  box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:space-between}
.ranking-card__chevron{width:.5rem;height:1.1875rem}
/* TOP1/TOP2 竖排标签：原站 market-ranking-card__rank-text 用 HYXingHeJianDui（1:1） */
.ranking-card__rank-text{font-family:HYXingHeJianDui;color:#fff;font-size:.5625rem;line-height:.8125rem;writing-mode:vertical-rl;flex:1;margin-top:.125rem;letter-spacing:1px}
.ranking-card__barcode{width:.4375rem;height:2.125rem}
.ranking-card__body{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between}
.ranking-card__top{display:flex;align-items:center}
.ranking-card__image{width:2.625rem;height:2.625rem;border-radius:.25rem;flex-shrink:0}
.ranking-card__content{display:flex;flex:1;min-width:0;margin-left:.375rem;flex-direction:column}
.ranking-card__name{font-size:.875rem;font-weight:600;line-height:1.25rem;color:#171719;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ranking-card__meta{margin-top:.125rem;font-size:.625rem;line-height:.875rem;color:#171719;opacity:.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ranking-card__bottom{display:flex;justify-content:space-between;align-items:flex-end}
.ranking-card__left{display:flex;flex-direction:column}
/* 价格字体：原站 market-ranking-card__price 用 HYXingHeJianDui（1:1），非默认正体粗体 */
.ranking-card__price{font-family:HYXingHeJianDui;font-size:.875rem;color:#0e0e0f;line-height:.875rem}
.ranking-card__currency{font-family:HYXingHeJianDui;font-size:.625rem;color:#0e0e0f;margin-right:.0625rem}
/* 去下单按钮：原站 market-ranking-card__action 1:1 */
.ranking-card__action{margin-top:.25rem;width:2.875rem;height:1.375rem;display:flex;align-items:center;justify-content:center;
  border-radius:.75rem;background:#184aef;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;color:#fff}
.ranking-card__trend{width:5.34375rem;height:2.875rem}

/* ===== 行卡片（源码 market-row-card--table 1:1）===== */
.market-row-card{display:grid;grid-template-columns:minmax(0,1fr) .875rem 4.3125rem 4rem;align-items:center;
  width:100%;min-height:2.25rem;cursor:pointer}
.market-row-card+.market-row-card{margin-top:1.625rem}
.market-row-card__product{display:flex;align-items:center;gap:.5rem;min-width:0}
.market-row-card__image{width:2.25rem;height:2.25rem;border-radius:.25rem;flex-shrink:0}
.market-row-card__info{min-width:0;display:flex;flex-direction:column;justify-content:space-between;height:2.0625rem;margin-top:.0625rem}
.market-row-card__name-wrap{display:flex;align-items:center;gap:.375rem;min-width:0}
.market-row-card__name{font-size:.8125rem;font-weight:600;line-height:1.125rem;color:#000;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 已退市标签：原站 36x14px / #1B52F8 白字，约 .625rem 字号 */
.market-row-card__retired{flex-shrink:0;padding:0 .25rem;height:.875rem;display:inline-flex;align-items:center;justify-content:center;
  border-radius:.125rem;background:#1b52f8;font-family:regular,sans-serif;font-size:.625rem;font-weight:500;line-height:.875rem;color:#fff}
.market-row-card__meta{font-size:.5625rem;line-height:.8125rem;color:#999;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.market-row-card__like{display:flex;align-items:center;justify-content:center;width:.875rem;height:2.25rem;margin:0;padding:0;
  border:0;background:transparent;cursor:pointer}
.market-row-card__like img{width:.875rem;height:.875rem}
.market-row-card__price,.market-row-card__volume{min-width:0;font-size:.875rem;font-weight:700;line-height:1.125rem;
  color:#0e0e0f;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style>
