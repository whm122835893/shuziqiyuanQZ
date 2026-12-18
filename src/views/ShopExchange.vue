<template>
  <div class="ex-page">
    <!-- 顶部导航 -->
    <div class="navbar">
      <img class="navbar__back" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
      <span class="navbar__title">兑换DO币</span>
    </div>

    <!-- 兑换卡片网格 -->
    <div class="page" v-if="loadingStatus !== 'empty'">
      <div class="exchange-grid">
        <div class="exchange-card" v-for="item in list" :key="item.id">
          <img class="exchange-card__image" :src="imgUrl(item.main_image, 500)" alt="">
          <div class="exchange-card__body">
            <div class="exchange-card__name">{{ item.name }}</div>
            <div class="exchange-card__labels">
              <text>每份可换</text><text>可置换</text>
            </div>
            <div class="exchange-card__values">
              <div class="exchange-card__coin-value">
                <img class="exchange-card__coin" src="/img/shop/exchange-do-coin.png" alt="">
                <text>{{ item.ex_number }}</text>
              </div>
              <text class="exchange-card__available">{{ item.collection_count }}</text>
            </div>
            <div class="exchange-card__counter">
              <img class="exchange-card__counter-button" src="/img/shop/exchange-minus.png" alt="减" @click="dec(item)">
              <text class="exchange-card__count">{{ item.count }}</text>
              <img class="exchange-card__counter-button" src="/img/shop/exchange-plus.png" alt="加" @click="inc(item)">
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空态 -->
    <div class="state-box" v-else>
      <img class="state-box__image" src="/img/common/empty.png" alt="">
      <div class="state-box__text">暂无可兑换藏品</div>
    </div>

    <!-- 底部汇总栏 -->
    <div class="footer">
      <div class="footer__summary">
        <div class="footer__summary-row"><span class="footer__label">置换藏品</span><span class="footer__value">{{ totalCount }}</span></div>
        <div class="footer__summary-row"><span class="footer__label">获取DO币</span><span class="footer__value">{{ totalCoin }}</span></div>
      </div>
      <button class="footer__action" :class="{ 'is-disabled': disabled }" :style="{ backgroundImage: 'url(/img/buttons/exchange-action-bg.png)' }" @click="onSubmit">兑换DO币</button>
    </div>

    <!-- 操作密码弹窗（原生） -->
    <div class="mask" v-if="showPassword" @click.self="showPassword = false">
      <div class="pwd-popup">
        <div class="pwd-popup__title">请输入操作密码</div>
        <div class="pwd-popup__desc">兑换藏品需要验证操作密码</div>
        <div class="pwd-box">
          <input v-for="i in 6" :key="i" class="pwd-box__input" type="tel" maxlength="1" inputmode="numeric"
            :value="pwdChars[i-1]" @input="onPwdInput($event, i-1)" @keydown.delete="onPwdDelete($event, i-1)">
        </div>
        <div class="pwd-popup__actions">
          <button class="pwd-popup__cancel" @click="showPassword = false">取消</button>
          <button class="pwd-popup__confirm" @click="confirmExchange">确认兑换</button>
        </div>
      </div>
    </div>

    <!-- 成功弹窗（原生） -->
    <div class="mask" v-if="showSuccess">
      <div class="exchange-success">
        <div class="exchange-success__header">
          <img class="exchange-success__brand" src="/img/shop/exchange-success-brand.png" alt="">
          <span class="exchange-success__title">获取DO币成功</span>
          <img class="exchange-success__mascot" src="/img/shop/exchange-success-mascot.png" alt="">
        </div>
        <div class="exchange-success__body">
          <img class="exchange-success__coin" src="/img/shop/exchange-success-do-coin.png" alt="">
          <span class="exchange-success__amount">{{ totalCoin }}</span>
          <span class="exchange-success__message">恭喜你获取DO币</span>
          <button class="exchange-success__action" style="background-image:url(/img/auth/carrier-login-button.png)" @click="onSuccessDone">完成</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'

const router = useRouter()
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/shop/index')
}

const API = API_BASE
const CDN = IMG_BASE
const token = ref('')
// 本地素材直出：预览数据是本地 /img/...；接口返回的图片也走本地占位
const imgUrl = (path) => {
  if (!path) return ''
  const s = String(path)
  if (s.startsWith('/img/') || s.startsWith('data:')) return s
  return '/img/collections/collection-a.jpg'
}

const state = reactive({ list: [], loadingStatus: 'normal', submitting: false })
const list = computed(() => state.list)
const loadingStatus = computed(() => state.loadingStatus)
const totalCount = computed(() => state.list.reduce((s, x) => s + (Number(x.count) || 0), 0))
const totalCoin = computed(() => state.list.reduce((s, x) => s + (Number(x.count) || 0) * (Number(x.ex_number) || 0), 0))
const disabled = computed(() => totalCount.value <= 0 || state.submitting)

