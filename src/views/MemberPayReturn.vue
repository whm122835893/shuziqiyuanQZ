<template>
  <!--
    会员支付返回页（源码 pages/mine/vip-rai，name: MemberPayReturn，zi 组件）
    源码实现仅一行：onLoad → v.go({name:"DoMember"}, uni.redirectTo)，渲染空 view
  -->
  <div class="vip-rai-page"></div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
onMounted(() => router.replace('/pages/member/index'))
</script>

<style scoped>
.vip-rai-page{min-height:100vh;background:#fff}
</style>
