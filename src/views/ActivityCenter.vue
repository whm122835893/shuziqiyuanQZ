<template>
  <div class="activity-center-page">
    <!-- 顶部导航（源码 M navbar：透明背景，无占位，默认返回键） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      </div>
    </div>

    <div class="activity-center">
      <img class="activity-center__hero" src="/img/synthesis/activity-center-hero.png" alt="">
      <div class="activity-center__grid">
        <div class="activity-center__card" @click="go('/pages/synthesis/activity/index')">
          <img class="activity-center__card-image" src="/img/synthesis/activity-center-synthesis.png" alt="合成活动">
        </div>
        <div class="activity-center__card" @click="go('/pages/collectionUpgrade/index')">
          <img class="activity-center__card-image" src="/img/synthesis/activity-center-upgrade.png" alt="升级中心">
        </div>
        <div class="activity-center__card" @click="onLottery">
          <img class="activity-center__card-image" src="/img/synthesis/activity-center-lottery.png" alt="抽签活动">
        </div>
        <div class="activity-center__card" @click="go('/pages/shop/index')">
          <img class="activity-center__card-image" src="/img/synthesis/activity-center-shop.png" alt="水晶商店">
        </div>
      </div>
      <div class="activity-center__community" @click="onCommunity">
        <img class="activity-center__community-image" src="/img/synthesis/activity-center-community.png" alt="社区">
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { showToast } from 'vant'

const router = useRouter()
// 源码：返回 uni.navigateBack
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}
const go = (path) => router.push(path)
// 源码：lottery_url 有值跳转、为空才 toast。实测 POST /index/getConfigV2 {key:"lottery_url"}
// 返回 value="/pages/lottery/index?id=1"（2026-12-11），故跳站内抽奖活动页
const onLottery = () => {
  const lotteryUrl = '/pages/lottery/index?id=1'
  if (!lotteryUrl) return showToast({ message: '暂无抽奖活动', icon: 'none' })
  router.push('/pages/lottery/index')
}
// 源码 fi()：sq_url 有值 → v.go({name:"CommunityWebview", query:{url:encodeURIComponent(l)}})，
// 为空 toast「社群链接暂不可用」。实测 POST /index/getConfigV2 {key:"sq_url"}
// 返回 value="https://qm.qq.com/q/wWIrasGc2y"（2026-12-11）
const onCommunity = () => {
  const sqUrl = 'https://qm.qq.com/q/wWIrasGc2y'
  if (!sqUrl) return showToast({ message: '社群链接暂不可用', icon: 'none' })
  router.push(`/pages/webview/index?url=${encodeURIComponent(sqUrl)}`)
}
</script>

<style scoped>
/* 页面壳（源码 Al bg-color #F6F7FC + synthesis/index.css .activity-center） */
.activity-center-page{min-height:100vh;background-color:#f6f7fc}

/* 顶部导航（源码 app.css xh-navbar 规则 1:1） */
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem;pointer-events:none}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start;pointer-events:auto}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}

/* 活动中心主体（源码 pages/synthesis/index.css 原值） */
.activity-center{box-sizing:border-box;min-height:50.75rem;padding-bottom:4.6875rem;background-color:#f6f7fc}
.activity-center__hero{display:block;width:23.4375rem}
.activity-center__grid{display:grid;width:21.1875rem;margin:-1.75rem auto 0;
  grid-template-columns:repeat(2,10.375rem);column-gap:.4375rem;row-gap:.4375rem}
.activity-center__card{width:10.375rem;cursor:pointer}
.activity-center__card:active{opacity:.88}
.activity-center__card-image{display:block;width:10.375rem}
.activity-center__community{width:21.1875rem;margin:.625rem auto 0}
.activity-center__community-image{display:block;width:21.1875rem}
</style>
