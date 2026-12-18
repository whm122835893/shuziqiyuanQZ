<script setup>
import { API_BASE } from '../config'
import { reactive, computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

/*
  源码页面：pages/auth/deleteAccount/index（__name index，scope data-v-c986c9db）
  入口：账户安全 > 注销账号
  组件：Al 页面容器（title「注销账号」back-btn-icon number-safe-back）+ Rl 输入框 + D 按钮
  接口：
    - 发送验证码 POST /sms/send {event:'deleteaccount', mobile}
    - 提交注销 POST /user/delAccount {code, real_name, id_card}（源码 tl.auth.deleteAccount）
  源码逻辑：
    - 顶部「 您正在注销您的账号: + mobile」（userInfo）
    - 三个字段：验证码（带发送按钮）、真实姓名、身份证号
    - 校验：依次 code → real_name → id_card，缺失 toast「请输入验证码/真实姓名/身份证号」
    - disabled = 三字段有空
    - 提交 toast「注销中」→ 成功 toast「注销成功,等待审核」→ 5s 后 back
*/
const router = useRouter()
const API = API_BASE
const token = ref('')
const state = reactive({
  form: { code: '', real_name: '', id_card: '' },
  mobile: '',
  sendMobile: '',
  smsSeconds: 0,
  sending: false,
  submitting: false
})

const sendText = computed(() => {
  if (state.smsSeconds > 0) return `${state.smsSeconds}秒后重试`
  return state.sending ? '发送中' : '发送验证码'
})
const submitDisabled = computed(() =>
  !state.form.code || !state.form.real_name || !state.form.id_card
)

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
    if (r.code === 1 && r.data?.mobile) {
      state.sendMobile = r.data.mobile
      state.mobile = r.data.mobile.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
    }
  } catch { /* 带出失败不影响手填 */ }
})

const onSend = async () => {
  if (state.smsSeconds > 0 || state.sending) return
  if (!state.sendMobile) { showToast({ message: '未获取到手机号', icon: 'none' }); return }
  state.sending = true
  try {
    const r = await fetch(`${API}/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ event: 'deleteaccount', mobile: state.sendMobile })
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
  if (!state.form.code) { showToast({ message: '请输入验证码', icon: 'none' }); return }
  if (!state.form.real_name) { showToast({ message: '请输入真实姓名', icon: 'none' }); return }
  if (!state.form.id_card) { showToast({ message: '请输入身份证号', icon: 'none' }); return }
  state.submitting = true
  showLoadingToast({ message: '注销中', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/user/delAccount`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({
        code: state.form.code,
        real_name: state.form.real_name,
        id_card: state.form.id_card
      })
    }).then((x) => x.json())
    closeToast()
    showToast({ message: r.msg || '注销成功,等待审核', icon: 'success', duration: 5000 })
    setTimeout(() => router.back(), 5000)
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
  <div class="delete-account">
    <!-- 通用 Al 导航容器：title「注销账号」back-btn-icon number-safe-back -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title">注销账号</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="delete-account__content">
      <div class="delete-account__mobile"> 您正在注销您的账号: {{ state.mobile }}</div>
      <div class="delete-account__form-card">
        <div class="delete-account__field">
          <div class="delete-account__label">验证码</div>
          <div class="code-row">
            <div class="delete-account__input delete-account__input--code">
              <div class="inner">
                <input v-model="state.form.code" type="text" placeholder="请输入">
              </div>
            </div>
            <div class="delete-account__sms-button" @click="onSend">{{ sendText }}</div>
          </div>
        </div>
        <div class="delete-account__field">
          <div class="delete-account__label">真实姓名</div>
          <div class="delete-account__input">
            <div class="inner">
              <input v-model="state.form.real_name" type="text" placeholder="请输入">
            </div>
          </div>
        </div>
        <div class="delete-account__field">
          <div class="delete-account__label">身份证号</div>
          <div class="delete-account__input">
            <div class="inner">
              <input v-model="state.form.id_card" type="text" placeholder="输入身份证号">
            </div>
          </div>
        </div>
      </div>
      <div class="delete-account__notice">
        <div class="delete-account__notice-title">注销须知:</div>
        <div class="delete-account__notice-content">
          <div>1、您可以注销您的账号。在注销账号之前，您需要对账号内的数字藏品进行处置。</div>
          <div>2、您的身份信息、账号信息和藏品信息将会被清空且无法恢复。</div>
          <div>3、您在本平台合作的非银行第三方支付机构/银行/数字人民币钱包(如有)不存在未提现的余额，且您在前述机构开设的钱包均已于本平台解绑或处于关闭状态。</div>
        </div>
      </div>
      <div class="delete-account__submit" :class="{ 'delete-account__submit--disabled': submitDisabled }" @click="onSubmit"> 确定 </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== 通用 Al 容器导航（padding-inline .9375rem） ===== */
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.delete-account{min-height:100vh;background:#fff;padding-top:2.75rem}

/* ===== delete-account（源码 scope data-v-c986c9db，1:1） ===== */
.delete-account .xh-navbar-inner{padding-inline:.9375rem}
.delete-account__content{padding:.8125rem 1rem 2rem}
.delete-account__mobile{height:1.125rem;color:#1e2630;font-family:regular,sans-serif;font-size:.8125rem;font-weight:400;line-height:1.125rem}
.delete-account__form-card{height:17.875rem;margin-top:.8125rem;padding:.5625rem .6875rem .6875rem;box-sizing:border-box;background:#fff;border:.0625rem solid rgb(241,241,241);border-radius:.5rem}
.delete-account__field+.delete-account__field{margin-top:1.125rem}
.delete-account__label{height:1.25rem;color:#1e2630;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem}
.code-row{display:flex;align-items:flex-end}
.delete-account__input{height:3.125rem;margin-top:.375rem;padding:0;flex:1;min-width:0}
.delete-account__input .inner{box-sizing:border-box;display:flex;align-items:center;height:3.125rem;padding:0 .3125rem;background-color:transparent;background-image:url(/img/authentication/authentication-input-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;border-radius:.5rem}
.delete-account__input--code .inner{background-image:url(/img/auth/delete-account-code-input-bg.png)}
.delete-account__input input{height:1.25rem;width:100%;border:none;outline:none;background:transparent;color:#1e2630;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem}
.delete-account__input input::placeholder{color:rgba(30,38,48,.2)}
.delete-account__sms-button{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:6.8125rem;height:3.125rem;margin:0 0 0 .5rem;border-radius:.5rem;background:#184aef;color:#fff;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1rem;cursor:pointer}
.delete-account__notice{margin-top:.75rem}
.delete-account__notice-title{height:1.25rem;color:#1e2630;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem}
.delete-account__notice-content{margin-top:.25rem;color:#1e2630;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;opacity:.5}
.delete-account__notice-content div+div{margin-top:.25rem}
.delete-account__submit{display:flex;align-items:center;justify-content:center;width:100%;height:3.25rem;margin-top:1.625rem;border-radius:.75rem;background-image:url(/img/buttons/primary-action-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;color:#fff;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1rem;cursor:pointer}
.delete-account__submit--disabled{opacity:.5}
</style>