const clamp = (item, v) => {
  const max = Number(item.collection_count) || 0
  return v < 0 ? 0 : v > max ? max : v
}
const dec = (item) => { item.count = clamp(item, Number(item.count) - 1) }
const inc = (item) => { item.count = clamp(item, Number(item.count) + 1) }

const loadList = async () => {
  state.loadingStatus = 'loading'
  if (isPreview()) {
    state.list = [
      { id: 1, name: '星际探索者·典藏版', main_image: '/img/collections/collection-b.jpg', ex_number: 20, collection_count: 5, count: 0 },
      { id: 2, name: '潮流先锋·限量款', main_image: '/img/collections/collection-a.jpg', ex_number: 50, collection_count: 3, count: 0 },
      { id: 3, name: '数字艺术·纪念卡', main_image: '/img/collections/collection-b.jpg', ex_number: 100, collection_count: 8, count: 0 },
      { id: 4, name: '未来之城·珍藏', main_image: '/img/collections/collection-a.jpg', ex_number: 10, collection_count: 2, count: 0 }
    ]
    state.loadingStatus = 'normal'
    return
  }
  try {
    const r = await fetch(`${API}/user/exchange_list`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', token: token.value }
    }).then((x) => x.json())
    const data = r.data || []
    state.list = data.map((x) => ({ ...x, count: 0 }))
    state.loadingStatus = state.list.length ? 'normal' : 'empty'
  } catch (e) {
    state.list = []
    state.loadingStatus = 'empty'
  }
}
const isPreview = () => new URLSearchParams(location.hash.split('?')[1] || '').get('preview') === '1'

/* 操作密码 */
const showPassword = ref(false)
const showSuccess = ref(false)
const pwdChars = ref(['', '', '', '', '', ''])
const onPwdInput = (e, idx) => {
  const v = e.target.value.replace(/\D/g, '').slice(-1)
  const arr = [...pwdChars.value]
  arr[idx] = v
  pwdChars.value = arr
  e.target.value = v
  if (v && idx < 5) {
    const inputs = document.querySelectorAll('.pwd-box__input')
    inputs[idx + 1]?.focus()
  }
}
const onPwdDelete = (e, idx) => {
  if (!pwdChars.value[idx] && idx > 0) {
    const arr = [...pwdChars.value]
    arr[idx - 1] = ''
    pwdChars.value = arr
    document.querySelectorAll('.pwd-box__input')[idx - 1]?.focus()
  }
}
const onSubmit = () => { if (!disabled.value) showPassword.value = true }

