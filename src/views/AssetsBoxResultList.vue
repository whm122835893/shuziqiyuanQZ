<script setup>
import { IMG_BASE } from '../config'
/**
 * 资产 · 开盒结果列表（批量）
 * 源码 pages/assets/detail/box/resultList（组件 Go，scope data-v-8afd1156）
 * 数据来自 storage openReslutList（批量开盒成功时写入），逐项 delay 70ms 入场
 */
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const IMG = IMG_BASE
const imgUrl = (p, w) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p + (w ? `?x-oss-process=image/resize,w_${w}` : '')) : '')
const list = ref([])
const show = ref(false)
onMounted(() => {
  let arr = []
  try { arr = JSON.parse(localStorage.getItem('openReslutList') || '[]') } catch (e) {}
  if (!Array.isArray(arr) || !arr.length) { router.back(); return }
  list.value = arr
  requestAnimationFrame(() => { show.value = true })
})
</script>

<template>
  <div class="result-page" :style="{ backgroundImage: 'url(/img/auth/page-bg.png)' }">
    <div class="navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><span>开盒结果</span><i></i></div>
    <div class="result-list">
      <div v-for="(it, i) in list" :key="it.id + '-' + i" class="item" :class="{ show }" :style="show ? { animationDelay: (70 * i) + 'ms' } : {}">
        <img class="img" :src="imgUrl(it.main_image, 528)" alt="">
        <div class="name">{{ it.name }}</div>
        <div class="code">#{{ it.collection_code }}</div>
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
.result-list { padding: 1rem; padding-bottom: calc(1rem + env(safe-area-inset-bottom)); display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
.item { background: rgba(255,255,255,.9); border-radius: .5rem; padding: .75rem; display: flex; flex-direction: column; align-items: center; opacity: 0; transform: translateY(.8125rem) scale(.98); }
.item.show { animation: resultItemIn .8s ease-out forwards; }
.item .img { width: 100%; max-width: 8.75rem; height: 8.75rem; object-fit: cover; background: #f6f5f5; border-radius: .375rem; }
.item .name { margin-top: .5625rem; font-weight: 500; font-size: .9375rem; color: #222; text-align: center; word-break: break-all; }
.item .code { margin-top: .3125rem; font-size: .75rem; color: rgba(0,0,0,.55); }
@keyframes resultItemIn { to { opacity: 1; transform: translateY(0) scale(1); } }
</style>
