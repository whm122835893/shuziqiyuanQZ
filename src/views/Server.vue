<script setup>
import { API_BASE } from '../config'
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'

/*
  源码页面：pages/setting/server/index（name: ServerIndex，navigationBarTitleText「在线客服」，auth:true）
  原站：纯 <web-view> 加载 https://izenart.cn/chat.html?channelId={userId}（第三方爱合从在线客服脚本）
  复刻工程：不依赖原站 —— 用本地离线客服会话界面替代 web-view，零原站请求。
  登录态获取沿用原逻辑（fetch 已被全局 mock 拦截），用于展示「会话已关联当前账号」。
  入口：①「我的」四宫格「客服」；②侧栏「帮助与支持 > 反馈记录 / 我的客服」
*/
const router = useRouter()
const API = API_BASE
const userId = ref('')
const draft = ref('')
const messages = ref([
  { role: 'system', text: '欢迎使用数字起源在线客服，以下问题也许能帮到您。' }
])
const FAQS = [
  { q: '数字藏品如何购买？', a: '在「首发资产」选择心仪藏品，进入详情后点击立即购买，按提示完成支付即可。' },
  { q: '如何寄售我的藏品？', a: '进入「我的 - 我的资产」，选择藏品后点击寄售，设置价格并确认上架。' },
  { q: 'DO 水晶如何兑换？', a: '在「潮流商城」选择商品，使用 DO 水晶兑换；兑换记录可在商城右上角查看。' },
  { q: '如何申请实名认证？', a: '进入「设置 - 实名认证」，按提示填写身份信息并提交审核。' }
]
const activeFaq = ref(-1)

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/user/index')
}

const toggleFaq = (i) => {
  activeFaq.value = activeFaq.value === i ? -1 : i
}

const send = () => {
  const t = draft.value.trim()
  if (!t) return
  messages.value.push({ role: 'me', text: t })
  draft.value = ''
  messages.value.push({ role: 'service', text: '您好，您的留言已收到（离线演示）。如需人工服务，请在正式版本中联系在线客服。' })
}

onMounted(async () => {
  try {
    const login = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    userId.value = login.data?.userinfo?.id || ''
  } catch { userId.value = '' }
})
</script>

<template>
  <div class="server-page">
    <!-- 默认导航栏（源码 navigationBarTitleText「在线客服」，非 custom） -->
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left">
          <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        </div>
        <div class="center"><span class="title">在线客服</span></div>
        <div class="right"></div>
      </div>
    </div>

    <!-- 离线客服会话界面（替代原站 web-view，零原站请求） -->
    <div class="server-frame">
      <div class="svc-agent">
        <img class="svc-agent__avatar" src="/img/info/logo.png" alt="客服">
        <div class="svc-agent__meta">
          <div class="svc-agent__name">数字起源客服</div>
          <div class="svc-agent__status"><span class="svc-agent__dot"></span>在线服务中</div>
        </div>
      </div>

      <div class="svc-chat">
        <div v-for="(m, i) in messages" :key="i" class="svc-msg" :class="'svc-msg--' + m.role">
          <div class="svc-msg__bubble">{{ m.text }}</div>
        </div>

        <div class="svc-faq-title">常见问题</div>
        <div v-for="(f, i) in FAQS" :key="i" class="svc-faq">
          <div class="svc-faq__q" @click="toggleFaq(i)">
            <span>{{ f.q }}</span><span class="svc-faq__arrow">{{ activeFaq === i ? '−' : '+' }}</span>
          </div>
          <div v-if="activeFaq === i" class="svc-faq__a">{{ f.a }}</div>
        </div>
      </div>

      <div class="svc-compose">
        <input v-model="draft" class="svc-compose__input" type="text" placeholder="请输入您的问题…"
          @keyup.enter="send">
        <button class="svc-compose__send" @click="send">发送</button>
      </div>
      <div v-if="userId" class="svc-footnote">会话已关联账号 ID：{{ userId }}（离线演示）</div>
    </div>
  </div>
</template>