const confirmExchange = async () => {
  const pwd = pwdChars.value.join('')
  if (pwd.length < 6) return showToast('请输入6位操作密码')
  const picked = state.list.filter((x) => Number(x.count) > 0)
  const c_ids = picked.map((x) => x.id).join(',')
  const c_nums = picked.map((x) => x.count).join(',')
  if (isPreview()) {
    showPassword.value = false
    showSuccess.value = true
    return
  }
  state.submitting = true
  showToast({ message: '兑换中' })
  try {
    const r = await fetch(`${API}/user/handle_sure_exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ c_ids, c_nums, pay_password: pwd })
    }).then((x) => x.json())
    showToast({ message: r.msg || '兑换成功' })
    showPassword.value = false
    showSuccess.value = true
  } catch (e) {
    showToast({ message: '兑换失败' })
  } finally {
    state.submitting = false
  }
}
const onSuccessDone = () => { showSuccess.value = false; loadList() }

onMounted(async () => {
  if (isPreview()) { loadList(); return }
  try {
    const r = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
    }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) { /* ignore */ }
  loadList()
})
</script>

<style scoped>
.ex-page{min-height:100vh;background:#f5f8fb;padding-bottom:5.5rem;box-sizing:border-box}
.navbar{position:relative;display:flex;align-items:center;justify-content:center;height:2.75rem;background:#fff;border-bottom:.03125rem solid #f0f0f0}
.navbar__back{position:absolute;left:.75rem;width:1.25rem;height:1.25rem;cursor:pointer}
.navbar__title{font-size:.9375rem;font-weight:600;color:#1e2630}
.page{padding:.5625rem 1rem 0}
.exchange-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5625rem}
.exchange-card{box-sizing:border-box;overflow:hidden;border:.0625rem solid #efefef;border-radius:.5rem;background:#fff}
.exchange-card__image{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:.5rem .5rem 0 0}
.exchange-card__body{padding:.375rem .4375rem .75rem}
.exchange-card__name{overflow:hidden;width:100%;font-size:.875rem;font-weight:600;line-height:1.25rem;color:#1e2630;text-overflow:ellipsis;white-space:nowrap}
.exchange-card__labels{display:flex;align-items:center;justify-content:space-between;margin-top:.25rem;font-size:.6875rem;line-height:1rem;color:#1e2630}
.exchange-card__values{display:flex;align-items:center;justify-content:space-between;height:1.6875rem;margin-top:.125rem;font-family:ttf-HYX;font-size:1.125rem;font-weight:500;line-height:1.5625rem;color:#1e2630}
.exchange-card__coin-value{display:flex;align-items:center}
.exchange-card__coin{width:1.125rem;height:1.125rem;margin-right:.125rem}
.exchange-card__available{text-align:right}
.exchange-card__counter{display:flex;align-items:center;justify-content:space-between;width:100%;height:2.0625rem;margin-top:.5625rem}
.exchange-card__counter-button{width:1.875rem;height:1.875rem;cursor:pointer}
.exchange-card__count{font-size:1.5rem;font-weight:600;line-height:2.0625rem;color:#000;min-width:2.5rem;text-align:center}
.state-box{display:flex;flex-direction:column;align-items:center;padding-top:8rem}
.state-box__image{width:7.375rem;height:7.5rem;object-fit:contain}
.state-box__text{margin-top:.75rem;font-size:.8125rem;color:rgba(0,0,0,.4)}
.footer{position:fixed;left:0;right:0;bottom:0;z-index:10;display:flex;align-items:center;justify-content:space-between;width:100%;box-sizing:border-box;padding:.625rem .8125rem .5625rem 1rem;padding-bottom:calc(.5625rem + env(safe-area-inset-bottom));background:#fff;box-shadow:0 -.0625rem .25rem rgba(0,0,0,.04)}
.footer__summary{flex:1}
.footer__summary-row{display:flex;align-items:center;gap:.5rem;height:1.5rem}
.footer__label{font-size:.6875rem;color:#1e2630;min-width:3.6875rem}
.footer__value{font-family:ttf-HYX;font-size:.875rem;font-weight:500;color:#14151a}
.footer__action{flex-shrink:0;width:10.6875rem;height:3.25rem;padding:0;border:0;border-radius:.75rem;background-size:100% 100%;background-repeat:no-repeat;color:#fff;font-size:1rem;font-weight:600;cursor:pointer}
.footer__action.is-disabled{opacity:.5}
.mask{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7)}
.pwd-popup{width:20rem;padding:1.5rem 1.25rem;box-sizing:border-box;background:#fff;border-radius:.75rem}
.pwd-popup__title{font-size:1rem;font-weight:600;color:#1e2630;text-align:center}
.pwd-popup__desc{margin-top:.375rem;font-size:.75rem;color:rgba(0,0,0,.5);text-align:center}
.pwd-box{display:flex;gap:.375rem;margin-top:1.25rem;justify-content:center}
.pwd-box__input{width:2.5rem;height:3rem;border:.0625rem solid #e0e0e0;border-radius:.375rem;text-align:center;font-size:1.25rem;outline:none;box-sizing:border-box}
.pwd-box__input:focus{border-color:#184aef}
.pwd-popup__actions{display:flex;gap:.75rem;margin-top:1.5rem}
.pwd-popup__cancel,.pwd-popup__confirm{flex:1;height:2.5rem;border:0;border-radius:1.25rem;font-size:.875rem;cursor:pointer}
.pwd-popup__cancel{background:#f0f0f0;color:#1e2630}
.pwd-popup__confirm{background:#184aef;color:#fff}
.exchange-success{width:21.4375rem;transform:translateY(-.875rem)}
.exchange-success__header{position:relative;width:100%;height:6.375rem;overflow:hidden;border-radius:.625rem .625rem 0 0;background:#004cff}
.exchange-success__brand{position:absolute;top:1.09rem;left:1.375rem;width:8.81rem;height:.87rem}
.exchange-success__title{position:absolute;top:2.16rem;left:1.375rem;font-family:ttf-HYX;font-size:1.5rem;line-height:2.125rem;color:#fff}
.exchange-success__mascot{position:absolute;top:.31rem;right:1.06rem;width:4rem;height:4.125rem}
.exchange-success__body{position:relative;display:flex;flex-direction:column;align-items:center;box-sizing:border-box;width:100%;height:17.9375rem;margin-top:-1.4375rem;border-radius:.5rem;background:#fff;box-shadow:0 .31rem .625rem rgba(0,0,0,.05)}
.exchange-success__coin{width:5.125rem;height:5.125rem;margin-top:1.875rem}
.exchange-success__amount{width:100%;height:3.8125rem;margin-top:.25rem;font-family:ttf-HYX;font-size:2.5rem;line-height:3.5rem;color:#000;text-align:center}
.exchange-success__message{font-size:.6875rem;color:#1e2630}
.exchange-success__action{width:18.9375rem;height:3.375rem;margin-top:.9375rem;border:0;border-radius:.375rem;background-size:100% 100%;color:#fff;font-size:1rem;font-weight:600;cursor:pointer}
</style>
