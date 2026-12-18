<script setup>
import { API_BASE } from '../config'
/**
 * 登录页
 * 源码 pages/auth/login/index（组件 et，scope data-v-94afc87c）
 * 真实接口（POST）：
 *   密码登录 /user/login {account,password}
 *   短信登录 /user/LoginForMobile {mobile,captcha}
 *   发验证码 /sms/send {event:'login',mobile}（滑块未接，直接请求可能返回校验提示）
 * 成功：data.userinfo.token → 写 localStorage token → 跳首页
 * 一键登录（运营商 SDK）H5 无能力，按项目惯例不接，保留入口 toast 降级。
 * 表单子组件：Ul 密码表单、Yl 短信表单；协议组件 Ml。
 */
import { reactive, ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { setUser } from '../utils/auth'

const router = useRouter()
const route = useRoute()
const API = API_BASE

const state = reactive({
  currentType: 'pwd', // pwd | sms
  pwdForm: { account: '', password: '' },
  smsForm: { mobile: '', captcha: '' },
  pwdAble: false,
  smsAble: false,
  agree: false
})
const showPwd = ref(false)
const smsTips = ref('发送验证码')
const smsSending = ref(false)

const disabled = computed(() => state.currentType === 'pwd' ? !state.pwdAble : !state.smsAble)
const isMobile = (v) => /^1[3-9]\d{9}$/.test(String(v || ''))

const agreement = [
  { value: '已阅读并同意', color: '#5F6B7A' },
  { value: '《用户协议》', color: '#1F50F1', key: 'usageterms' },
  { value: '和', color: '#5F6B7A' },
  { value: '《隐私政策》', color: '#1F50F1', key: 'privacy_agreement' }
]
const onAgreement = (item) => {
  if (item.key) showToast({ message: '协议内容页暂未接入', icon: 'none' })
}

// 表单可用性（源码 Ul/Yl 的 able 逻辑：两字段都填且无错误）
const checkPwd = () => {
  const ok = isMobile(state.pwdForm.account) && state.pwdForm.password.length >= 1
  state.pwdAble = ok
}
const checkSms = () => {
  const ok = isMobile(state.smsForm.mobile) && state.smsForm.captcha.length > 0
  state.smsAble = ok
}

const afterLogin = (r) => {
  if (Number(r.code) === 1) {
    const userinfo = r.data?.userinfo || null
    setUser(userinfo) // 存 token + 用户信息，供"我的"页显示昵称/手机号
    showToast({ message: '登录成功', icon: 'success' })
    setTimeout(() => router.replace('/'), 600)
  } else {
    showToast({ message: r.msg || '登录失败', icon: 'none' })
  }
}

const submit = async () => {
  if (!state.agree) return showToast({ message: '请先阅读并同意协议', icon: 'none' })
  if (disabled.value) return
  showLoadingToast({ message: '登录中', forbidClick: true, duration: 0 })
  try {
    let r
    if (state.currentType === 'pwd') {
      r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account: state.pwdForm.account, password: state.pwdForm.password }) }).then((x) => x.json())
    } else {
      r = await fetch(`${API}/user/LoginForMobile`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: state.smsForm.mobile, captcha: state.smsForm.captcha }) }).then((x) => x.json())
    }
    closeToast()
    afterLogin(r)
  } catch (e) {
    closeToast()
    showToast({ message: '网络异常，请重试', icon: 'none' })
  }
}

