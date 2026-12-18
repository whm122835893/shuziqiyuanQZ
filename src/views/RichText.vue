<template>
  <div class="rich-page">
    <!-- 顶部导航 -->
    <div class="navbar">
      <img class="navbar__back" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      <span class="navbar__title">{{ title }}</span>
    </div>
    <!-- 富文本内容 -->
    <div class="rich-content" v-html="content"></div>
  </div>
</template>

<script setup>
import { API_BASE } from '../config'
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/home/index')
}

const API = API_BASE
const token = ref('')
const title = ref('')
const content = ref('')

const isPreview = () => (route.query.preview === '1')

const previewHtml = `
  <div style="color:#c8c9cc;font-size:14px;line-height:1.8;padding:4px 0;">
    <h3 style="color:#fff;font-size:17px;margin:8px 0 12px;">数字起源用户服务协议</h3>
    <p style="margin:8px 0;">欢迎使用数字起源（以下简称"本平台"）。本协议由您与本平台就使用本平台服务所订立，具有法律效力。请您在注册或使用本平台服务前仔细阅读并充分理解本协议的全部内容。</p>
    <p style="margin:8px 0;">一、服务说明：本平台为用户提供数字藏品的浏览、购买、兑换、寄存及相关社区服务。您在使用本平台服务时，应当遵守中华人民共和国相关法律法规及本协议约定。</p>
    <p style="margin:8px 0;">二、用户账号：您需使用本人真实有效的手机号码完成注册与实名认证。账号仅限本人使用，不得转让、出租或出借。因账号保管不善造成的损失由您自行承担。</p>
    <p style="margin:8px 0;">三、注意事项：数字藏品为虚拟商品，购买后不支持无理由退换。请您在购买前充分了解商品信息与相关规则，理性消费。</p>
    <p style="margin:8px 0;">四、免责声明：因不可抗力、网络故障、系统维护等原因导致服务中断的，本平台将在合理范围内承担责任，但不承担间接损失。</p>
    <p style="margin:12px 0;color:#7a7d85;">如您对本协议有任何疑问，请联系平台客服。本协议自您确认之日起生效。</p>
  </div>
`

const load = async () => {
  const key = route.query.key || ''
  if (isPreview()) {
    title.value = route.query.title || '用户服务协议'
    content.value = previewHtml
    document.title = title.value
    return
  }
  if (!key) { onBack(); return }
  try {
    const r = await fetch(`${API}/index/getConfigV2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ key })
    }).then((x) => x.json())
    const cfg = r.data?.[key]
    if (cfg) {
      content.value = cfg.value || ''
      title.value = cfg.title || ''
      document.title = title.value
    }
  } catch (e) { /* 配置为空则显示空白 */ }
}

onMounted(async () => {
  if (isPreview()) { load(); return }
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* ignore */ }
  load()
})
</script>

<style scoped>
.rich-page{min-height:100vh;background-color:#0c0d0d;color:#c8c9cc}
.navbar{position:relative;display:flex;align-items:center;justify-content:center;height:2.75rem;background:#141515;border-bottom:.03125rem solid #262728}
.navbar__back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem;cursor:pointer;filter:invert(1)}
.navbar__title{font-size:.9375rem;font-weight:600;color:#fff;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rich-content{padding:.75rem;max-width:23.4375rem;box-sizing:border-box;font-size:.875rem;line-height:1.8;word-break:break-all}
.rich-content :deep(p){margin:.5rem 0}
.rich-content :deep(h3){color:#fff;font-size:1.0625rem;margin:.5rem 0 .75rem}
</style>
