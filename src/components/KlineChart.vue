<script setup>
/**
 * K 线图表组件（零依赖 · 纯 SVG 手绘）
 * - 日K：当日分时走势（价格线 + 均价线，红涨绿跌相对昨收）
 * - 周K：本周日K蜡烛（本周一至今日）
 * - 月K：近 60 根月K蜡烛
 * - 成交量柱 + 十字光标 + 浮层信息
 * 数据由父组件传入 candles + period（day/week/month）
 */
import { computed, ref } from 'vue'

const props = defineProps({
  candles: { type: Array, default: () => [] },
  period: { type: String, default: 'day' }
})

// 是否分时（仅日K）
const isTime = computed(() => props.period === 'day')

// 画布逻辑尺寸（viewBox），等比缩放适配容器
const VW = 750
const VH = 560
const PAD = { l: 8, r: 62, t: 16, b: 24 }
const PRICE_TOP = 18
const PRICE_H = 330          // 主图高度
const VOL_TOP = 372          // 成交量区顶
const VOL_H = 92             // 成交量区高
const AXIS_Y = 476           // 时间轴基线
const plotL = PAD.l
const plotR = VW - PAD.r
const plotW = plotR - plotL

const C = {
  up: '#ea3d3d',            // 涨（红）
  down: '#12a05c',          // 跌（绿）
  upSoft: 'rgba(234,61,61,.9)',
  downSoft: 'rgba(18,160,92,.9)',
  grid: 'rgba(8,17,49,.07)',
  axis: 'rgba(0,0,0,.35)',
  ma5: '#e0a100',
  ma10: '#2f7cf6',
  ma20: '#a855f7',
  cross: 'rgba(0,0,0,.45)',
  timeLine: '#1b52f8',      // 分时价格线（蓝）
  avgLine: '#e0a100'        // 分时均价线（黄）
}

const n = computed(() => props.candles.length)
// 价格区间：分时用 price/avg，蜡烛用 high/low
const priceMin = computed(() => {
  if (!n.value) return 0
  const arr = isTime.value
    ? props.candles.flatMap((c) => [c.price, c.avg])
    : props.candles.map((c) => c.low)
  return Math.min(...arr) * 0.985
})
const priceMax = computed(() => {
  if (!n.value) return 1
  const arr = isTime.value
    ? props.candles.flatMap((c) => [c.price, c.avg])
    : props.candles.map((c) => c.high)
  return Math.max(...arr) * 1.015
})
const volMax = computed(() => (n.value ? Math.max(...props.candles.map((c) => c.volume)) : 1))

const priceToY = (p) => PRICE_TOP + (priceMax.value - p) / (priceMax.value - priceMin.value || 1) * PRICE_H
const volToY = (v) => VOL_TOP + VOL_H - (v / (volMax.value || 1)) * VOL_H
const xOf = (i) => plotL + (i + 0.5) * (plotW / (n.value || 1))
const candleW = computed(() => Math.min(32, Math.max(1.5, (plotW / (n.value || 1)) * 0.62)))

// 价格横向网格 + 右侧刻度
const priceTicks = computed(() => {
  const arr = []
  for (let i = 0; i <= 4; i++) {
    const p = priceMin.value + (priceMax.value - priceMin.value) * (i / 4)
    arr.push({ p, y: priceToY(p), label: p.toFixed(2) })
  }
  return arr
})
// 时间轴刻度（最多 5 个）
const timeTicks = computed(() => {
  const cnt = Math.min(5, n.value)
  const arr = []
  for (let i = 0; i < cnt; i++) {
    const idx = Math.round((i / (cnt - 1 || 1)) * (n.value - 1))
    arr.push({ x: xOf(idx), label: props.candles[idx]?.date || '' })
  }
  return arr
})

// 均线 MA(period) —— 蜡烛模式
const ma = (win) => {
  const out = []
  let sum = 0
  for (let i = 0; i < n.value; i++) {
    sum += props.candles[i].close
    if (i >= win) sum -= props.candles[i - win].close
    out.push(i >= win - 1 ? sum / win : null)
  }
  return out
}
const ma5 = computed(() => ma(5))
const ma10 = computed(() => ma(10))
const ma20 = computed(() => ma(20))
const maPath = (arr) => arr.map((v, i) => (v == null ? '' : `${i === 0 || arr[i - 1] == null ? 'M' : 'L'}${xOf(i).toFixed(1)},${priceToY(v).toFixed(1)}`)).filter(Boolean).join(' ')

