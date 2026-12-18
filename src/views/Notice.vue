<script setup>
import { API_BASE, imgUrl } from '../config'
import { reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { getNoticeList } from '../mock/notice'

/*
  源码页面：pages/tabbar/notice/index（name: NoticeList，scope data-v-0b6e3510）+ Rr 卡片（data-v-9a313926）
  接口：GET /index/afficheList?page=1&list_rows=20&category=0（源码 tl.notice.getNoticeList）
  默认走 mock（src/mock/notice.js），带 ?real=1 才走真实接口。版式 1:1 保留。
  卡片点击 → NoticeDetail?id=；相关藏品图点击（stop）→ MarketList（未复刻 → toast）
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
// 默认走 mock，带 ?real=1 才走真实接口（与其它活动页一致）
const useMock = computed(() => route.query.real !== '1')

const state = reactive({ list: [] })

const fmt = (ts) => {
  const d = new Date(ts * 1000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

// 源码 n()：下拉刷新重置 page=1（此处首屏加载即可）
onMounted(async () => {
  if (useMock.value) {
    state.list = getNoticeList()
    return
  }
  try {
    const r = await fetch(`${API}/index/afficheList?page=1&list_rows=20&category=0`).then((x) => x.json())
    if (r.code === 1) state.list = r.data?.data || []
  } catch { /* 接口失败时列表保持空 */ }
})

// 源码 Rr：卡片点击 v.go({name:"NoticeDetail",query:{id:String(item.id)}})
const goDetail = (item) => router.push({ path: '/pages/notice/detail/index', query: { id: String(item.id) } })
// 源码 Rr：藏品图点击 v.go({name:"MarketList",query:{id,model:xe.COLLECTION}})
const goMarket = () => showToast({ message: '市场列表页未复刻', icon: 'none' })
</script>

<template>
  <div class="notice-page">
    <div class="notice-header">
      <img class="notice-header__image" src="/img/notice/notice-header.png" alt="">
    </div>
    <div class="list-content">
      <div v-for="item in state.list" :key="item.id" class="notice-item" @click="goDetail(item)">
        <div class="notice-item__timeline">
          <img class="notice-item__bell" src="/img/notice/notice-bell.png" alt="">
          <div class="notice-item__line"></div>
        </div>
        <div class="notice-item__content">
          <div class="notice-item__meta">
            <text class="notice-item__time">{{ fmt(item.createtime) }}</text>
            <text class="notice-item__tag">{{ item.affiche_type || item.affiche_name || '公告' }}</text>
          </div>
          <div class="notice-item__title">{{ item.title }}</div>
          <div class="notice-item__desc">{{ item.describe || item.title }}</div>
          <div v-if="item.collections && item.collections.length" class="notice-item__related">
            <text class="notice-item__related-label">相关藏品：</text>
            <div class="notice-item__related-list">
              <img v-for="c in item.collections" :key="c.id" class="notice-item__related-image" :src="imgUrl(c.listimg || c.main_image)" alt="" @click.stop="goMarket">
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="market-bottom-space"></div>
  </div>
</template>

<style scoped>
/* ===== 源码 pages/tabbar/notice/index.css 1:1 ===== */
.notice-page{background:#fff;min-height:100vh}
.notice-header{position:relative;background-color:#fff}
.notice-header__image{width:23.4375rem;height:12.46875rem;display:block}
.notice-page .list-content{padding:.375rem 1.125rem 0}

.notice-item{display:flex;margin-bottom:1.375rem;font-family:regular,sans-serif}
.notice-item__timeline{position:relative;width:1.75rem;margin-right:.5rem;flex-shrink:0}
.notice-item__bell{position:relative;z-index:1;width:1.75rem;height:1.75rem;display:block}
.notice-item__content{min-width:0;flex:1}
.notice-item__meta{height:1.75rem;display:flex;align-items:center;justify-content:space-between}
.notice-item__time{font-family:semibold,sans-serif;font-size:.75rem;font-weight:600;line-height:.9375rem;color:#0e0e0f;opacity:.5}
.notice-item__tag{padding:.0625rem .375rem;border-radius:.1875rem;background-color:rgba(30,38,48,.04);
  font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem;color:#0e0e0f;white-space:nowrap}
.notice-item__title{margin-top:.25rem;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.5rem;color:#0e0e0f;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.notice-item__desc{margin-top:.375rem;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.25rem;color:#0e0e0f;opacity:.5;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.notice-item__related{margin-top:.5rem;padding:.1875rem .375rem;border-radius:.25rem;background-color:#f5f6f6;
  display:flex;align-items:center;box-sizing:border-box}
.notice-item__related-label{font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.9375rem;color:#0e0e0f;white-space:nowrap}
.notice-item__related-list{display:flex;align-items:center;gap:.1875rem}
.notice-item__related-image{width:1.375rem;height:1.375rem;border-radius:.125rem;background-color:#e9eaea;display:block}
.market-bottom-space{height:3.125rem}
</style>
