<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { reactive, computed, toRefs, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'

/*
  源码页面：pages/order/transferDetail/index（组件 za，scope data-v-8ec1fd48，name index）
  接口：GET /card/card/transferDetail {id}
  ?preview=1 用源码字段结构样例数据渲染
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
const CDN = IMG_BASE
const state = reactive({ loading: false, order: null, err: '', avatarFail: {} })
const { loading, order, err, avatarFail } = toRefs(state)

const PREVIEW = {
  id: 90031, direction: 'sent', card_count: 2, createtime: 1796988000,
  from_nickname: 'vqG9a5gmYQe6RX', from_avatar: '/static/avatar.jpg', from_mobile: '175****1293',
  to_nickname: '收藏家A', to_avatar: '', to_mobile: '138****8888',
  cards: [
    { user_card_id: 201, name: '神猴降世', card_no: '14487' },
    { user_card_id: 202, name: '臻藏荣耀勋章', card_no: '08812' }
  ]
}

const statusText = computed(() => {
  const d = state.order?.direction
  return d === 'sent' ? '转出' : d === 'received' ? '转入' : '转赠'
})
const parties = computed(() => {
  const o = state.order
  if (!o) return []
  return [
    { key: 'from', label: '赠送方', name: o.from_nickname, avatar: o.from_avatar, mobile: o.from_mobile },
    { key: 'to', label: '接收方', name: o.to_nickname, avatar: o.to_avatar, mobile: o.to_mobile }
  ]
})
const timeStr = (t) => {
  if (!t) return '--'
  const d = new Date(Number(t) * 1000), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
const avatarUrl = (p) => {
  if (!p) return ''
  if (p.startsWith('http')) return p
  if (p.startsWith('/')) return `${CDN}${p}`
  return p
}

const load = async () => {
  state.loading = true; state.err = ''; state.avatarFail = {}
  if (route.query.preview === '1') { state.order = { ...PREVIEW, direction: route.query.direction || 'sent' }; state.loading = false; return }
  const id = Number(route.query.id || 0)
  if (!id) { state.err = '订单参数无效，请返回转赠列表'; state.loading = false; return }
  try {
    const r = await fetch(`${API}/card/card/transferDetail?id=${id}`).then((x) => x.json())
    if (r.code === 1 && r.data) state.order = r.data
    else state.err = r.msg || '转赠详情加载失败'
  } catch { state.err = '转赠详情加载失败，请重试' }
  finally { state.loading = false }
}
onMounted(load)
watch(() => [route.query.id, route.query.preview], () => load())

const onCopy = async (v) => {
  if (!v) return
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(String(v))
    else { const ta = document.createElement('textarea'); ta.value = String(v); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta) }
    showToast({ message: '已复制', icon: 'none' })
  } catch {}
}
const onBack = () => router.back()
</script>

<template>
  <div class="transfer-detail-page">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><button class="nav-button" aria-label="返回" @click="onBack"><img class="back-icon" src="/img/icon/back-btn.png" alt=""></button></div>
        <div class="center title">订单详情</div><div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="detail-page">
      <div v-if="loading" class="error-state">转赠详情加载中...</div>
      <div v-else-if="err" class="error-state"><text>{{ err }}</text><button class="retry-button" @click="load">重新加载</button></div>
      <template v-else-if="order">
        <div class="detail-card status-card">
          <text class="status-title">{{ statusText }}</text>
          <text class="status-meta">共 {{ order.card_count ?? '--' }} 张卡牌</text>
        </div>

        <div class="detail-card">
          <text class="section-title">转赠双方</text>
          <div v-for="p in parties" :key="p.key" class="party-row">
            <text class="row-label">{{ p.label }}</text>
            <img v-if="p.avatar && !avatarFail[p.key]" class="avatar" :src="avatarUrl(p.avatar)" alt="" @error="avatarFail[p.key] = true">
            <view class="party-info"><text class="nickname">{{ p.name || '--' }}</text><text class="mobile">{{ p.mobile || '--' }}</text></view>
          </div>
        </div>

        <div class="detail-card">
          <text class="section-title">卡牌明细</text>
          <div v-if="order.cards && order.cards.length" class="cards-table">
            <div class="table-row table-head"><text>卡牌名称</text><text>卡号</text></div>
            <div v-for="c in order.cards" :key="c.user_card_id" class="table-row table-body"><text>{{ c.name || '--' }}</text><text>{{ c.card_no ?? '--' }}</text></div>
          </div>
          <div v-else class="error-state" style="padding:1.25rem 0">暂无卡牌明细</div>
        </div>

        <div class="detail-card">
          <text class="section-title">订单信息</text>
          <view class="order-info">
            <div class="detail-row">
              <text class="row-label">转赠批次</text>
              <view class="batch-number"><text>{{ order.id }}</text><button class="copy-button" aria-label="复制转赠批次" @click="onCopy(order.id)"><img src="/img/order/order-detail-copy.png" alt=""></button></view>
            </div>
            <div class="detail-row"><text class="row-label">转赠时间</text><text class="row-value">{{ timeStr(order.createtime) }}</text></div>
          </view>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:1rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .center{flex:1;text-align:center;font-size:1rem;font-weight:600;color:#27292d}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.nav-button,.copy-button{display:flex;align-items:center;justify-content:center;flex-shrink:0;margin:0;padding:0;border:0;background:transparent}
.nav-button{width:1.375rem;height:2.75rem}
.back-icon{width:1rem;height:1rem}
.copy-button{width:1.25rem;height:1.25rem}
.copy-button img{width:.75rem;height:.75rem}
.transfer-detail-page{min-height:100vh;background:#fff;padding-top:2.75rem;color:#27292d;font-family:PingFang SC,sans-serif;font-weight:400}
.detail-page{width:100%;padding:.75rem 1rem calc(1.5rem + env(safe-area-inset-bottom));box-sizing:border-box}
.detail-card{margin-bottom:.5rem;padding:.75rem;border-radius:.75rem;background:#f6f6f6;box-sizing:border-box}
.status-card{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem .75rem;padding-block:1rem}
.status-title{color:#1b52f8;font-size:1.125rem;font-weight:600;line-height:1.5625rem}
.status-meta{color:rgba(39,41,45,.5);font-size:.75rem;line-height:1.0625rem}
.section-title{display:block;font-size:.875rem;font-weight:600;line-height:1.25rem}
.party-row{display:flex;align-items:center;gap:.625rem;margin-top:.875rem;font-size:.8125rem;line-height:1.125rem}
.avatar{flex-shrink:0;width:2rem;height:2rem;border-radius:50%;object-fit:cover}
.party-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:.25rem;overflow-wrap:anywhere}
.nickname{font-weight:600}
.mobile{color:rgba(39,41,45,.6);font-size:.75rem;line-height:1.0625rem}
.cards-table{margin-top:.5625rem}
.table-row{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);align-items:center;text-align:center}
.table-row>text{min-width:0;padding:.3125rem .25rem;overflow-wrap:anywhere}
.table-head{min-height:2.125rem;border-radius:.375rem .375rem 0 0;background:#e6e6e6;font-size:.75rem;line-height:1.125rem}
.table-body{min-height:1.8125rem;border-bottom:.0625rem solid #e9e9e9;color:#000;font-size:.75rem;line-height:1.125rem}
.detail-row{display:flex;align-items:flex-start;justify-content:space-between;gap:.75rem;font-size:.8125rem;line-height:1.125rem}
.detail-row+.detail-row{margin-top:.875rem}
.row-label{flex-shrink:0;color:rgba(39,41,45,.5)}
.row-value{min-width:0;text-align:right;font-weight:600;overflow-wrap:anywhere}
.order-info{margin-top:.9375rem}
.batch-number{display:flex;align-items:flex-start;justify-content:flex-end;min-width:0;text-align:right;font-weight:600}
.error-state{display:flex;flex-direction:column;align-items:center;gap:.75rem;padding:2.5rem 0;color:#999;font-size:.875rem;line-height:1.25rem;text-align:center;overflow-wrap:anywhere}
.retry-button{margin:0;border:0;border-radius:.5rem;background:#1b52f8;color:#fff;font-size:.875rem;line-height:2.25rem;padding:0 1.5rem}
</style>
