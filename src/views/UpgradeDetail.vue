<template>
  <div class="w-container">
    <!-- 顶部导航（源码 Al header：标题「升级活动」+ 页面背景 upgrade-detail-bg.png） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        <span class="nav-title">升级活动</span>
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <div v-if="state.loading" class="page-loading">加载中…</div>
    <div v-else class="upgrade-detail">
      <!-- 目标藏品 hero（点击预览大图） -->
      <div class="upgrade-detail__hero" @click="previewTarget">
        <img v-if="targetImage" class="upgrade-detail__target-image" :src="targetImage" alt="">
        <img class="upgrade-detail__seal" src="/img/upgrade/upgrade-detail-seal.png" alt="">
      </div>

      <!-- 藏品信息卡 -->
      <div class="collection-info">
        <div class="collection-info__header">
          <div class="collection-info__name">{{ target.name || '--' }}</div>
          <img class="collection-info__barcode" src="/img/upgrade/upgrade-detail-barcode.png" alt="">
        </div>
        <div class="collection-info__divider"></div>
        <div class="collection-info__footer">
          <div class="collection-info__issue">
            <div class="collection-info__issue-label">发行数量</div>
            <div class="collection-info__issue-value">
              <text class="collection-info__issue-number">{{ target.total_num ?? '--' }}</text>
              <text class="collection-info__issue-unit">份</text>
            </div>
          </div>
          <div class="collection-info__record" @click="goRecord">
            <text class="collection-info__record-text">升级记录</text>
            <text class="collection-info__record-arrow">›</text>
          </div>
        </div>
      </div>

      <!-- 升级材料卡（黑底） -->
      <div class="material-card">
        <div class="material-card__copy">
          <div class="material-card__number">01</div>
          <div class="material-card__title">升级材料</div>
          <div class="material-card__description">添加1个藏品作为升级材料</div>
          <img class="material-card__logo" src="/img/upgrade/upgrade-detail-logo.png" alt="">
        </div>
        <div class="material-card__selector">
          <div class="material-card__image-box" @click="openPicker">
            <img v-if="state.selectedItem.id" class="material-card__image" :src="imgUrl(state.selectedItem.main_image)" alt="">
          </div>
          <div class="material-card__add" @click="openPicker">
            <text class="material-card__add-text">添加藏品</text>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div v-if="!state.loading" class="upgrade-detail__footer">
      <div class="upgrade-detail__submit" :class="{ disabled: submitDisabled }" @click="onSubmit">
        <span class="upgrade-detail__submit-text">立即升级</span>
      </div>
    </div>

    <!-- 藏品选择器（底部弹窗） -->
    <van-popup v-model:show="state.selectShow" position="bottom" :click-outside-to-close="false"
      :style="{ borderRadius: '1rem 1rem 0 0' }">
      <div class="collection-picker">
        <div class="collection-picker__title">{{ pickerTitle }}</div>
        <div class="collection-picker__scroll">
          <div v-for="c in state.userHaveCollectionList" :key="c.id" class="collection-picker__item" @click="choose(c)">
            <div class="collection-picker__left">
              <div class="collection-picker__col">
                <img class="collection-picker__image" :src="imgUrl(c.main_image)" alt="">
                <div class="collection-picker__code">#{{ c.collection_code }}/{{ c.total_num }}</div>
              </div>
            </div>
            <div class="material-popup__button">升级</div>
          </div>
          <div v-if="!state.userHaveCollectionList.length" class="collection-picker__list">
            <div v-for="c in state.needBuyCollectionList" :key="'buy-'+c.id" class="collection-picker__item" @click="goBuy(c)">
              <div class="collection-picker__left">
                <img class="collection-picker__image" :src="imgUrl(c.main_image)" alt="">
                <div class="collection-picker__col">
                  <div class="collection-picker__name">{{ c.name }}</div>
                </div>
              </div>
              <div class="material-popup__button">去购买</div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- 升级结果弹窗（居中，成功/失败双态） -->
    <van-popup v-model:show="state.resultShow" :click-outside-to-close="false" :style="{ borderRadius: '.625rem' }">
      <div class="upgrade-result" :class="isSuccess ? 'upgrade-result--success' : 'upgrade-result--failure'">
        <div class="upgrade-result__header">
          <img class="upgrade-result__brand" src="/img/upgrade/upgrade-result-brand.png" alt="">
          <div class="upgrade-result__title">{{ isSuccess ? '升级成功' : '升级失败' }}</div>
          <img class="upgrade-result__mascot" src="/img/upgrade/upgrade-result-mascot.png" alt="">
        </div>
        <div class="upgrade-result__body">
          <template v-if="isSuccess">
            <img class="upgrade-result__collection" :src="targetImage" alt="">
            <div class="upgrade-result__collection-name">{{ target.name }}</div>
            <div class="upgrade-result__code-label">编号</div>
            <div class="upgrade-result__code">#40446</div>
          </template>
          <img v-else class="upgrade-result__failure-image" src="/img/upgrade/upgrade-result-failure.png" alt="">
          <div class="upgrade-result__action" @click="onResultClose">
            <span class="upgrade-result__action-text">{{ isSuccess ? '完成' : '重新升级' }}</span>
          </div>
          <div class="upgrade-result__destroyed">
            <text class="upgrade-result__destroyed-label">销毁-</text>
            <text class="upgrade-result__destroyed-name">{{ state.selectedItem.name || '--' }} X1</text>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 藏品升级详情 · pages/collectionUpgrade/detail（组件 Di，scope data-v-9babe66c）
 * 真实接口（POST JSON + token）：
 *   /synthesis/playInfo        {play_id,classify:'regular',grp:''} → 目标藏品/材料规则
 *   /synthesis/selectCollection {collection_ids}                   → 持仓/需购藏品
 *   /synthesis/collectionUpNow {classify,grp,play_id,user_json}    → dscj_status(1=成功)
 * 源码逻辑：dscj_status=1 → shenjiType=3(成功) 否则 4(失败)；1次升级自动选中首个持仓藏品
 * 默认走 mock（src/mock/upgrade.js），带 ?real=1 才走上述真实接口。
 */
import { reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Popup as VanPopup, showToast, showLoadingToast, closeToast } from 'vant'
import {
  playInfo as mockPlayInfo,
  selectCollection as mockSelectCollection,
  collectionUpNow as mockUpNow
} from '../mock/upgrade'

const route = useRoute()
const router = useRouter()
// 默认走 mock（src/mock/upgrade.js），带 ?real=1 才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
// 本地 /img/ 直接返回，不再拼原站 CDN（零原站请求）
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + (String(p).startsWith('/') ? p : '/' + p)) : '')
// 源码 Ni(JSON.stringify(r))：user_json 做一层编码；H5 用 base64 近似（源码为自定义加密，接口侧仅透传）
const encodeUserJson = (arr) => {
  try { return btoa(unescape(encodeURIComponent(JSON.stringify(arr)))) } catch (e) { return JSON.stringify(arr) }
}

const state = reactive({
  loading: true, submitting: false,
  play_id: '', collect_id: '',
  selectShow: false, resultShow: false,
  userHaveCollectionList: [], needBuyCollectionList: [],
  selectedItem: {}, shenjiType: 1, isAutoSelect: true,
  info: {}
})

const token = { value: '' }
const target = computed(() => state.info?.rule_hc_result?.[0]?.info || {})
const targetImage = computed(() => imgUrl(target.value.main_image))
const isSuccess = computed(() => state.shenjiType === 3)
const submitDisabled = computed(() => state.submitting || state.shenjiType !== 1)
const pickerTitle = computed(() => state.info?.rule_text?.[0]?.collectionInfo?.[0]?.name || '请选择升级藏品')

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

const loadDetail = async () => {
  if (useMock.value) {
    state.info = mockPlayInfo
    state.loading = false
    loadCollections()
    return
  }
  try {
    const r = await fetch(`${API}/synthesis/playInfo`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ classify: 'regular', grp: '', play_id: state.play_id }) }).then((x) => x.json())
    if (Number(r.code) !== 1 || !r.data) throw new Error('invalid')
    state.info = r.data
  } catch (e) {
    showToast({ message: '加载失败' })
  } finally {
    state.loading = false
  }
  loadCollections()
}

