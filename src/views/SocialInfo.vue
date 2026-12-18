<script setup>
import { API_BASE } from '../config'
import { reactive, onMounted } from 'vue'
import { showToast } from 'vant'

/*
  源码页面：pages/setting/socialInfo/index（组件 Uo，scope data-v-2e894e58，name index）
  容器：Al title「社交信息」bg-color #FFFFFF
  结构：social-info-card（12rem 高，白底圆角）内两字段：
    QQ号（前缀 QQ.png 53×63）/ 微信号（前缀 WX.png 67×54）
    输入框 social-input（背景 social-info-input-bg.png 100% 100%）
    前缀图标 + placeholder「请输入」
    save-button「 保存 」（primary-action-bg.png，圆角 .75rem）
  逻辑：
    watchEffect 从 user store 的 userInfo 回填 qq/wechat
    o 保存：qq 空→toast「请输入QQ号」；wechat 空→toast「请输入微信号」；
            都有→user.updateInfo({qq,wechat})（源码 store 方法，底层 POST /user/profile）
  接口：GET /user/getUserInfo（回填）、POST /user/profile {qq,wechat}（保存）
*/
const API = API_BASE
const form = reactive({ qq: '', wechat: '' })
const stateToken = { value: '' }

async function login() {
  const r = await fetch(`${API}/user/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
  }).then((x) => x.json())
  stateToken.value = r.data?.userinfo?.token || ''
}

async function load() {
  try {
    const r = await fetch(`${API}/user/getUserInfo`, { headers: { token: stateToken.value } }).then((x) => x.json())
    const u = r.data || {}
    form.qq = u.qq || ''
    form.wechat = u.wechat || ''
  } catch (e) {}
}

async function save() {
  if (!form.qq) return showToast({ message: '请输入QQ号', icon: 'none' })
  if (!form.wechat) return showToast({ message: '请输入微信号', icon: 'none' })
  try {
    const r = await fetch(`${API}/user/profile`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: stateToken.value },
      body: JSON.stringify({ qq: form.qq, wechat: form.wechat })
    }).then((x) => x.json())
    showToast({ message: r.msg || '保存成功', icon: 'none' })
  } catch (e) {
    showToast({ message: '保存失败', icon: 'none' })
  }
}

const onBack = () => history.back()
onMounted(async () => { await login(); load() })
</script>

<template>
  <div class="social-page-wrap">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack"></div>
        <div class="center"><span class="title">社交信息</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="social-page">
      <div class="social-card">
        <div class="field">
          <div class="label">QQ号</div>
          <div class="input-wrap">
            <img class="prefix qq" src="/img/common/QQ.png" alt="">
            <input v-model="form.qq" placeholder="请输入" maxlength="20">
          </div>
        </div>
        <div class="field">
          <div class="label">微信号</div>
          <div class="input-wrap">
            <img class="prefix wx" src="/img/common/WX.png" alt="">
            <input v-model="form.wechat" placeholder="请输入" maxlength="30">
          </div>
        </div>
      </div>
      <div class="save-btn" @click="save">保 存</div>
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

/* 源码 scope data-v-2e894e58，1:1（rpx÷32→rem） */
.social-page{padding-top:.875rem;min-height:100vh;box-sizing:border-box;background:#fff}
.social-card{height:12rem;margin:0 1rem;padding:.5625rem .6875rem .6875rem;box-sizing:border-box;background-color:#fff;border:.0625rem solid rgb(241,241,241);border-radius:.5rem}
.field + .field{margin-top:1.125rem}
.label{display:block;font-family:regular,sans-serif;font-weight:400;font-size:.875rem;line-height:1.25rem;color:#1e2630;margin-bottom:.375rem}
.input-wrap{display:flex;align-items:center;height:3.125rem;padding:0 .625rem;box-sizing:border-box;background-image:url(/img/setting/social-info-input-bg.png);background-repeat:no-repeat;background-size:100% 100%}
.input-wrap .prefix{flex-shrink:0;object-fit:contain}
.input-wrap .prefix.qq{width:1.63575rem;height:1.94384rem;margin-right:.55175rem}
.input-wrap .prefix.wx{width:2.07259rem;height:1.67638rem;margin-right:.11491rem}
.input-wrap input{flex:1;min-width:0;height:1.25rem;border:0;outline:none;background:transparent;font-family:regular,sans-serif;font-size:.875rem;line-height:1.25rem;color:rgba(30,38,48,1)}
.input-wrap input::placeholder{color:rgba(30,38,48,.2)}
.save-btn{width:calc(100% - 2rem);height:3.25rem;margin:1.5rem 1rem 0;border-radius:.75rem;display:flex;align-items:center;justify-content:center;font-family:semibold,sans-serif;font-weight:600;font-size:1rem;color:#fff;background-image:url(/img/buttons/primary-action-bg.png);background-size:100% 100%;background-repeat:no-repeat;letter-spacing:.125rem}
</style>