// 分时线路径
const linePath = (key) => props.candles.map((c, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${priceToY(c[key]).toFixed(1)}`).join(' ')
const pricePath = computed(() => linePath('price'))
const avgPath = computed(() => linePath('avg'))

// 分时昨收基准 = 当日首价（用于涨跌染色）
const basePrice = computed(() => (isTime.value && n.value ? props.candles[0].price : 0))
const timePct = (c) => (((c.price - basePrice.value) / (basePrice.value || 1)) * 100).toFixed(2)

// 十字光标
const activeIdx = ref(-1)
const onMove = (e) => {
  if (!n.value) return
  const svg = e.currentTarget
  const rect = svg.getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * VW
  const i = Math.round((x - plotL) / (plotW / n.value) - 0.5)
  activeIdx.value = Math.max(0, Math.min(n.value - 1, i))
}
const onLeave = () => { activeIdx.value = -1 }
const active = computed(() => (activeIdx.value >= 0 ? props.candles[activeIdx.value] : null))
const crossX = computed(() => (activeIdx.value >= 0 ? xOf(activeIdx.value) : 0))
const crossY = computed(() => {
  if (!active.value) return 0
  return priceToY(isTime.value ? active.value.price : active.value.close)
})
const tipX = computed(() => Math.min(Math.max(crossX.value, 96), VW - 96))
const pct = (c) => (((c.close - c.open) / c.open) * 100).toFixed(2)
</script>

<template>
  <div class="kline-wrap">
    <div class="kline-legend">
      <template v-if="isTime">
        <span class="lg"><i class="dot" :style="{ background: C.timeLine }"></i>价格</span>
        <span class="lg"><i class="dot" :style="{ background: C.avgLine }"></i>均价</span>
      </template>
      <template v-else>
        <span class="lg"><i class="dot" :style="{ background: C.ma5 }"></i>MA5</span>
        <span class="lg"><i class="dot" :style="{ background: C.ma10 }"></i>MA10</span>
        <span class="lg"><i class="dot" :style="{ background: C.ma20 }"></i>MA20</span>
      </template>
    </div>

    <svg
      class="kline-svg"
      :viewBox="`0 0 ${VW} ${VH}`"
      preserveAspectRatio="none"
      @pointermove="onMove"
      @pointerleave="onLeave"
    >
      <!-- 主图网格 + 右侧价格刻度 -->
      <g v-for="t in priceTicks" :key="'p' + t.p">
        <line :x1="plotL" :y1="t.y" :x2="plotR" :y2="t.y" :stroke="C.grid" stroke-width="1" />
        <text :x="plotR + 6" :y="t.y + 4" class="ax-label" :fill="C.axis">{{ t.label }}</text>
      </g>
      <!-- 成交量区上边界 -->
      <line :x1="plotL" :y1="VOL_TOP - 6" :x2="plotR" :y2="VOL_TOP - 6" :stroke="C.grid" stroke-width="1" />

      <!-- 日K：分时价格线 + 均价线 -->
      <g v-if="isTime">
        <path :d="pricePath" fill="none" :stroke="C.timeLine" stroke-width="2" />
        <path :d="avgPath" fill="none" :stroke="C.avgLine" stroke-width="1.6" />
      </g>

      <!-- 周K/月K：蜡烛 + 成交量柱 -->
      <g v-else v-for="(c, i) in candles" :key="i">
        <line
          :x1="xOf(i)" :x2="xOf(i)"
          :y1="priceToY(c.high)" :y2="priceToY(c.low)"
          :stroke="c.close >= c.open ? C.up : C.down"
          stroke-width="1.4"
        />
        <rect
          :x="xOf(i) - candleW / 2"
          :y="Math.min(priceToY(c.open), priceToY(c.close))"
          :width="candleW"
          :height="Math.max(1.5, Math.abs(priceToY(c.open) - priceToY(c.close)))"
          :fill="c.close >= c.open ? C.up : C.down"
        />
        <rect
          :x="xOf(i) - candleW / 2"
          :y="volToY(c.volume)"
          :width="candleW"
          :height="VOL_TOP + VOL_H - volToY(c.volume)"
          :fill="c.close >= c.open ? C.upSoft : C.downSoft"
          opacity="0.55"
        />
      </g>

      <!-- 日K分时：成交量柱（相对前点涨跌着色） -->
      <g v-if="isTime" v-for="(c, i) in candles" :key="'v' + i">
        <rect
          :x="xOf(i) - candleW / 2"
          :y="volToY(c.volume)"
          :width="candleW"
          :height="VOL_TOP + VOL_H - volToY(c.volume)"
          :fill="(i > 0 ? c.price >= candles[i - 1].price : true) ? C.upSoft : C.downSoft"
          opacity="0.55"
        />
      </g>

      <!-- 周K/月K 均线 -->
      <g v-if="!isTime">
        <path :d="maPath(ma5)" fill="none" :stroke="C.ma5" stroke-width="1.5" />
        <path :d="maPath(ma10)" fill="none" :stroke="C.ma10" stroke-width="1.5" />
        <path :d="maPath(ma20)" fill="none" :stroke="C.ma20" stroke-width="1.5" />
      </g>

      <!-- 时间轴 -->
      <text v-for="(t, i) in timeTicks" :key="'t' + i" :x="t.x" :y="AXIS_Y + 2" class="ax-label" :fill="C.axis" text-anchor="middle">{{ t.label }}</text>

      <!-- 十字光标 -->
      <g v-if="active">
        <line :x1="crossX" :x2="crossX" :y1="PRICE_TOP" :y2="VOL_TOP + VOL_H" :stroke="C.cross" stroke-width="1" stroke-dasharray="4 4" />
        <line :x1="plotL" :x2="plotR" :y1="crossY" :y2="crossY" :stroke="C.cross" stroke-width="1" stroke-dasharray="4 4" />
        <circle :cx="crossX" :cy="crossY" r="3.5" fill="#fff" :stroke="C.cross" stroke-width="1.5" />
        <g :transform="`translate(${tipX - 88},${PRICE_TOP + 6})`">
          <rect x="0" y="0" width="176" height="96" rx="6" fill="rgba(17,24,39,.92)" />
          <!-- 分时浮层 -->
          <template v-if="isTime">
            <text x="10" y="18" class="tip-t">{{ active.date }}</text>
            <text x="10" y="38" class="tip-l">价格 <tspan :fill="active.price >= basePrice ? C.up : C.down">{{ active.price.toFixed(2) }}</tspan></text>
            <text x="92" y="38" class="tip-l">均价 <tspan :fill="C.avgLine">{{ active.avg.toFixed(2) }}</tspan></text>
            <text x="10" y="58" class="tip-l">涨跌 <tspan :fill="active.price >= basePrice ? C.up : C.down">{{ timePct(active) }}%</tspan></text>
            <text x="92" y="58" class="tip-l">量 {{ active.volume }}</text>
            <text x="10" y="82" class="tip-s">昨收基准 {{ basePrice.toFixed(2) }}</text>
          </template>
          <!-- 蜡烛浮层 -->
          <template v-else>
            <text x="10" y="18" class="tip-t">{{ active.date }}</text>
            <text x="10" y="36" class="tip-l">开 {{ active.open.toFixed(2) }}</text>
            <text x="92" y="36" class="tip-l">高 {{ active.high.toFixed(2) }}</text>
            <text x="10" y="54" class="tip-l">收 {{ active.close.toFixed(2) }}</text>
            <text x="92" y="54" class="tip-l">低 {{ active.low.toFixed(2) }}</text>
            <text x="10" y="74" class="tip-l">涨跌 <tspan :fill="active.close >= active.open ? C.up : C.down">{{ pct(active) }}%</tspan></text>
            <text x="92" y="74" class="tip-l">量 {{ active.volume }}</text>
            <text x="10" y="90" class="tip-s">MA5 {{ ma5[activeIdx]?.toFixed(2) }} · MA10 {{ ma10[activeIdx]?.toFixed(2) }}</text>
          </template>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.kline-wrap { width: 100%; }
.kline-legend { display: flex; gap: .75rem; padding: .25rem .25rem .1rem; }
.lg { display: inline-flex; align-items: center; font-size: .625rem; color: rgba(0,0,0,.55); }
.dot { width: .5rem; height: .125rem; border-radius: .0625rem; margin-right: .2rem; }
.kline-svg { display: block; width: 100%; height: 15.6rem; touch-action: pan-y; }
.ax-label { font-size: 11px; font-family: 'DIN Alternate', 'PingFang SC', sans-serif; }
.tip-t { font-size: 12px; fill: #fff; font-weight: 600; }
.tip-l { font-size: 11px; fill: rgba(255,255,255,.85); }
.tip-s { font-size: 10px; fill: rgba(255,255,255,.6); }
</style>
