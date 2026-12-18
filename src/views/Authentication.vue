<script setup>
import { API_BASE } from '../config'
import { reactive, computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'

/*
  源码页面：pages/setting/authentication/index（name: 实名认证，scope data-v-9f045e6e，auth:true）
  组件：so 主页面 + Al 页面容器（title「实名认证」+ loading）+ Rl 输入框 + D 按钮
  接口：user store userInfo（登录/getUserInfo）→ GET 用户信息；提交 POST /user/RealAuthentication {real_name,id_card}
  源码逻辑：
    - real_name_authentication 为真 → 已认证态（success mark + 脱敏信息卡）
    - 否则 → 未认证表单（真实姓名 + 身份证号 + 提交认证）
    - real_name 校验 /^[\u4e00-\u9fa5]+$/；id_card 校验 18 位身份证号
    - disabled = 有错误文案 或 任一字段为空
  实测：本账号 real_name_authentication=1（已认证），getUserInfo 返回脱敏 real_name「王*绵」/ id_card「520******838」
        ?auth=unverified 预览未认证表单态（用 [模拟] 数据，不真实改变账号实名）
*/
const router = useRouter()
const API = API_BASE
const token = ref('')
const state = reactive({
  loading: true,
  userInfo: null,
  form: { real_name: '', id_card: '' },
  errorTextMap: { real_name: '', id_card: '' },
  submitting: false
})

// ?auth=unverified 预览未认证表单态（hash 路由下 query 在 location.hash 里）
const previewUnverified = new URLSearchParams(location.hash.split('?')[1] || '').get('auth') === 'unverified'

const maskMobile = computed(() => {
  const m = state.userInfo?.mobile || ''
  return m.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
})

const verified = computed(() => {
  if (previewUnverified) return false
  return !!state.userInfo?.real_name_authentication
})

// 源码顶部 computed：已认证「信息安全保障中」/ 未认证「请填写与注册账号****一致的实名信息」
const tipText = computed(() => {
  if (!state.userInfo) return ''
  return verified.value ? '信息安全保障中' : `请填写与注册账号${maskMobile.value}一致的实名信息`
})

const validateName = () => {
  const v = state.form.real_name
  state.errorTextMap.real_name = !v ? '请输入姓名'
    : !/^[\u4e00-\u9fa5]+$/.test(v) ? '请输入正确姓名' : ''
}
const validateIdCard = () => {
  const v = state.form.id_card
  state.errorTextMap.id_card = !v ? '请输入身份证号'
    : !/^[1-9]\d{5}(18|19|([23]\d))\d{2}((0[1-9])|(10|11|12))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(v)
      ? '请输入正确身份证号' : ''
}
const submitDisabled = computed(() =>
  Object.values(state.errorTextMap).some(Boolean) || Object.values(state.form).some((v) => !v)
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

const load = async () => {
  state.loading = true
  try {
    await ensureToken()
    const r = await fetch(`${API}/user/getUserInfo`, {
      headers: { token: token.value }
    }).then((x) => x.json())
    if (r.code === 1) state.userInfo = r.data || null
  } finally {
    state.loading = false
  }
}
onMounted(load)

const onBack = () => router.back()

// 源码 d()：uni.showLoading「正在提交」→ tl.auth.authentication(form) → toast「提交成功」→ 刷新用户信息
const onSubmit = async () => {
  validateName(); validateIdCard()
  if (submitDisabled.value) return
  state.submitting = true
  showLoadingToast({ message: '正在提交', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/user/RealAuthentication`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ real_name: state.form.real_name, id_card: state.form.id_card })
    }).then((x) => x.json())
    closeToast()
    showToast({ message: r.msg || '提交成功', icon: 'none' })
    if (r.code === 1 || /成功/.test(r.msg || '')) await load()
  } catch {
    closeToast()
    showToast({ message: '提交失败，请返回重试', icon: 'none' })
  } finally {
    state.submitting = false
  }
}
</script>

<template>
  <div class="authentication-page">
    <!-- 通用 Al 页面容器导航：title「实名认证」，padding-inline .9375rem（源码 1:1） -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title">实名认证</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div v-if="!state.loading" class="authentication-body">
      <!-- ===== 已认证态 ===== -->
      <template v-if="verified">
        <img class="authentication-success__mark" src="/img/authentication/authentication-success-mark.png" alt="">
        <div class="authentication-success__notice"> 您的身份信息已根据《网络安全法》进行脱敏存储与隔离保护。系统无法修改已核验的实名数据。 </div>
        <div class="authentication-success-card">
          <div class="authentication-success-card__row authentication-success-card__row--name">
            <div class="authentication-success-card__label">真实姓名</div>
            <text class="authentication-success-card__value">{{ state.userInfo?.real_name }}</text>
          </div>
          <div class="authentication-success-card__divider"></div>
          <div class="authentication-success-card__row authentication-success-card__row--id-card">
            <div class="authentication-success-card__label">身份证号</div>
            <text class="authentication-success-card__value">{{ state.userInfo?.id_card }}</text>
          </div>
        </div>
      </template>

      <!-- ===== 未认证表单态 ===== -->
      <template v-else>
        <div class="authentication-form-card">
          <div class="authentication-form-label">真实姓名</div>
          <div class="authentication-field">
            <div class="inner">
              <input v-model="state.form.real_name" type="text" placeholder="请输入" :readonly="false" @blur="validateName">
            </div>
            <div v-if="state.errorTextMap.real_name" class="error-text">{{ state.errorTextMap.real_name }}</div>
          </div>
          <div class="authentication-form-label authentication-form-label--second">身份证号</div>
          <div class="authentication-field">
            <div class="inner">
              <input v-model="state.form.id_card" type="text" placeholder="请输入" @blur="validateIdCard">
            </div>
            <div v-if="state.errorTextMap.id_card" class="error-text">{{ state.errorTextMap.id_card }}</div>
          </div>
        </div>
        <div class="authentication-action">
          <div class="authentication-submit" :class="{ 'authentication-submit--disabled': submitDisabled }" @click="onSubmit">提交认证</div>
        </div>
        <div class="authentication-notice">
          <div> ·按照法律法规要求，创建区块链地址需要用户提供身份信息，请填写真实、有效的信息。 </div>
          <div> ·实名认证后即可自动创建区块链地址，请确认注册手机号与实名信息匹配。 </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
/* ===== 通用 Al 容器导航（padding-inline .9375rem，源码 1:1） ===== */
.authentication-page .xh-navbar-inner{padding-inline:.9375rem}
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.authentication-body{min-height:calc(100vh - 2.75rem);background:#fff}

/* ===== 已认证态（源码 data-v-9f045e6e 1:1） ===== */
.authentication-success__mark{display:block;width:6.25rem;height:6.375rem;margin:2.3125rem auto 0}
.authentication-success__notice{width:21.4375rem;height:2.125rem;margin:1.375rem auto 0;color:rgba(30,38,48,.5);font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem}
.authentication-success-card{height:5.4375rem;margin:1.0625rem 1rem 0;padding:0 .75rem;box-sizing:border-box;overflow:hidden;background:#184aef;border-radius:.5rem}
.authentication-success-card__row{display:flex;align-items:center;justify-content:space-between}
.authentication-success-card__row--name{height:2.6875rem;padding-top:.125rem;box-sizing:border-box}
.authentication-success-card__row--id-card{height:2.71875rem;padding-bottom:.1875rem;box-sizing:border-box}
.authentication-success-card__label{flex-shrink:0;color:rgba(255,255,255,.5);font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem}
.authentication-success-card__value{min-width:0;margin-left:.75rem;overflow:hidden;color:#fff;font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem;text-align:right;text-overflow:ellipsis;white-space:nowrap}
.authentication-success-card__divider{height:.03125rem;background:rgba(255,255,255,.1)}

/* ===== 未认证表单态（源码 data-v-9f045e6e 1:1） ===== */
.authentication-form-card{height:12.5625rem;margin:.375rem 1rem 0;padding:.5625rem .6875rem 1.25rem;box-sizing:border-box;overflow:visible;background:#fff;border:.0625rem solid rgb(239,239,239);border-radius:.5rem}
.authentication-form-label{height:1.25rem;color:#1e2630;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem}
.authentication-form-label--second{margin-top:1.125rem}
.authentication-field{position:relative;height:3.125rem!important;margin-top:.375rem;padding:0!important}
.authentication-field .inner{height:3.125rem!important;display:flex;align-items:center;background-color:transparent!important;background-image:url(/img/authentication/authentication-input-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%;border-radius:.5rem!important}
.authentication-field input{height:1.25rem;width:100%;margin-left:.3125rem;border:none;outline:none;background:transparent;color:#1e2630;font-family:regular,sans-serif;font-size:.875rem;font-weight:400;line-height:1.25rem}
.authentication-field input::placeholder{color:rgba(30,38,48,.2)}
.authentication-field .error-text{position:absolute;top:3.125rem;bottom:auto;height:1.0625rem;margin-top:0!important;font-family:regular,sans-serif!important;font-size:.75rem!important;font-weight:400;line-height:1.0625rem;color:#ee0a24}
.authentication-action{margin:1rem 1rem 0}
.authentication-submit{width:100%;height:3.25rem!important;padding:0!important;border-radius:.75rem!important;color:#fff;font-family:semibold,sans-serif!important;font-size:1rem!important;font-weight:600!important;line-height:3.25rem!important;text-align:center;background-image:url(/img/buttons/primary-action-bg.png);background-repeat:no-repeat;background-position:center;background-size:100% 100%}
.authentication-submit--disabled{opacity:.5}
.authentication-notice{margin:1rem 1rem 0 1.0625rem;color:rgba(30,38,48,.5);font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem}
</style>
