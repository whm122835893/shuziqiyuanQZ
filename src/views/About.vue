<script setup>
import { API_BASE } from '../config'
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { aboutus as ABOUT_CONTENT } from '../mock/data'

/*
  源码页面：pages/setting/about/index（组件 zo，scope data-v-d1771dae，name index）
  容器：Al title「关于我们」
  结构（Atomic 类）：flex-col items-center pt-138rpx
    - image app-name.png w-314 h-162（源码 cache CDN，已本地化品牌 logo）
    - 「版本号：x.x.x」text-#27292D mt-80rpx
    - rich-text content=aboutus.value（px-32rpx pt-42rpx）
  接口：
    POST /index/getConfigV2 {key:"aboutus"} → data.aboutus.value（富文本 HTML）
    版本号：plus.runtime.getProperty(appid).version（App）/ uni.getSystemInfoSync().appVersion（H5）
  实测：aboutus.value = "<p>秉承"响应国家文化数字化战略"的宗旨，将传统文化和数字艺术相结合，为传统文化艺术进行数字经济赋能。</p>"
  背景：源码 about.css 深色 #0c0d0d + auth/bg.png（但组件实际浅色 text-#27292D，以组件为准，用浅色白底）
*/
const API = API_BASE
const route = useRoute()
const version = ref('1.2.2')
// 默认走 mock（原站实测文案，断网也有内容），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const content = ref(useMock.value ? ABOUT_CONTENT : '')
const loading = ref(false)

const onBack = () => history.back()

async function load() {
  if (useMock.value) return
  loading.value = true
  try {
    const r = await fetch(`${API}/index/getConfigV2`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'aboutus' })
    }).then((x) => x.json())
    content.value = r.data?.aboutus?.value || ABOUT_CONTENT
  } catch (e) {
    content.value = ABOUT_CONTENT
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="about-page-wrap">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack"></div>
        <div class="center"><span class="title">关于我们</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="about-page">
      <img class="app-name" src="/img/about/app-name-logo.png" alt="数字起源">
      <div class="version">版本号：{{ version }}</div>
      <div class="rich-content" v-html="content"></div>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* 源码 Atomic：flex-col items-center pt-138rpx(4.3125rem) */
.about-page{min-height:100vh;box-sizing:border-box;background:#fff;display:flex;flex-direction:column;align-items:center;padding-top:4.3125rem}
.app-name{width:9.8125rem;height:2.0625rem;object-fit:contain}
.version{margin-top:2.5rem;font-size:.875rem;line-height:1.25rem;color:#27292d;font-family:regular,sans-serif}
/* 源码 px-32rpx pt-42rpx */
.rich-content{width:100%;box-sizing:border-box;padding:1.3125rem 1rem 2rem;font-size:.875rem;line-height:1.6;color:#1e2630;font-family:regular,sans-serif}
.rich-content :deep(p){margin:0 0 .75rem;text-indent:2em}
</style>
