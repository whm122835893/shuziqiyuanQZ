<script setup>
import { useRoute, useRouter } from 'vue-router'
const route = useRoute()
const router = useRouter()
// 图标用原站 tabBar 真 PNG（普通态/active 态），与 manifest tabBar 配置一致（iconWidth 22px）
// 卡包体系已删除，故仅保留首页/探索/公告/我的 4 个 tab
const tabs = [
  { path: '/pages/tabbar/home/index', text: '首页', icon: 'index' },
  { path: '/pages/tabbar/market/index', text: '探索', icon: 'market' },
  { path: '/pages/tabbar/notice/index', text: '公告', icon: 'notice' },
  { path: '/pages/tabbar/user/index', text: '我的', icon: 'my' }
]
const iconSrc = (t, active) => `/tabBar/${t.icon}${active ? '-active' : ''}.png`
</script>

<template>
  <nav class="tabbar">
    <div
      v-for="t in tabs"
      :key="t.path"
      class="tabbar__item"
      :class="{ active: route.path === t.path }"
      @click="router.push(t.path)"
    >
      <img class="tabbar__icon" :src="iconSrc(t, route.path === t.path)" alt="" />
      <span class="tabbar__text">{{ t.text }}</span>
    </div>
  </nav>
</template>

<style scoped>
.tabbar{
  position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:100;
  display:flex;width:23.4375rem;height:4.4375rem;padding:.375rem .75rem calc(.375rem + env(safe-area-inset-bottom,0));
  align-items:center;justify-content:space-between;background:#fff;
  border-top:.03125rem solid rgba(0,0,0,.05);box-sizing:border-box;
}
.tabbar__item{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1875rem;flex:1;cursor:pointer;color:#babcbf}
.tabbar__icon{width:1.375rem;height:1.375rem;object-fit:contain}
.tabbar__text{font-size:.625rem;color:#babcbf;line-height:1}
.tabbar__item.active{color:#2c52ee}
.tabbar__item.active .tabbar__text{color:#2c52ee;font-weight:600}
</style>
