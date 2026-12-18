<script setup>
import { useRoute } from 'vue-router'
import TabBar from './components/TabBar.vue'
const route = useRoute()
const tabPages = [
  '/pages/tabbar/home/index',
  '/pages/tabbar/market/index',
  '/pages/tabbar/notice/index',
  '/pages/tabbar/user/index'
]
</script>

<template>
  <div class="app-shell">
    <router-view />
    <TabBar v-if="tabPages.includes(route.path)" />
  </div>
</template>