const loadCollections = async () => {
  state.userHaveCollectionList = []
  if (useMock.value) {
    state.userHaveCollectionList = mockSelectCollection.userHaveCollectionList.slice()
    state.needBuyCollectionList = mockSelectCollection.needBuyCollectionList.slice()
    if (state.isAutoSelect && state.userHaveCollectionList.length) {
      state.selectedItem = state.userHaveCollectionList[0]
    } else {
      state.selectShow = true
    }
    return
  }
  showLoadingToast({ message: '加载中...' })
  try {
    const r = await fetch(`${API}/synthesis/selectCollection`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ collection_ids: state.collect_id }) }).then((x) => x.json())
    closeToast()
    const d = r.data || {}
    state.userHaveCollectionList = d.userHaveCollectionList || []
    state.needBuyCollectionList = d.needBuyCollectionList || []
    if (state.isAutoSelect && state.userHaveCollectionList.length) {
      state.selectedItem = state.userHaveCollectionList[0]
    } else {
      state.selectShow = true
    }
  } catch (e) {
    closeToast()
  }
}

const openPicker = () => {
  state.isAutoSelect = false
  state.selectShow = true
}
const choose = (c) => {
  state.selectShow = false
  state.selectedItem = c
}
const goBuy = (c) => {
  state.selectShow = false
  router.push({ path: '/pages/market/list', query: { id: c.id, model: '2' } })
}
const goRecord = () => router.push('/pages/collectionUpgrade/record')
const previewTarget = () => {
  if (targetImage.value) window.open(targetImage.value, '_blank')
  else showToast({ message: '暂无藏品预览' })
}

const onSubmit = async () => {
  if (state.submitting || state.shenjiType !== 1) return
  if (!state.selectedItem.id) return showToast({ message: '请选择升级藏品' })
  const rule = state.info?.rule_text?.[0] || {}
  const param = [{
    rule_id: rule.rule_id, collection_ids: rule.collection_ids,
    number: rule.number, user_collection_ids: state.selectedItem.id
  }]
  state.submitting = true
  showLoadingToast({ message: '升级中...' })
  try {
    let status
    if (useMock.value) {
      await new Promise((res) => setTimeout(res, 600))
      status = mockUpNow.data?.dscj_status
    } else {
      const r = await fetch(`${API}/synthesis/collectionUpNow`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ classify: 'regular', grp: '', play_id: state.play_id, user_json: encodeUserJson(param) }) }).then((x) => x.json())
      status = r.data?.dscj_status
    }
    state.shenjiType = Number(status) === 1 ? 3 : 4
    state.resultShow = true
  } catch (e) {
    state.shenjiType = 4
    state.resultShow = true
  } finally {
    closeToast()
    state.submitting = false
  }
}

const onResultClose = () => {
  state.resultShow = false
  setTimeout(() => { state.shenjiType = 1; state.selectedItem = {} }, 300)
  setTimeout(() => { state.isAutoSelect = true; loadCollections() }, 900)
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/collectionUpgrade/index')
}

onMounted(async () => {
  state.play_id = route.query.id || route.query.play_id || ''
  state.collect_id = route.query.collect_id || ''
  if (!useMock.value) await ensureToken()
  loadDetail()
})
</script>

<style scoped>
.w-container{display:flex;flex-direction:column;min-height:100vh;overflow:hidden;background-color:#f4f7fc;
  background-image:url(/img/upgrade/upgrade-detail-bg.png);background-size:100% auto;background-repeat:no-repeat;background-position:top}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;
  display:flex;padding-inline:.75rem;background:#f4f7fc}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.nav-title{color:#0e0f15;font-family:regular,sans-serif;font-size:.9375rem;font-weight:600}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}