<style>
.server-page{width:100vw;height:100vh;display:flex;flex-direction:column;background:#fff}
.xh-navbar-inner{position:relative;z-index:999;height:2.75rem;flex-shrink:0;display:flex;padding-inline:.75rem;align-items:center;justify-content:space-between;background:#fff;box-sizing:border-box;box-shadow:0 .03125rem 0 rgba(0,0,0,.04)}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem;cursor:pointer}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}
.server-frame{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;background:#f5f6f8;overflow:hidden}
/* 客服主体信息 */
.svc-agent{flex-shrink:0;display:flex;align-items:center;gap:.625rem;padding:.75rem 1rem;background:#fff;box-shadow:0 .03125rem 0 rgba(0,0,0,.05)}
.svc-agent__avatar{width:2.5rem;height:2.5rem;border-radius:50%;object-fit:cover;background:#eef1f6;flex-shrink:0}
.svc-agent__meta{display:flex;flex-direction:column;gap:.125rem}
.svc-agent__name{font-family:semibold,sans-serif;font-weight:600;font-size:.9375rem;line-height:1.25rem;color:#1e2630}
.svc-agent__status{display:flex;align-items:center;gap:.25rem;font-family:regular,sans-serif;font-size:.6875rem;line-height:1rem;color:#8f8f8f}
.svc-agent__dot{width:.375rem;height:.375rem;border-radius:50%;background:#22b573;display:inline-block}
/* 会话区 */
.svc-chat{flex:1;min-height:0;overflow-y:auto;padding:1rem;box-sizing:border-box}
.svc-msg{display:flex;margin-bottom:.75rem}
.svc-msg--system{justify-content:center}
.svc-msg__bubble{max-width:80%;padding:.5rem .75rem;border-radius:.5rem;font-family:regular,sans-serif;font-size:.8125rem;line-height:1.3rem;color:#1e2630}
.svc-msg--system .svc-msg__bubble{background:rgba(30,38,48,.06);color:rgba(30,38,48,.6);font-size:.75rem;text-align:center;max-width:100%}
.svc-msg--me{justify-content:flex-end}
.svc-msg--me .svc-msg__bubble{background:#184aef;color:#fff;border-radius:.5rem .5rem .125rem .5rem}
.svc-msg--service .svc-msg__bubble{background:#fff;border-radius:.5rem .5rem .5rem .125rem;box-shadow:0 .03125rem .09375rem rgba(0,0,0,.05)}
/* 常见问题 */
.svc-faq-title{margin:.75rem 0 .5rem;font-family:semibold,sans-serif;font-weight:600;font-size:.8125rem;color:#1e2630}
.svc-faq{margin-bottom:.375rem;background:#fff;border-radius:.375rem;overflow:hidden;box-shadow:0 .03125rem .09375rem rgba(0,0,0,.04)}
.svc-faq__q{display:flex;justify-content:space-between;align-items:center;padding:.625rem .75rem;font-family:regular,sans-serif;font-size:.8125rem;color:#333;cursor:pointer}
.svc-faq__arrow{font-size:1rem;color:#184aef;line-height:1}
.svc-faq__a{padding:0 .75rem .625rem;font-family:regular,sans-serif;font-size:.75rem;line-height:1.2rem;color:#666}
/* 输入区 */
.svc-compose{flex-shrink:0;display:flex;align-items:center;gap:.5rem;padding:.625rem .75rem;background:#fff;box-shadow:0 -.03125rem 0 rgba(0,0,0,.05)}
.svc-compose__input{flex:1;min-width:0;height:2.125rem;padding:0 .75rem;box-sizing:border-box;border:.0625rem solid #ebebeb;border-radius:1.0625rem;font-family:regular,sans-serif;font-size:.8125rem;color:#1e2630;outline:none}
.svc-compose__input::placeholder{color:#b0b0b0}
.svc-compose__send{flex-shrink:0;height:2.125rem;padding:0 1rem;border:0;border-radius:1.0625rem;background:#184aef;color:#fff;font-family:regular,sans-serif;font-size:.8125rem;cursor:pointer}
.svc-footnote{flex-shrink:0;padding:.375rem 0 .5rem;text-align:center;font-family:regular,sans-serif;font-size:.625rem;color:#b0b0b0}
</style>
