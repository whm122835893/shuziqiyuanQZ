<script setup>
import { useRouter } from 'vue-router'

/*
  源码页面：pages/setting/numberSafe/index（name「账户安全」，scope data-v-c1314bf2，auth:true，navigationStyle custom）
  入口：侧栏「账户设置 > 账户安全」route NumberSafe
  组件：di 主页面（Al 容器 title「账户安全」back-btn-icon number-safe-back）+ 3 行静态列表，无接口
  三行（源码 1:1）：
    登录密码  图标 number-safe-login-password（size20） → go ResetPwd  → pages/auth/forget/index
    操作密码  图标 number-safe-action-password（size20） → go ActionPassword → pages/setting/actionPassword/index
    注销账号  图标 number-safe-delete-account（size20） → go DeleteAccount → pages/auth/deleteAccount/index
    每行右侧箭头 number-safe-arrow-right
  源码 CSS：
    .number-safe padding .5rem 1rem 0
    .card height 9.75rem 圆角 .5rem 白底 inset 0 0 0 .0625rem #f2f2f2
    .item height 3.25rem margin 0 .8125rem，前两行 after 下分割线 rgba(0,0,0,.1)
    .label margin-left .4375rem font .8125rem #1e2630
  素材：public/img/icon/number-safe-*.png（60×60 图标 / 48×48 箭头，源码 static/icon/）
  说明：三个跳转目标页已复刻并接线（忘记密码/操作密码/注销账号）
*/
const router = useRouter()
const onBack = () => router.back()
const go = (name) => {
  const map = {
    ResetPwd: '/pages/auth/forget/index',
    ActionPassword: '/pages/setting/actionPassword/index',
    DeleteAccount: '/pages/auth/deleteAccount/index'
  }
  router.push(map[name])
}
</script>

<template>
  <div class="number-safe-page">
    <!-- 通用 Al 导航容器：title「账户安全」，自定义返回键 number-safe-back -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title">账户安全</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="number-safe">
      <div class="number-safe__card">
        <div class="number-safe__item number-safe__item--divider" @click="go('ResetPwd')">
          <div class="number-safe__main">
            <img class="number-safe__icon" src="/img/icon/number-safe-login-password.png" alt="">
            <div class="number-safe__label">登录密码</div>
          </div>
          <img class="number-safe__arrow" src="/img/icon/number-safe-arrow-right.png" alt="">
        </div>
        <div class="number-safe__item number-safe__item--divider" @click="go('ActionPassword')">
          <div class="number-safe__main">
            <img class="number-safe__icon" src="/img/icon/number-safe-action-password.png" alt="">
            <div class="number-safe__label">操作密码</div>
          </div>
          <img class="number-safe__arrow" src="/img/icon/number-safe-arrow-right.png" alt="">
        </div>
        <div class="number-safe__item" @click="go('DeleteAccount')">
          <div class="number-safe__main">
            <img class="number-safe__icon" src="/img/icon/number-safe-delete-account.png" alt="">
            <div class="number-safe__label">注销账号</div>
          </div>
          <img class="number-safe__arrow" src="/img/icon/number-safe-arrow-right.png" alt="">
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== 通用 Al 导航（源码 Al，title「账户安全」back-btn-icon number-safe-back） ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* ===== number-safe（源码 scope data-v-c1314bf2，1:1） ===== */
.number-safe{padding:.5rem 1rem 0;padding-top:calc(2.75rem + .5rem)}
.number-safe__card{height:9.75rem;overflow:hidden;background:#fff;border-radius:.5rem;box-shadow:inset 0 0 0 .0625rem #f2f2f2}
.number-safe__item{position:relative;display:flex;align-items:center;justify-content:space-between;height:3.25rem;margin:0 .8125rem}
.number-safe__item--divider:after{position:absolute;right:0;bottom:0;left:0;height:.03125rem;background:rgba(0,0,0,.1);content:""}
.number-safe__main{display:flex;align-items:center}
.number-safe__icon{width:1.25rem;height:1.25rem;flex-shrink:0}
.number-safe__label{margin-left:.4375rem;font-family:regular,sans-serif;font-size:.8125rem;font-weight:400;line-height:1.125rem;color:#1e2630}
.number-safe__arrow{width:.75rem;height:.75rem;flex-shrink:0}
</style>