.page-loading,.empty-tip{display:flex;align-items:center;justify-content:center;height:60vh;color:#999;font-size:.875rem}

.upgrade-detail{display:flex;box-sizing:border-box;flex-direction:column;align-items:center;padding:1.375rem 0 2rem}
.upgrade-detail__hero{position:relative;width:13.8125rem;height:15.25rem;flex-shrink:0}
.upgrade-detail__target-image{display:block;width:13.8125rem;height:14.0625rem;border-radius:1rem;object-fit:cover}
.upgrade-detail__seal{position:absolute;top:11.875rem;left:12rem;width:3.6875rem;height:3.6875rem}
.collection-info{box-sizing:border-box;width:19.0625rem;min-height:7.4375rem;padding:.75rem 1.125rem .5rem;background:linear-gradient(180deg,#fff,rgba(255,255,255,0));border-radius:.5rem;-webkit-backdrop-filter:blur(.8125rem);backdrop-filter:blur(.8125rem)}
.collection-info__header{display:flex;min-height:1.75rem;align-items:flex-start;gap:.5rem}
.collection-info__name{min-width:0;flex:1;color:#0e0f15;font-family:semibold,sans-serif;font-size:1.125rem;font-weight:600;line-height:1.1875rem;overflow-wrap:break-word}
.collection-info__barcode{width:5.1875rem;height:1.75rem;margin-top:.25rem;flex-shrink:0}
.collection-info__divider{width:100%;height:.0625rem;margin-top:.65625rem;background:#ececec}
.collection-info__footer{display:flex;align-items:flex-end;justify-content:space-between;margin-top:.59375rem}
.collection-info__issue-label{color:#0e0f15;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem}
.collection-info__issue-value{display:flex;height:2.5rem;align-items:flex-end;margin-top:-.25rem}
.collection-info__issue-number{color:#0e0f15;font-family:ttf-HYX,serif;font-size:1.625rem;font-weight:105;line-height:2.25rem}
.collection-info__issue-unit{margin:0 0 .5rem;color:#0e0f15;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.125rem}
.collection-info__record{display:flex;box-sizing:border-box;width:4.125rem;height:1.25rem;align-items:center;justify-content:center;margin-bottom:.75rem;color:#184aef;border:.0625rem solid #184aef;border-radius:.625rem;cursor:pointer}
.collection-info__record-text{font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem}
.collection-info__record-arrow{display:flex;width:.75rem;height:.75rem;align-items:center;justify-content:center;margin-left:.125rem;background:#184aef;color:#fff;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.75rem;border-radius:50%}
.material-card{display:flex;box-sizing:border-box;width:19.0625rem;height:10.1875rem;justify-content:space-between;margin-top:1.125rem;padding:.75rem 1.5rem .625rem 1.125rem;background:#0e0f15;border-radius:.75rem}
.material-card__copy{display:flex;min-width:0;flex-direction:column}
.material-card__number{width:1.8125rem;height:2.5rem;overflow:hidden;color:#184aef;font-family:ttf-HYX,serif;font-size:1.625rem;font-weight:105;line-height:2.25rem}
.material-card__title{height:1.375rem;margin-top:-.15625rem;color:#184aef;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.1875rem}
.material-card__description{margin-top:.28125rem;color:#fff;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;white-space:nowrap}
.material-card__logo{width:4.3125rem;height:1.3125rem;margin-top:1.6875rem}
.material-card__selector{display:flex;width:5.4375rem;flex-shrink:0;flex-direction:column;align-items:center;padding-top:.5625rem}
.material-card__image-box{display:flex;box-sizing:border-box;width:5.4375rem;height:5.4375rem;align-items:center;justify-content:center;overflow:hidden;background:#0e0f15;border:.0625rem solid #fff;border-radius:.75rem;cursor:pointer}
.material-card__image{width:100%;height:100%;object-fit:cover}
.material-card__add{display:flex;box-sizing:border-box;width:4.125rem;height:1.25rem;align-items:center;justify-content:center;margin-top:.9375rem;border:.0625rem solid #fff;border-radius:.625rem;cursor:pointer}
.material-card__add-text{color:#fff;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem}
.upgrade-detail__footer{display:flex;box-sizing:border-box;width:23.4375rem;min-height:calc(4.25rem + env(safe-area-inset-bottom));justify-content:center;padding:0 1rem calc(1rem + env(safe-area-inset-bottom))}
.upgrade-detail__submit{display:flex;box-sizing:border-box;width:21.4375rem;height:3.25rem;align-items:center;justify-content:center;background:url(/img/buttons/primary-action-bg.png) center/100% 100% no-repeat;cursor:pointer}
.upgrade-detail__submit.disabled{opacity:.55}
.upgrade-detail__submit-text{color:#fff;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1rem}

/* 藏品选择器 */
.collection-picker{box-sizing:border-box;width:23.4375rem;padding:1.125rem .9375rem calc(.9375rem + env(safe-area-inset-bottom));background:#f4f7fc;border-radius:1rem 1rem 0 0}
.collection-picker__title{margin-bottom:1rem;color:#184aef;font-family:semibold,sans-serif;font-size:1.25rem;font-weight:600;line-height:1.75rem}
.collection-picker__scroll{max-height:60vh;overflow-y:auto}
.collection-picker__item{display:flex;box-sizing:border-box;min-height:4.0625rem;align-items:center;justify-content:space-between;margin-bottom:.75rem;padding:.5rem .625rem .5rem .25rem;background:#fff;border:.0625rem solid rgba(24,74,239,.12);border-radius:.5rem;cursor:pointer}
.collection-picker__left{display:flex;align-items:center;min-width:0}
.collection-picker__col{display:flex;flex-direction:column;margin-left:.75rem}
.collection-picker__image{width:3.0625rem;height:3.0625rem;border-radius:.5rem;object-fit:cover;flex-shrink:0}
.collection-picker__code{color:#1e2630;font-family:regular,sans-serif;font-size:.6875rem;line-height:1rem;margin-top:.25rem}
.collection-picker__name{color:#1e2630;font-family:regular,sans-serif;font-size:.8125rem;line-height:1.125rem}
.collection-picker__list{padding:0}
.material-popup__button{display:flex;width:4.125rem;height:1.5rem;align-items:center;justify-content:center;color:#fff;background:#184aef;border-radius:.75rem;font-family:regular,sans-serif;font-size:.6875rem}

/* 结果弹窗 */
.upgrade-result{width:21.4375rem;overflow:hidden}
.upgrade-result__header{position:relative;box-sizing:border-box;width:21.4375rem;height:6.375rem;border-radius:.625rem .625rem 0 0}
.upgrade-result__brand{position:absolute;top:1.09375rem;left:1.375rem;width:8.8125rem;height:.875rem}
.upgrade-result__title{position:absolute;top:2.15625rem;left:1.375rem;width:5.75rem;height:2.25rem;overflow:hidden;color:#fff;font-family:ttf-HYX,serif;font-size:1.5rem;font-weight:105;line-height:2.125rem;white-space:nowrap}
.upgrade-result__mascot{position:absolute;top:.3125rem;right:1.0625rem;width:4rem;height:4.125rem}
.upgrade-result__body{position:relative;display:flex;box-sizing:border-box;width:21.4375rem;align-items:center;margin-top:-1.4375rem;background:#fff;border-radius:.5rem;box-shadow:0 .3125rem .625rem rgba(0,0,0,.05);flex-direction:column}
.upgrade-result__collection{display:block;width:13.8125rem;height:14.0625rem;margin-top:.8125rem;border-radius:1.25rem;object-fit:cover}
.upgrade-result__collection-name{box-sizing:border-box;width:100%;height:1.25rem;margin-top:.5rem;overflow:hidden;padding:0 2rem;color:#111;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;text-align:center;text-overflow:ellipsis;white-space:nowrap}
.upgrade-result__code-label{height:1.0625rem;margin-top:.4375rem;color:rgba(0,0,0,.5);font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem}
.upgrade-result__code{height:1.6875rem;color:#0e0e0f;font-family:ttf-HYX,serif;font-size:1.125rem;font-weight:105;line-height:1.5625rem}
.upgrade-result__failure-image{display:block;width:5.375rem;height:7.5625rem;margin-top:2.5625rem}
.upgrade-result__destroyed{display:flex;height:1rem;align-items:center;margin-top:.5625rem;font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem}
.upgrade-result__destroyed-label{color:rgba(30,38,48,.5)}
.upgrade-result__destroyed-name{margin-left:.3125rem;color:#1e2630}
.upgrade-result--success .upgrade-result__header{background:#004cff}
.upgrade-result--success .upgrade-result__body{height:26.625rem}
.upgrade-result--failure .upgrade-result__header{background:#1e2330}
.upgrade-result--failure .upgrade-result__body{height:18.3125rem}
.upgrade-result__action{display:flex;box-sizing:border-box;width:18.9375rem;height:3.375rem;align-items:center;justify-content:center;background:url(/img/buttons/primary-action-bg.png) center/100% 100% no-repeat;cursor:pointer;margin:1.125rem 0 0}
.upgrade-result--failure .upgrade-result__action{margin-top:1.84375rem}
.upgrade-result__action-text{color:#fff;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1rem}
</style>