const sendSms = async () => {
  if (smsSending.value) return
  if (!isMobile(state.smsForm.mobile)) return showToast({ message: '请输入正确的手机号', icon: 'none' })
  smsSending.value = true
  try {
    const r = await fetch(`${API}/sms/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'login', mobile: state.smsForm.mobile }) }).then((x) => x.json())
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
      showToast({ message: r.msg || '发送失败，请重试', icon: 'none' })
      smsSending.value = false
    }
  } catch (e) {
    showToast({ message: '网络异常，请重试', icon: 'none' })
    smsSending.value = false
  }
}

const oneKeyLogin = () => showToast({ message: '一键登录需运营商本机号码能力，H5 暂未接入', icon: 'none' })
const goRegister = () => router.push({ path: '/pages/auth/register/index', query: route.query })
const goForget = () => router.push('/pages/auth/forget/index')
</script>

<template>
  <div class="login-page">
    <div class="login-content">
      <div class="login-panel">
        <!-- 登录方式切换 -->
        <div class="login-type">
          <span :class="{ active: state.currentType === 'pwd' }" @click="state.currentType = 'pwd'">密码登录</span>
          <span :class="{ active: state.currentType === 'sms' }" @click="state.currentType = 'sms'">短信登录</span>
        </div>

        <!-- 密码登录表单 -->
        <div v-if="state.currentType === 'pwd'" class="form">
          <div class="field-label">手机号</div>
          <div class="field-input">
            <input v-model="state.pwdForm.account" type="tel" maxlength="11" placeholder="请输入手机号" @input="checkPwd">
          </div>
          <div class="field-label password-label">登录密码</div>
          <div class="field-input">
            <input v-model="state.pwdForm.password" :type="showPwd ? 'text' : 'password'" placeholder="请输入密码" @input="checkPwd">
            <span class="password-toggle" @click="showPwd = !showPwd">{{ showPwd ? '隐藏' : '显示' }}</span>
          </div>
        </div>

        <!-- 短信登录表单 -->
        <div v-else class="form">
          <div class="field-input">
            <input v-model="state.smsForm.mobile" type="tel" maxlength="11" placeholder="请输入手机号" @input="checkSms">
          </div>
          <div class="field-input code-input">
            <input v-model="state.smsForm.captcha" type="text" maxlength="6" placeholder="请输入验证码" @input="checkSms">
            <span class="send-text" @click="sendSms">{{ smsTips }}</span>
          </div>
        </div>

        <div class="forgot-password" @click="goForget">忘记登录密码？</div>

        <button class="login-submit" :disabled="disabled" @click="submit">立即登录</button>
        <div class="login-switch" @click="oneKeyLogin">切换为一键登录</div>

        <!-- 协议 -->
        <div class="login-agreement">
          <img class="agreement-icon" :src="state.agree ? '/img/auth/login-agreement-checked.png' : '/img/common/checkbox-unchecked.png'" alt="" @click="state.agree = !state.agree">
          <span class="agreement-text">
            <span v-for="(seg, i) in agreement" :key="i" :class="{ link: seg.key }" @click="onAgreement(seg)">{{ seg.value }}</span>
          </span>
        </div>

        <div class="auth-account-entry">
          <span>暂无账号？</span>
          <span class="auth-account-link" @click="goRegister">立即注册</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page { position: relative; min-height: 100vh; background: #fff; font-family: regular, sans-serif; }
.login-content { box-sizing: border-box; min-height: 100vh; padding: 16.875rem 0 1rem; background-image: url(/img/auth/login-page-bg.png); background-size: 23.4375rem auto; background-repeat: no-repeat; background-position: top center; }
.login-panel { position: relative; z-index: 1; box-sizing: border-box; width: 21.1875rem; max-width: calc(100vw - 2rem); min-height: 27.375rem; margin: 0 auto; padding: .875rem 1.125rem .75rem; border: .0625rem solid #fff; border-radius: .625rem; background-image: url(/img/auth/login-panel-bg.png); background-repeat: no-repeat; background-position: center; background-size: 100% 100%; }
.login-type { display: flex; gap: 1.5rem; align-items: center; margin: .5rem 0 1.25rem; }
.login-type span { font-size: .9375rem; color: #8f8f8f; position: relative; padding-bottom: .25rem; }
.login-type span.active { color: #0e0e0f; font-weight: 600; font-family: semibold, sans-serif; }
.login-type span.active::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: .125rem; border-radius: .125rem; background: #184aef; }
.field-label { height: 1.25rem; margin-bottom: .375rem; font-size: .875rem; line-height: 1.25rem; color: #1e2630; }
.password-label { margin-top: 1rem; }
.field-input { display: flex; align-items: center; box-sizing: border-box; height: 3.125rem; padding: 0 .875rem; border: .03125rem solid #dce4ef; border-radius: .5rem; background: #fff; }
.field-input.code-input { margin-top: 1rem; }
.field-input input { flex: 1; min-width: 0; border: 0; outline: none; font-size: .875rem; color: #202936; background: transparent; }
.field-input input::placeholder { color: #c8cbd0; }
.password-toggle, .send-text { flex-shrink: 0; font-size: .75rem; color: #1f50f1; white-space: nowrap; }
.forgot-password { height: 1.25rem; margin-top: 1rem; font-size: .875rem; line-height: 1.25rem; text-align: right; text-decoration: underline; color: #202936; }
.login-submit { width: 100%; height: 3.375rem; margin-top: 1.5rem; border: 0; border-radius: .5rem; font-family: semibold, sans-serif; font-size: 1rem; color: #fff; background: url(/img/auth/carrier-login-button.png) no-repeat center/100% 100%; }
.login-submit:disabled { opacity: .5; }
.login-switch { margin-top: .375rem; height: 2.75rem; line-height: 2.75rem; text-align: center; font-size: .875rem; color: #1f50f1; }
.login-agreement { display: flex; align-items: flex-start; gap: .375rem; margin: 1.5625rem auto 0; max-width: 100%; }
.agreement-icon { width: .6875rem; height: .6875rem; margin-top: .1875rem; flex-shrink: 0; }
.agreement-text { font-size: .75rem; line-height: 1.0625rem; color: #5f6b7a; }
.agreement-text .link { color: #1f50f1; }
.auth-account-entry { display: flex; align-items: center; justify-content: center; gap: .5625rem; margin-top: 4rem; font-size: .875rem; line-height: 1.25rem; color: #5f6b7a; }
.auth-account-link { font-family: semibold, sans-serif; color: #1f50f1; }
</style>
