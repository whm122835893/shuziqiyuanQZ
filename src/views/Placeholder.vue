<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <div class="placeholder">
    <div class="placeholder__title">{{ route.name }}</div>
    <div class="placeholder__path">{{ route.path }}</div>
    <div class="placeholder__hint">页面待复刻</div>
  </div>
</template>

<style scoped>
.placeholder{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:.5rem}
.placeholder__title{font-size:1.25rem;font-weight:700}
.placeholder__path{font-size:.75rem;color:#9aa0aa}
.placeholder__hint{font-size:.75rem;color:#2c52ee;margin-top:1rem;padding:.4rem 1rem;border:1px solid #2c52ee;border-radius:1rem}
</style>
