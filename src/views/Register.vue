<script setup>
import { API_BASE } from '../config'
/**
 * 注册页
 * 源码 pages/auth/register/index（组件 ln，scope data-v-812bcdb5）
 * 真实接口（POST）：
 *   /sms/send {event:'register',mobile}（滑块未接）
 *   /user/register {mobile,password,code,re_password,inviter_code}
 * 成功：data.userinfo.token → 写 localStorage → 跳首页
 * 邀请码：源码从上一页 query.code 带入（inviter_code）。
 */
import { reactive, ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { setUser } from '../utils/auth'

const router = useRouter()
const route = useRoute()
const API = API_BASE

const state = reactive({
  form: { mobile: '', password: '', code: '', inviter_code: '' },
  agree: false
})
const errs = reactive({ mobile: '', password: '', code: '' })
const showPwd = ref(false)
const smsTips = ref('获取验证码')
const smsSending = ref(false)
const isMobile = (v) => /^1[3-9]\d{9}$/.test(String(v || ''))
const pwdType = computed(() => showPwd.value ? 'text' : 'password')

const agreement = [
  { value: '我已阅读并同意', color: '#5F6B7A' },
  { value: '《用户协议》', color: '#1F50F1', key: 'usageterms' },
  { value: '和', color: '#5F6B7A' },
  { value: '《隐私政策》', color: '#1F50F1', key: 'privacy_agreement' }
]
const disabled = computed(() => !(state.form.mobile && state.form.password && state.form.code && state.agree))

onMounted(() => {
  if (route.query.code) state.form.inviter_code = String(route.query.code)
})

const checkMobile = () => {
  if (!state.form.mobile) errs.mobile = '请输入您的手机号'
  else if (!isMobile(state.form.mobile)) errs.mobile = '请输入正确的手机号'
  else errs.mobile = ''
}
const checkCode = () => { errs.code = state.form.code ? '' : '请输入验证码' }
const checkPwd = () => {
  if (!state.form.password) errs.password = '请输入密码'
  else if (state.form.password.length < 6 || state.form.password.length > 20) errs.password = '密码长度6-20'
  else errs.password = ''
}

const sendSms = async () => {
  if (smsSending.value) return
  checkMobile()
  if (errs.mobile) return showToast({ message: errs.mobile, icon: 'none' })
  smsSending.value = true
  try {
    const r = await fetch(`${API}/sms/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'register', mobile: state.form.mobile }) }).then((x) => x.json())
    if (Number(r.code) === 1) {
      showToast({ message: '发送成功', icon: 'none' })
      let n = 120
      smsTips.value = `${n}秒后重试`
      const timer = setInterval(() => {
        n--
        if (n <= 0) { clearInterval(timer); smsTips.value = '重新获取'; smsSending.value = false }
        else smsTips.value = `${n}秒后重试`
      }, 1000)
    } else {
      showToast({ message: r.msg || '短信发送失败，请重试', icon: 'none' })
      smsSending.value = false
    }
  } catch (e) {
    showToast({ message: '网络异常，请重试', icon: 'none' })
    smsSending.value = false
  }
}

const submit = async () => {
  checkMobile(); checkCode(); checkPwd()
  if (errs.mobile || errs.code || errs.password) return
  if (!state.agree) return showToast({ message: '请先阅读并同意协议', icon: 'none' })
  if (disabled.value) return
  showLoadingToast({ message: '注册中', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/user/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...state.form, re_password: state.form.password }) }).then((x) => x.json())
    closeToast()
    if (Number(r.code) === 1) {
      setUser(r.data?.userinfo || null)
      showToast({ message: '注册成功', icon: 'success' })
      setTimeout(() => router.replace('/'), 600)
    } else {
      showToast({ message: r.msg || '注册失败，请重试', icon: 'none' })
    }
  } catch (e) {
    closeToast()
    showToast({ message: '网络异常，请重试', icon: 'none' })
  }
}

const goLogin = () => {
  const pages = 1 // 简化：直接回登录页
  router.replace({ path: '/pages/auth/login/index', query: route.query })
}
</script>

<template>
  <div class="register-page">
    <img class="register-mascot" src="/img/auth/register-mascot.png" alt="">
    <div class="register-content">
      <img class="register-heading" src="/img/auth/register-heading.png" alt="">
      <div class="register-form">
        <div class="form-field">
          <div class="form-label">手机号码</div>
          <div class="register-input">
            <input v-model="state.form.mobile" type="tel" maxlength="11" placeholder="输入手机号" @blur="checkMobile">
            <div v-if="errs.mobile" class="error-text">{{ errs.mobile }}</div>
          </div>
        </div>
        <div class="form-field">
          <div class="form-label">验证码</div>
          <div class="register-input code-input">
            <input v-model="state.form.code" type="text" maxlength="6" placeholder="输入4-6位验证码" @blur="checkCode">
            <span class="send-code-button" @click="sendSms">{{ smsTips }}</span>
            <div v-if="errs.code" class="error-text">{{ errs.code }}</div>
          </div>
        </div>
        <div class="form-field">
          <div class="form-label">设置登录密码</div>
          <div class="register-input">
            <input v-model="state.form.password" :type="pwdType" maxlength="20" placeholder="输入至少6位密码" @blur="checkPwd">
            <span v-if="state.form.password" class="password-toggle" @click="showPwd = !showPwd">{{ showPwd ? '隐藏' : '显示' }}</span>
            <div v-if="errs.password" class="error-text">{{ errs.password }}</div>
          </div>
        </div>
        <div class="form-field">
          <div class="form-label">邀请码（选填）</div>
          <div class="register-input">
            <input v-model="state.form.inviter_code" type="text" maxlength="20" placeholder="请输入">
          </div>
        </div>
      </div>
      <button class="register-submit" :disabled="disabled" @click="submit">立即注册</button>
      <div class="register-agreement">
        <img class="agreement-icon" :src="state.agree ? '/img/auth/register-agreement-checked.png' : '/img/common/checkbox-unchecked.png'" alt="" @click="state.agree = !state.agree">
        <span class="agreement-text">
          <span v-for="(seg, i) in agreement" :key="i" :class="{ link: seg.key }" @click="seg.key && showToast({ message: '协议内容页暂未接入', icon: 'none' })">{{ seg.value }}</span>
        </span>
      </div>
      <div class="auth-account-entry">
        <span>已有账号？</span>
        <span class="auth-account-link" @click="goLogin">立即登录</span>
      </div>
    </div>
    <div class="register-record">
      <span class="register-record-link">备案号</span>
    </div>
  </div>
</template>

<style scoped>
.register-page { position: relative; min-height: 100vh; overflow: hidden; background: #fff; font-family: regular, sans-serif; }
.register-mascot { position: absolute; z-index: 2; top: 2.0625rem; right: 1.75rem; width: 4.875rem; height: 7.0625rem; object-fit: contain; }
.register-content { box-sizing: border-box; width: 100%; padding: 1.75rem 2.25rem 1rem; }
.register-heading { display: block; width: 6.25rem; height: 4.1875rem; object-fit: contain; }
.register-form { margin-top: 1.9375rem; }
.form-field { margin-top: 1.125rem; }
.form-field:first-child { margin-top: 0; }
.form-label { height: 1.25rem; margin-bottom: .375rem; font-size: .875rem; line-height: 1.25rem; color: #1e2630; }
.register-input { position: relative; display: flex; align-items: center; box-sizing: border-box; height: 3.125rem; padding: 0 .5625rem; border: .03125rem solid #e4ebf3; border-radius: .5rem; background: #fff; }
.register-input input { flex: 1; min-width: 0; border: 0; outline: none; font-size: .875rem; color: #202936; background: transparent; }
.register-input input::placeholder { color: #c8cbd0; font-size: .875rem; }
.register-input .error-text { position: absolute; left: 0; bottom: -1.0625rem; font-size: .75rem; line-height: .875rem; color: #f56c6c; }
.code-input .send-code-button { position: relative; z-index: 1; width: 6.8125rem; height: 3.125rem; margin-left: -.5rem; border: 0; border-radius: .5rem; background: #184aef; font-family: semibold, sans-serif; font-size: .875rem; line-height: 3.125rem; color: #fff; text-align: center; flex-shrink: 0; }
.password-toggle { flex-shrink: 0; font-size: .75rem; color: #1f50f1; }
.register-submit { width: 100%; height: 3.375rem; margin-top: 2rem; padding: 0; border: 0; border-radius: .5rem; font-family: semibold, sans-serif; font-size: 1.0625rem; color: #fff; background: url(/img/auth/carrier-login-button.png) no-repeat center/100% 100%; }
.register-submit:disabled { opacity: .5; }
.register-agreement { display: flex; align-items: flex-start; gap: .375rem; margin: 1.5625rem auto 0; max-width: 100%; }
.agreement-icon { width: .6875rem; height: .6875rem; margin-top: .1875rem; flex-shrink: 0; }
.agreement-text { font-size: .75rem; line-height: 1.0625rem; color: #5f6b7a; }
.agreement-text .link { color: #1f50f1; }
.auth-account-entry { display: flex; align-items: center; justify-content: center; gap: .5625rem; margin-top: 4rem; font-size: .875rem; line-height: 1.25rem; color: #5f6b7a; }
.auth-account-link { font-family: semibold, sans-serif; color: #1f50f1; }
.register-record { display: flex; justify-content: center; padding: .375rem 1.5rem max(.75rem, env(safe-area-inset-bottom)); background: #fff; }
.register-record-link { padding: .25rem .5rem; border-radius: .25rem; font-size: .75rem; line-height: 1.0625rem; color: rgba(0,0,0,.4); }
</style>
