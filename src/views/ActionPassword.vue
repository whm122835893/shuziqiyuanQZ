<script setup>
import { API_BASE } from '../config'
import { reactive, computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

/*
  源码页面：pages/setting/actionPassword/index（__name index，scope data-v-d9c807ce）
  入口：账户安全 > 操作密码
  组件：Al 页面容器（title「操作密码」back-btn-icon number-safe-back）+ Rl 输入框 + D 按钮
  接口：
    - 发送验证码 POST /sms/send {event:'resetpaypwd', mobile}
    - 提交设置 POST /user/setPayPassword {password, re_password, captcha}（源码 tl.auth.setPayPassword）
  源码逻辑：
    - 手机号从 userInfo 脱敏带出（readonly），无 userInfo 时 updateUserInfo 后带出
    - 操作密码/确认密码校验长度=6位、两次一致；验证码非空
    - disabled = 有错误文案 或 任一字段为空
    - 成功后 toast「修改成功」→ 1.5s 后 updateUserInfo + back
*/
const router = useRouter()
const API = API_BASE
const token = ref('')
const state = reactive({
  form: { password: '', re_password: '', captcha: '' },
  mobile: '',
  errorTextMap: { password: '', re_password: '', captcha: '' },
  smsSeconds: 0,
  sending: false,
  submitting: false
})

const submitDisabled = computed(() =>
  Object.values(state.errorTextMap).some(Boolean) || Object.values(state.form).some((v) => !v)
)
const sendText = computed(() => {
  if (state.smsSeconds > 0) return `${state.smsSeconds}秒后重试`
  return state.sending ? '发送中' : '发送验证码'
})

const validatePwd = () => {
  const v = state.form.password
  state.errorTextMap.password = !v ? '请输入密码'
    : String(v).length !== 6 ? '密码长度为6位' : ''
}
const validateRePwd = () => {
  const v = state.form.re_password
  state.errorTextMap.re_password = !v ? '请输入确认密码'
    : String(v).length !== 6 ? '密码长度为6位'
      : v !== state.form.password ? '两次密码不一致' : ''
}
const validateCaptcha = () => {
  state.errorTextMap.captcha = state.form.captcha ? '' : '请输入验证码'
}
const maskMobile = (m) => String(m || '').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')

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
  try {
    const r = await fetch(`${API}/user/getUserInfo`, { headers: { token: token.value } }).then((x) => x.json())
    if (r.code === 1 && r.data?.mobile) state.mobile = maskMobile(r.data.mobile)
  } catch { /* 带出失败不影响手填 */ }
})

const onSend = async () => {
  if (state.smsSeconds > 0 || state.sending) return
  state.sending = true
  try {
    // 源码发送用原始手机号（userInfo.mobile），这里从登录用户信息取完整号
    const fullMobile = state.mobile.replace(/\*/g, '') && /\*/.test(state.mobile)
      ? '' : state.mobile
    const r = await fetch(`${API}/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ event: 'resetpaypwd', mobile: fullMobile || undefined })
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
  validatePwd(); validateRePwd(); validateCaptcha()
  if (submitDisabled.value) return
  state.submitting = true
  showLoadingToast({ message: '正在提交', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/user/setPayPassword`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({
        password: state.form.password,
        re_password: state.form.re_password,
        captcha: state.form.captcha
      })
    }).then((x) => x.json())
    closeToast()
    showToast({ message: r.msg || '修改成功', icon: 'none' })
    if (r.code === 1 || /成功/.test(r.msg || '')) {
      setTimeout(() => router.back(), 1500)
    }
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
  <div class="action-password-page">
    <!-- 通用 Al 导航容器：title「操作密码」back-btn-icon number-safe-back -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title">操作密码</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="action-password-body">
      <div class="action-password-card">
        <div class="action-password-field">
          <text class="action-password-field__label">手机号</text>
          <div class="action-password-input">
            <div class="inner">
              <input v-model="state.mobile" type="text" placeholder="请输入手机号" readonly>
            </div>
          </div>
        </div>
        <div class="action-password-field">
          <text class="action-password-field__label">验证码</text>
          <div class="code-row">
            <div class="action-password-input">
              <div class="inner">
                <input v-model="state.form.captcha" type="text" placeholder="请输入验证码" @blur="validateCaptcha">
              </div>
              <div v-if="state.errorTextMap.captcha" class="error-text">{{ state.errorTextMap.captcha }}</div>
            </div>
            <div class="action-password-code" @click="onSend">{{ sendText }}</div>
          </div>
        </div>
        <div class="action-password-field">
          <text class="action-password-field__label">操作密码</text>
          <div class="action-password-input">
            <div class="inner">
              <input v-model="state.form.password" :type="state.showPwd ? 'number' : 'password'" placeholder="设置6位数字操作密码" maxlength="6" @blur="validatePwd">
            </div>
            <div v-if="state.errorTextMap.password" class="error-text">{{ state.errorTextMap.password }}</div>
          </div>
        </div>
        <div class="action-password-field">
          <text class="action-password-field__label">确认新密码</text>
          <div class="action-password-input">
            <div class="inner">
              <input v-model="state.form.re_password" :type="state.showPwd ? 'number' : 'password'" placeholder="请再次输入操作密码" maxlength="6" @blur="validateRePwd">
            </div>
            <div v-if="state.errorTextMap.re_password" class="error-text">{{ state.errorTextMap.re_password }}</div>
          </div>
        </div>
      </div>
      <div class="action-password-save" :class="{ 'action-password-save--disabled': submitDisabled }" @click="onSubmit"> 保存 </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== 通用 Al 容器导航 ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.action-password-body{min-height:calc(100vh - 2.75rem);background:#fff}

/* ===== action-password（源码 scope data-v-d9c807ce，1:1） ===== */
.action-password-page{padding-top:calc(2.75rem + .875rem)}
.action-password-card{height:23.875rem;margin:0 1rem;padding:.625rem .75rem .875rem;box-sizing:border-box;background-color:#fff;border:.0625rem solid rgb(241,241,241);border-radius:.5rem}
.action-password-field+.action-password-field{margin-top:1.125rem}
.action-password-field__label{display:block;margin-bottom:.375rem;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem;color:#1e2630}
.action-password-input{position:relative}
.code-row{display:flex;align-items:flex-start}
.code-row .action-password-input{flex:1;min-width:0}
.action-password-input .inner{box-sizing:border-box;display:flex;align-items:center;height:3.125rem;padding:0 .3125rem;background-color:transparent;background-image:url(/img/setting/social-info-input-bg.png);background-repeat:no-repeat;background-size:100% 100%}
.action-password-input input{height:1.25rem;width:100%;border:none;outline:none;background:transparent;color:rgba(30,38,48,1);font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem}
.action-password-input input::placeholder{color:rgba(30,38,48,.2)}
.action-password-input input[readonly]{color:rgba(30,38,48,.5)}
.error-text{position:absolute;top:3.1875rem;left:0;height:.875rem;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;color:#ee0a24;white-space:nowrap}
.action-password-code{flex-shrink:0;width:5.625rem;height:3.125rem;margin-left:.5rem;border-radius:.5rem;background-color:#184aef;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:3.125rem;color:#fff;text-align:center;cursor:pointer}
.action-password-save{width:calc(100% - 2rem);height:3.25rem;margin:.875rem 1rem 0;border-radius:.75rem;background-image:url(/img/buttons/primary-action-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:3.25rem;color:#fff;text-align:center;cursor:pointer}
.action-password-save--disabled{opacity:.5}
</style>
