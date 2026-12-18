<template>
  <!-- 加入社群（源码 pages/webview/index，name: CommunityWebview，navigationBarTitleText「加入社群」）
       源码组件 _i：全屏 <web-view :src="url">，url 来自路由 query 并 decodeURIComponent -->
  <div class="community-webview">
    <!-- 默认导航栏（App 原生导航：白底 + 返回 + 居中标题） -->
    <div class="webview-navbar">
      <div class="left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      </div>
      <div class="center"><div class="title">加入社群</div></div>
      <div class="right"></div>
    </div>

    <!-- web-view：uni-app H5 下 web-view 即 iframe（与官方行为一致） -->
    <iframe v-if="src" class="webview-frame" :src="src" frameborder="0"
      allow="inline-media-playback; media-playback-requires-user-action=false"></iframe>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const src = ref('')

// 源码 i((e)=>{ if(typeof e?.url==='string' && e.url) try { t.value = decodeURIComponent(e.url) } catch { t.value = e.url } })
try {
  src.value = route.query.url ? decodeURIComponent(route.query.url) : ''
} catch { src.value = route.query.url || '' }

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/synthesis/index')
}
</script>

<style>
.community-webview{width:100vw;height:100vh;display:flex;flex-direction:column;background:#fff}
.webview-navbar{position:relative;z-index:999;height:2.75rem;flex-shrink:0;display:flex;padding-inline:.75rem;
  background-color:#fff}
.webview-navbar .left,.webview-navbar .right{flex:1;flex-shrink:0;display:flex;align-items:center;height:2.75rem}
.webview-navbar .left .back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.webview-navbar .center{display:flex;align-items:center;height:2.75rem}
.webview-navbar .center .title{font-family:semibold,sans-serif;font-weight:600;font-size:1rem;
  line-height:1.375rem;color:#1e2630}
.webview-frame{flex:1;width:100%;border:0;display:block;background:#fff}
</style>
