<script setup>
import { API_BASE } from '../config'
import { reactive, computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

/*
  源码页面：pages/auth/forget/index（__name index，scope data-v-1fa72f4b）
  入口：账户安全 > 登录密码
  组件：Al 页面容器（透明导航 forget-navbar）+ Rl 输入框 + D 按钮
  接口：
    - 发送验证码 POST /sms/send {event:'resetpwd', mobile}
    - 提交重置 POST /user/resetpwd {mobile, newpassword, captcha}（源码 tl.auth.resetLoginPwd）
  源码逻辑：
    - 标题 computed：有 token →「修改密码」，无 token →「找回密码」
    - 手机号校验 cl(手机号)；验证码非空；新密码校验 nl → 长度 6-20
    - 显示/隐藏密码切换（password ↔ text）
    - disabled = 有错误文案 或 三个字段有空
  实测：本账号已登录（有 token）→ 标题「修改密码」；?mode=find 预览「找回密码」态
*/
const router = useRouter()
const API = API_BASE
const token = ref('')
const mode = new URLSearchParams(location.hash.split('?')[1] || '').get('mode') || ''
const findMode = computed(() => mode === 'find')

const state = reactive({
  form: { mobile: '', newpassword: '', captcha: '' },
  errorText: { mobile: '', newpassword: '', captcha: '' },
  showPwd: false,
  sending: false,
  smsSeconds: 0,
  submitting: false
})

const pwdType = computed(() => (state.showPwd ? 'text' : 'password'))
const submitDisabled = computed(() =>
  Object.values(state.errorText).some(Boolean) || Object.values(state.form).some((v) => !v)
)
const sendText = computed(() => {
  if (state.smsSeconds > 0) return `${state.smsSeconds}秒后重试`
  return state.sending ? '发送中' : '发送验证码'
})

const isMobile = (v) => /^1[3-9]\d{9}$/.test(String(v || ''))
const validateMobile = () => {
  const v = state.form.mobile
  state.errorText.mobile = !v ? '请输入您的手机号' : !isMobile(v) ? '请输入正确的手机号' : ''
}
const validateCaptcha = () => {
  state.errorText.captcha = state.form.captcha ? '' : '请输入验证码'
}
const validatePwd = () => {
  const v = state.form.newpassword
  state.errorText.newpassword = !v ? '请输入新密码'
    : (String(v).length < 6 || String(v).length > 20) ? '密码长度6-20' : ''
}

const ensureToken = async () => {
  if (token.value) return token.value
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch { /* 登录失败由接口提示 */ }
  return token.value
}

onMounted(async () => {
  await ensureToken()
  // 登录用户默认带出手机号（源码 wl('user') 用户信息）；无 token（找回密码）留空手填
  if (token.value) {
    try {
      const r = await fetch(`${API}/user/getUserInfo`, { headers: { token: token.value } }).then((x) => x.json())
      if (r.code === 1 && r.data?.mobile) state.form.mobile = r.data.mobile
    } catch { /* 带出失败不影响手填 */ }
  }
})

const onSend = async () => {
  validateMobile()
  if (state.errorText.mobile || state.smsSeconds > 0 || state.sending) return
  state.sending = true
  try {
    const r = await fetch(`${API}/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ event: 'resetpwd', mobile: state.form.mobile })
    }).then((x) => x.json())
    showToast({ message: r.msg || (r.code === 1 ? '发送成功' : '短信发送失败，请重试'), icon: 'none' })
    if (r.code === 1) {
      state.smsSeconds = 120
      const t = setInterval(() => {
        if (--state.smsSeconds <= 0) { state.smsSeconds = 0; clearInterval(t) }
      }, 1000)
    }
  } catch {
    showToast({ message: '短信发送失败，请重试', icon: 'none' })
  } finally {
    state.sending = false
  }
}

const onSubmit = async () => {
  validateMobile(); validateCaptcha(); validatePwd()
  if (submitDisabled.value) return
  state.submitting = true
  showLoadingToast({ message: '正在提交', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/user/resetpwd`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ mobile: state.form.mobile, newpassword: state.form.newpassword, captcha: state.form.captcha })
    }).then((x) => x.json())
    closeToast()
    showToast({ message: r.msg || '修改成功', icon: 'none' })
  } catch {
    closeToast()
    showToast({ message: '提交失败，请返回重试', icon: 'none' })
  } finally {
    state.submitting = false
  }
}

const onBack = () => router.back()
</script>

