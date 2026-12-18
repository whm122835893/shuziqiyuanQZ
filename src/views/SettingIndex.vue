<script setup>
import { ref } from 'vue'
import { showConfirmDialog, showToast } from 'vant'
import { useRouter } from 'vue-router'
import { clearLogin, goLogin } from '../utils/auth'

/*
  源码页面：pages/setting/index/index（组件 io，scope data-v-42d08c33，name index）
  容器：Al bg-color #F3F2ED + bg-image /static/img/auth/page-bg.png（浅色底纹）
  结构：三组白色圆角卡片，每行 图标(size20) + 文字(28rpx HYX) + 右箭头(size12)
   组1：个人信息 → Info；操作密码 → ActionPassword
   组2：关于我们 → About；隐私政策 → RichText?key=privacy_agreement
   组3：注销账号 → DeleteAccount；退出登录 → 确认弹窗 → user.logout
  图标（源码 static/icon/，本地化 public/img/icon/）：
    user-info.png / user-deal.png / user-ys.png / delete-account.png / logout.png / arrow-right.png
  注：源码 scope CSS 是旧深色主题残留（.setting/.block 黑底），组件实际用 Atomic 类渲染浅色卡片，以组件为准
*/
const router = useRouter()
const token = ref(localStorage.getItem('token') || '')

const go = (route) => {
  if (route) router.push(route)
}

const onLogout = async () => {
  try {
    await showConfirmDialog({ title: '提示', message: '确定要退出登录？' })
    clearLogin()
    token.value = ''
    showToast({ message: '已退出登录', icon: 'none' })
    goLogin(router)
  } catch (e) {
    // 取消
  }
}
</script>

<template>
  <div class="setting-page-wrap">
    <!-- 导航栏（源码 Al 容器 title「设置」；实际组件无 header，此处补通用返回以符合 H5） -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="$router.back()"></div>
        <div class="center"><span class="title">设置</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="setting-page" :style="{ backgroundImage: 'url(/img/auth/page-bg.png)' }">
      <!-- 组1 -->
      <div class="card-group">
        <div class="row" @click="go('/pages/setting/info/index')">
          <img class="row-icon" src="/img/icon/user-info.png" alt="">
          <span class="row-label">个人信息</span>
          <img class="arrow" src="/img/icon/arrow-right.png" alt="">
        </div>
        <div class="row" @click="go('/pages/setting/actionPassword/index')">
          <img class="row-icon" src="/img/icon/user-deal.png" alt="">
          <span class="row-label">操作密码</span>
          <img class="arrow" src="/img/icon/arrow-right.png" alt="">
        </div>
      </div>
      <!-- 组2 -->
      <div class="card-group">
        <div class="row" @click="go('/pages/setting/about/index')">
          <img class="row-icon" src="/img/icon/user-info.png" alt="">
          <span class="row-label">关于我们</span>
          <img class="arrow" src="/img/icon/arrow-right.png" alt="">
        </div>
        <div class="row" @click="go('/pages/richText/index?key=privacy_agreement')">
          <img class="row-icon" src="/img/icon/user-ys.png" alt="">
          <span class="row-label">隐私政策</span>
          <img class="arrow" src="/img/icon/arrow-right.png" alt="">
        </div>
      </div>
      <!-- 组3 -->
      <div class="card-group">
        <div class="row" @click="go('/pages/auth/deleteAccount/index')">
          <img class="row-icon" src="/img/icon/delete-account.png" alt="">
          <span class="row-label">注销账号</span>
          <img class="arrow" src="/img/icon/arrow-right.png" alt="">
        </div>
        <div class="row" @click="onLogout">
          <img class="row-icon" src="/img/icon/logout.png" alt="">
          <span class="row-label">退出登录</span>
          <img class="arrow" src="/img/icon/arrow-right.png" alt="">
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 通用 Al 导航 */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* 源码 Atomic 类等价还原：px-32rpx(1rem) / bg-[#fff] / mt-20rpx(0.625rem) / py-32rpx(1rem) / pl-14rpx / 28rpx / hyzkt */
.setting-page{min-height:100vh;box-sizing:border-box;background-color:#f3f2ed;background-size:23.4375rem auto;background-repeat:no-repeat;padding:2.75rem 1rem 2rem}
.card-group{background:#fff;border-radius:.5rem;padding:0 .8125rem;margin-top:.625rem}
.card-group .row{display:flex;align-items:center;justify-content:space-between;padding-block:1rem;min-height:3.5rem;box-sizing:border-box}
.row-icon{width:1.25rem;height:1.25rem;flex-shrink:0;object-fit:contain}
.row-label{flex:1;padding-left:.4375rem;font-family:ttf-HYX,sans-serif;font-size:.875rem;line-height:1.25rem;color:#27292d}
.arrow{width:.75rem;height:.75rem;flex-shrink:0;opacity:.5}
</style>
