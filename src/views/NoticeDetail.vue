<script setup>
import { API_BASE, imgUrl } from '../config'
import { reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showImagePreview } from 'vant'
import { getNoticeById } from '../mock/notice'
// 源码 v.go({name:"MarketList",query:{id,model:COLLECTION}})，COLLECTION=2（藏品）
const MARKET_PATH = '/pages/market/list/index'

/*
  源码页面：pages/notice/detail/index（name: NoticeDetail，scope data-v-699cf80a）
  组件：Ur 主页面 + M 导航（loading/title）+ Pt 富文本（content 内联 style HTML）
  接口：GET /index/afficheDetail/ids/{id}（源码 tl.notice.getNoticeDetail）
  默认走 mock（src/mock/notice.js，按 id 精确取数），带 ?real=1 才走真实接口。
  相关藏品点击 → MarketList（id+model=2）；富文本图片点击 → 预览（源码 up-parse imgtap → uni.previewImage）。
*/
const router = useRouter()
const route = useRoute()
const API = API_BASE
// 默认走 mock，带 ?real=1 才走真实接口（与其它活动页一致）
const useMock = computed(() => route.query.real !== '1')

const state = reactive({ id: 0, info: null, loading: true })

const fmt = (ts) => {
  const d = new Date(ts * 1000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const load = async (id) => {
  state.loading = true
  state.info = null
  if (useMock.value) {
    state.info = getNoticeById(id)
    state.loading = false
    return
  }
  try {
    const r = await fetch(`${API}/index/afficheDetail/ids/${id}`).then((x) => x.json())
    if (r.code === 1) state.info = r.data
  } finally {
    state.loading = false
  }
}

// 源码 i((l)=>{l&&l.id?...}): 无 id → toast「参数错误」+返回
// 同组件下 query 变化（列表点不同公告）也要重载——源码每次进页 onLoad 都会跑
const open = (id) => {
  if (!id) {
    showToast({ message: '参数错误', icon: 'none' })
    setTimeout(() => router.back(), 600)
    return
  }
  state.id = id
  load(id)
}
onMounted(() => open(Number(route.query.id)))
watch(() => route.query.id, (v) => { if (v && Number(v) !== state.id) open(Number(v)) })

const onBack = () => router.back()
// 源码：onClick → v.go({name:"MarketList",query:{id:String(e.id),model:String(xe.COLLECTION)}})，COLLECTION=2
const goMarket = (c) => router.push({ path: MARKET_PATH, query: { id: String(c.id), model: '2' } })

// 源码 up-parse 富文本 imgtap → uni.previewImage(current=点击图, urls=全部图)
// v-html 渲染的正文图片绑定点击预览，并把原站懒加载占位（._img）对齐
const bindRichImages = () => {
  const imgs = document.querySelectorAll('.detail-rich img')
  const urls = [...imgs].map((im) => im.src)
  imgs.forEach((im, i) => {
    im.classList.add('_img')
    im.style.maxWidth = '100%'
    im.style.webkitTouchCallout = 'none'
    im.onclick = () => {
      if (urls.length) showImagePreview({ images: urls, startPosition: i, closeable: true })
    }
  })
}
watch(() => state.info, () => { if (state.info && !state.loading) nextTick(bindRichImages) })
</script>

<template>
  <!-- M 导航（loading + title「公告详情」，白底） -->
  <div class="xh-navbar">
    <div class="xh-navbar-inner" style="background-color:#FFFFFF">
      <div class="left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
      <div class="center" style="color:#000000"><span class="title">公告详情</span></div>
      <div class="right"></div>
    </div>
    <div class="placeholder"></div>
  </div>

  <!-- 源码外层容器 Al loading：全屏居中 5 蓝点跳动（w-container__loading + loading-indicator） -->
  <div v-if="state.loading" class="w-container__loading" aria-hidden="true">
    <div class="loading-indicator">
      <i v-for="n in 5" :key="n" class="loading-indicator__dot"></i>
    </div>
  </div>

  <div v-if="!state.loading && state.info" class="detail-page">
    <div class="detail-inner">
      <div class="detail-title">{{ state.info.title }}</div>
      <div class="detail-time">{{ fmt(state.info.createtime) }}</div>
      <div class="detail-divider"></div>

      <!-- 相关藏品（源码 collections?.length 条件渲染） -->
      <div v-if="state.info.collections && state.info.collections.length" class="related-assets">
        <text class="related-assets__label">相关藏品</text>
        <div class="related-assets__list">
          <div v-for="c in state.info.collections" :key="c.id" class="related-assets__item" @click="goMarket(c)">
            <img class="related-assets__image" :src="imgUrl(c.listimg || c.main_image)" alt="">
            <text class="related-assets__name">{{ c.name }}</text>
          </div>
        </div>
      </div>

      <!-- Pt 富文本（源码 up-parse，content 为内联 style HTML） -->
      <div class="detail-rich" v-html="state.info.content"></div>
    </div>
  </div>
</template>

<style scoped>
/* ===== M 导航（同 Sign.vue xh-navbar 1:1，data-v-f21d9748） ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.75rem;align-items:center;justify-content:space-between}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* ===== detail-page（源码 data-v-699cf80a 1:1） ===== */
.detail-page{background-color:#fff;min-height:calc(100vh - 2.75rem)}
.detail-inner{padding:.625rem 1rem 1rem}
.detail-inner .detail-title{font-family:semibold,sans-serif;font-weight:600;font-size:1.25rem;line-height:1.75rem;color:#27292d;word-break:break-all}
.detail-inner .detail-time{margin-top:.0625rem;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:rgba(39,41,45,.5)}
.detail-inner .detail-divider{height:.03125rem;margin-top:.875rem;background-color:rgba(0,0,0,.1)}
.detail-inner .related-assets{display:block;margin-top:.75rem;padding:.875rem;border-radius:.625rem;box-sizing:border-box;background-color:#f4f6f6}
.detail-inner .related-assets__label{display:block;font-family:semibold,sans-serif;font-weight:600;font-size:.875rem;line-height:1.25rem;color:#0e0e0f;white-space:nowrap}
.detail-inner .related-assets__list{display:flex;align-items:flex-start;flex-wrap:wrap;gap:.625rem;margin-top:.625rem}
.detail-inner .related-assets__item{width:5.25rem}
.detail-inner .related-assets__image{display:block;width:5.25rem;height:5.25rem;border-radius:.5rem;object-fit:cover}
.detail-inner .related-assets__name{display:block;margin-top:.3125rem;font-family:regular,sans-serif;font-weight:400;font-size:.75rem;line-height:1.0625rem;color:#27292d;word-break:break-all}
/* Pt 富文本容器：正文样式由接口内联 style 提供（源码 up-parse 渲染 rich-text） */
.detail-rich{margin-top:.75rem;word-break:break-all}
.detail-rich :deep(p){margin:0}
.detail-rich :deep(img){max-width:100%}

/* 加载态：原站 w-container__loading 全屏居中 + 5 蓝点跳动（data-v-7864e3e8 / bb424e8d） */
.w-container__loading{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;display:flex;flex-direction:column;justify-content:center;align-items:center;background:#fff}
.loading-indicator{display:flex;align-items:center;justify-content:center;gap:.25rem;height:3.125rem}
.loading-indicator__dot{width:.5rem;height:.5rem;border-radius:50%;background-color:#184aef;animation:loading-bounce 1s ease-in-out infinite}
.loading-indicator__dot:nth-child(2){animation-delay:.1s}
.loading-indicator__dot:nth-child(3){animation-delay:.2s}
.loading-indicator__dot:nth-child(4){animation-delay:.3s}
.loading-indicator__dot:nth-child(5){animation-delay:.4s}
@keyframes loading-bounce{0%,to{transform:scale(.75);opacity:.45}50%{transform:scale(1.35);opacity:1}}
@media (prefers-reduced-motion:reduce){.loading-indicator__dot{animation:none}}
</style>
