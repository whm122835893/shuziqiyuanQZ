<script setup>
import { IMG_BASE } from '../config'
/**
 * 资产 · 开盒结果（单个）
 * 源码 pages/assets/detail/box/reslut（组件 qo，scope data-v-3ba836b3）
 * 数据来自 storage openReslut（开盒成功时写入）
 * bg：#F3F2ED + /img/auth/page-bg.png（源码 auth/page-bg.png）
 */
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const IMG = IMG_BASE
const imgUrl = (p, w) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p + (w ? `?x-oss-process=image/resize,w_${w}` : '')) : '')
const result = ref(null)
const show = ref(false)
onMounted(() => {
  let r = null
  try { r = JSON.parse(localStorage.getItem('openReslut') || 'null') } catch (e) {}
  if (!r) { router.back(); return }
  result.value = r
  requestAnimationFrame(() => { show.value = true })
})
</script>

<template>
  <div class="result-page" :style="{ backgroundImage: 'url(/img/auth/page-bg.png)' }">
    <div class="navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><span>开盒结果</span><i></i></div>
    <div v-if="result" class="reslut-page">
      <div class="result-card" :class="{ show }">
        <img :src="imgUrl(result.main_image, 528)" alt="">
        <div class="name">{{ result.name }}</div>
        <div class="code">#{{ result.collection_code }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.result-page { min-height: 100vh; background-color: #f3f2ed; background-size: 100% auto; background-repeat: no-repeat; }
.navbar { display: flex; align-items: center; height: 2.75rem; padding: 0 .9375rem; }
.navbar span { flex: 1; text-align: center; font-size: 1rem; font-weight: 600; color: #222; }
.navbar i { width: 1rem; }
.back-btn { width: 1rem; height: 1rem; }
.reslut-page { display: flex; flex-direction: column; align-items: center; padding: 2rem 1rem; }
.result-card { width: 100%; max-width: 21.4375rem; background: rgba(255,255,255,.9); border-radius: .5rem; padding: 1.25rem .875rem; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; opacity: 0; transform: translateY(.9375rem) scale(.98); }
.result-card.show { animation: resultIn .8s ease-out forwards; }
.result-card img { width: 16.5rem; max-width: 100%; height: 17rem; object-fit: cover; background: #f6f5f5; border-radius: .375rem; }
.result-card .name { margin-top: 1.25rem; font-weight: 500; font-size: 1.375rem; color: #222; padding: 0 1.25rem; text-align: center; word-break: break-all; }
.result-card .code { margin-top: .5625rem; font-size: .875rem; color: rgba(0,0,0,.55); }
@keyframes resultIn { to { opacity: 1; transform: translateY(0) scale(1); } }
</style>