<template>
  <div class="forget-page">
    <!-- 通用 Al 导航容器：透明背景 nav（源码 forget-navbar bg-color transparent / bg none） -->
    <div class="xh-navbar forget-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title"></span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="forget-content">
      <div class="forget-heading ttf-HYX">{{ findMode ? '找回密码' : '修改密码' }}</div>
      <div class="forget-form">
        <div class="form-field">
          <div class="form-label">手机号码</div>
          <div class="forget-input">
            <div class="inner">
              <input v-model="state.form.mobile" type="tel" placeholder="输入手机号" @blur="validateMobile">
            </div>
            <div v-if="state.errorText.mobile" class="error-text">{{ state.errorText.mobile }}</div>
          </div>
        </div>
        <div class="form-field">
          <div class="form-label">验证码</div>
          <div class="code-row">
            <div class="forget-input code-input">
              <div class="inner">
                <input v-model="state.form.captcha" type="text" placeholder="输入4-6位验证码" @blur="validateCaptcha">
              </div>
              <div v-if="state.errorText.captcha" class="error-text">{{ state.errorText.captcha }}</div>
            </div>
            <div class="send-code-button" @click="onSend">{{ sendText }}</div>
          </div>
        </div>
        <div class="form-field">
          <div class="form-label">设置新密码</div>
          <div class="forget-input">
            <div class="inner">
              <input v-model="state.form.newpassword" :type="pwdType" placeholder="输入至少6位密码" maxlength="20" @blur="validatePwd">
              <text v-if="state.form.newpassword" class="password-toggle" @click="state.showPwd = !state.showPwd">{{ state.showPwd ? '隐藏' : '显示' }}</text>
            </div>
            <div v-if="state.errorText.newpassword" class="error-text">{{ state.errorText.newpassword }}</div>
          </div>
        </div>
      </div>
      <div class="forget-submit" :class="{ 'forget-submit--disabled': submitDisabled }" @click="onSubmit">提交</div>
    </div>
  </div>
</template>

<style scoped>
/* ===== 透明导航（forget-navbar，padding-inline 1.125rem，源码 1:1） ===== */
.forget-navbar .xh-navbar-inner{padding-inline:1.125rem}
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff}
.forget-navbar .xh-navbar-inner{background:transparent}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* ===== forget-page（源码 scope data-v-1fa72f4b，1:1，rpx÷32→rem） ===== */
.forget-page{position:relative;min-height:100vh;overflow:hidden;background-color:#fff;font-family:regular}
.forget-content{box-sizing:border-box;width:100%;padding:1.75rem 2.25rem 0}
.forget-heading{display:flex;align-items:center;height:4.1875rem;font-size:2rem;line-height:1;color:#1e2630}
.forget-form{margin-top:1.9375rem}
.form-field{margin-top:1.125rem}
.form-field:first-child{margin-top:0}
.form-label{height:1.25rem;margin-bottom:.375rem;font-size:.875rem;line-height:1.25rem;color:#1e2630}
.forget-input{position:relative}
.forget-input .inner{box-sizing:border-box;display:flex;align-items:center;height:3.125rem;padding:0 .5625rem;border:.03125rem solid rgba(228,235,243,1);border-radius:.25rem;background:#fff}
.forget-input input{width:100%;height:1.25rem;border:none;outline:none;background:transparent;color:#1e2630;font-family:regular,sans-serif;font-size:.875rem;line-height:1.25rem}
.forget-input input::placeholder{color:rgba(30,38,48,.2)}
.code-row{display:flex;align-items:flex-start}
.code-row .code-input{flex:1;min-width:0}
.code-row .code-input .inner{padding-right:0}
.error-text{font-size:.75rem;line-height:.875rem;color:#ee0a24;margin-top:.125rem}
.password-toggle{flex-shrink:0;font-size:.75rem;color:#1f50f1;cursor:pointer}
.send-code-button{position:relative;z-index:1;flex-shrink:0;width:6.8125rem;height:3.125rem;margin-left:-.5rem;border-radius:.5rem;background-color:#184aef;font-family:semibold,sans-serif;font-size:.875rem;line-height:3.125rem;color:#fff;text-align:center;cursor:pointer}
.forget-submit{height:3.375rem;margin-top:3.75rem;border-radius:.5rem;background-image:url(/img/auth/carrier-login-button.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;font-family:semibold,sans-serif;font-size:1.0625rem;line-height:3.375rem;color:#fff;text-align:center;cursor:pointer}
.forget-submit--disabled{opacity:.5}
</style>
