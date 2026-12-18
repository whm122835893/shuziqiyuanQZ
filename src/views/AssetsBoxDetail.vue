<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 资产 · 盲盒详情
 * 源码 pages/assets/detail/box/index（组件 Ro，scope data-v-49410870）
 * query：{id}
 * 真实接口：POST /user_collection/user_collection/detail/ids/{id}
 *   POST /user_collection/user_collection/openbox {openid:blind_box_id,id}  开盒
 *   POST /market/market/changeMarketGoods {id:market_goods_id}  取消寄售
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p) : '')
const token = ref('')
const useMock = computed(() => route.query.real !== '1')
const id = Number(route.query.id || 0)
const state = reactive({ info: null, loading: true, showOpenConfirm: false, showCancelConfirm: false, resultShow: false, resultList: [] })

const COLLECTING = 1, RESALEING = 2
const seriesName = computed(() => state.info?.product?.series?.name || state.info?.product?.series_name || '盲盒系列')
const canOpen = computed(() => !!state.info && state.info.status === COLLECTING && !state.info.product?.is_lock)
// 底部按钮集：寄售(状态持有/未寄售) + 打开 + 取消寄售/锁定中
const actions = computed(() => {
  const it = state.info
  if (!it) return []
  const arr = []
  if (it.status !== COLLECTING) {
    if (it.status === RESALEING) {
      if (it.product?.is_lock) arr.push({ text: '锁定中', type: 'disabled', disabled: true })
      else arr.push({ text: '取消寄售', type: 'default', fn: () => { state.showCancelConfirm = true } })
    }
  } else {
    if (it.product?.weither_resale == 1) arr.push({ text: '未开启寄售', type: 'disabled', disabled: true })
    else arr.push({ text: '寄售', type: 'primary', fn: () => router.push({ path: '/pages/assets/sell/index', query: { id: String(id) } }) })
    arr.push({ text: '打开', type: canOpen.value ? 'primary' : 'disabled', disabled: !canOpen.value, fn: () => canOpen.value ? (state.showOpenConfirm = true) : showToast({ message: '当前状态不可开盒', icon: 'none' }) })
  }
  return arr
})

const ensureToken = async () => {
  if (useMock.value) return
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const req = (path, body) => fetch(`${API}${path}`, { method: 'POST',
  headers: { 'Content-Type': 'application/json', token: token.value }, body: JSON.stringify(body || {}) }).then((x) => x.json())
const load = async () => {
  if (!id) { showToast({ message: '参数错误', icon: 'none' }); setTimeout(() => router.back(), 1500); return }
  state.loading = true
  try {
    const r = await req(`/user_collection/user_collection/detail/ids/${id}`)
    if (r.code === 1 && r.data) state.info = r.data
    else showToast({ message: r.msg || '加载失败', icon: 'none' })
  } catch (e) {}
  finally { state.loading = false }
}
const openBox = async () => {
  showToast({ message: '开启中...', icon: 'none' })
  try {
    const r = await req('/user_collection/user_collection/openbox', { openid: state.info?.blind_box_id, id })
    state.resultList = [r.data]; state.resultShow = true; state.showOpenConfirm = false
    try { localStorage.setItem('openReslut', JSON.stringify(r.data)) } catch (e) {}
  } catch (e) {}
}
const cancelResale = async () => {
  const gid = state.info?.market_goods?.id || state.info?.market_goods_id
  if (!gid) { showToast({ message: '缺少寄售单号', icon: 'none' }); return }
  showToast({ message: '取消中', icon: 'none' })
  try {
    await req('/market/market/changeMarketGoods', { id: gid })
    showToast({ message: '取消成功', icon: 'none' }); state.showCancelConfirm = false; await load()
  } catch (e) {}
}
const finishResult = () => { state.resultShow = false; router.back() }

onMounted(async () => { await ensureToken(); load() })
</script>

<template>
  <div class="abd-page">
    <div class="abd-navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><img class="abd-navbar__logo" src="/img/product/collection-detail-header-logo.png" alt=""></div>

    <div v-if="state.info && !state.loading" class="abd-content">
      <div class="collection-detail-show">
        <img class="collection-detail-show__image" :src="imgUrl(state.info.product?.main_image || state.info.product?.listimg)" alt="">
        <div class="collection-detail-show__name-row"><div class="collection-detail-show__name">{{ state.info.product?.name }}</div><img class="collection-detail-show__barcode" src="/img/product/collection-detail-barcode.png" alt=""></div>
        <div class="collection-detail-show__series">{{ seriesName }}</div>
        <div class="box-detail-code"><span class="abd-label">编号</span><span class="abd-minor">#</span><span class="abd-major">{{ state.info.collection_code }}</span><span class="abd-minor">/{{ state.info.product?.total_num }}</span></div>
      </div>

      <div class="box-detail-content">
        <div v-if="state.info.product?.collection_list?.length" class="box-detail-collections">
          <div class="w-ino-card__title">包含藏品</div>
          <div class="box-detail-collections__list">
            <div v-for="(c, i) in state.info.product.collection_list" :key="i" class="collection-chip">
              <img :src="imgUrl(c.main_image || c.listimg)" alt=""><span>{{ c.name }}</span>
            </div>
          </div>
        </div>
        <div class="w-ino-card"><div class="w-ino-card__title"><span>盲盒</span><span>故事</span></div><div class="w-ino-card__content" v-html="state.info.product?.introduce_image"></div></div>
        <div v-if="state.info.product?.purchase_information" class="w-ino-card"><div class="w-ino-card__title"><span>盲盒</span><span>须知</span></div><div class="w-ino-card__content" v-html="state.info.product?.purchase_information"></div></div>
      </div>
    </div>
    <div v-if="state.loading" class="loading">加载中...</div>
    <div v-if="!state.loading && !state.info" class="empty"><img src="/img/common/empty.png" alt=""><div>暂无数据</div></div>

    <div v-if="actions.length" class="abd-action" :class="{ 'abd-action--small': actions.length >= 2 }">
      <button v-for="(a, i) in actions" :key="i" :class="['abd-action__btn', a.type]" :disabled="a.disabled" @click="a.fn && a.fn()">{{ a.text }}</button>
    </div>

    <!-- 开盒确认 -->
    <div v-if="state.showOpenConfirm" class="modal-mask" @click.self="state.showOpenConfirm = false">
      <div class="modal"><div class="modal__title">温馨提示</div><div class="modal__content">确定打开该盲盒吗？</div>
        <div class="modal__btns"><button @click="state.showOpenConfirm = false">暂不打开</button><button class="primary" @click="openBox">立即打开</button></div></div>
    </div>
    <!-- 取消寄售确认 -->
    <div v-if="state.showCancelConfirm" class="modal-mask" @click.self="state.showCancelConfirm = false">
      <div class="modal"><div class="modal__title">提示</div><div class="modal__content">确定取消该次寄售吗？</div>
        <div class="modal__btns"><button @click="state.showCancelConfirm = false">取消</button><button class="primary" @click="cancelResale">确定</button></div></div>
    </div>
    <!-- 开盒结果 -->
    <div v-if="state.resultShow" class="result-mask">
      <div class="open-result">
        <div class="open-result__header"><img src="/img/assets/open-result-brand.png" alt=""><text>开启结果</text><img src="/img/assets/open-result-character.png" alt=""></div>
        <div class="open-result__list"><div v-for="(r, i) in state.resultList" :key="i" class="open-result-card"><img :src="imgUrl(r.main_image)" alt=""><div><div>{{ r.name }}</div><div>#{{ r.collection_code }}</div></div></div></div>
        <div class="open-result__finish" @click="finishResult">完成</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.abd-page { min-height: 100vh; background: #fff; padding-bottom: calc(5rem + env(safe-area-inset-bottom)); }
.abd-navbar { display: flex; align-items: center; justify-content: space-between; height: 2.75rem; padding: .375rem .9375rem; }
.back-btn { width: 1rem; height: 1rem; }
.abd-navbar__logo { width: 6.5rem; height: 2rem; }
.collection-detail-show { margin: .625rem 1.75rem 0; }
.collection-detail-show__image { width: 100%; height: 20.25rem; object-fit: cover; border-radius: .5rem; }
.collection-detail-show__name-row { display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; }
.collection-detail-show__name { font-family: ttf-HYX, sans-serif; font-size: 1.25rem; color: #1a1a1a; }
.collection-detail-show__barcode { width: 4rem; height: 1.25rem; }
.collection-detail-show__series { margin-top: .25rem; font-family: ttf-HYX, sans-serif; font-weight: 600; font-size: .875rem; color: #8e8e8e; }
.box-detail-code { display: flex; align-items: baseline; margin-top: .6875rem; padding: .625rem 0 .5rem; border-top: .0625rem solid #ececec; }
.abd-label { font-size: .625rem; color: #0e0e0f; }
.abd-minor { color: #333; font-family: ttf-HYX, sans-serif; font-size: .875rem; }
.abd-major { color: #0e0e0f; font-family: ttf-HYX, sans-serif; font-size: 1.375rem; }
.box-detail-content { margin: .875rem 1rem 0; }
.box-detail-collections { margin-bottom: .75rem; }
.box-detail-collections__list { display: flex; gap: .625rem; overflow-x: auto; margin-top: .5rem; }
.collection-chip { flex-shrink: 0; width: 5.5rem; }
.collection-chip img { width: 5.5rem; height: 5.5rem; object-fit: cover; border-radius: .375rem; }
.collection-chip span { display: block; margin-top: .25rem; font-size: .6875rem; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.w-ino-card { margin-bottom: .75rem; }
.w-ino-card__title { font-family: ttf-HYX, sans-serif; font-size: 1.125rem; color: #000; }
.w-ino-card__content { margin-top: .5rem; border-radius: .5rem; overflow: hidden; font-size: .8125rem; color: #333; }
.w-ino-card__content :deep(img) { max-width: 100%; height: auto; display: block; }
.abd-action { position: fixed; bottom: 0; left: 0; display: flex; gap: .625rem; width: 100vw; padding: .75rem 1rem calc(.75rem + env(safe-area-inset-bottom)); box-sizing: border-box; background: #fff; border-top: .0625rem solid #f0f0f0; }
.abd-action__btn { flex: 1; height: 2.75rem; border: 0; border-radius: .5rem; font-family: semibold, sans-serif; font-weight: 600; font-size: .9375rem; }
.abd-action__btn.primary { color: #fff; background: url(/img/product/primary-action-bg.png) 0 0/100% 100% no-repeat; }
.abd-action__btn.default { color: #184aef; background: #fff; border: .0625rem solid #184aef; }
.abd-action__btn.disabled { color: #999; background: url(/img/buttons/disabled-action-bg.png) 0 0/100% 100% no-repeat; }
.loading, .empty { text-align: center; padding: 4rem 0; color: #999; font-size: .8125rem; }
.empty { display: flex; flex-direction: column; align-items: center; }
.empty img { width: 5.375rem; height: 6.4375rem; }
.modal-mask, .result-mask { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.5); }
.result-mask { background: rgba(0,0,0,.7); }
.modal { width: 18.75rem; background: #fff; border-radius: .75rem; overflow: hidden; }
.modal__title { padding: 1.25rem 1rem .25rem; font-family: semibold, sans-serif; font-size: .9375rem; font-weight: 600; text-align: center; }
.modal__content { padding: 1rem; font-size: .8125rem; color: #666; text-align: center; }
.modal__btns { display: flex; border-top: .0625rem solid #eee; }
.modal__btns button { flex: 1; padding: .875rem 0; background: none; font-size: .875rem; color: #666; }
.modal__btns button.primary { color: #184aef; border-left: .0625rem solid #eee; }
.open-result { width: 20rem; background: #fff; border-radius: .75rem; overflow: hidden; }
.open-result__header { position: relative; padding: 1rem; text-align: center; }
.open-result__header img:first-child { height: 1.25rem; }
.open-result__header img:last-child { position: absolute; right: 1rem; top: .5rem; width: 3rem; height: 3rem; }
.open-result__header text { display: block; font-family: ttf-HYX, sans-serif; font-size: 1.25rem; }
.open-result__list { max-height: 22rem; overflow-y: auto; padding: 0 1rem; }
.open-result-card { display: flex; align-items: center; margin-bottom: .625rem; background: #f5f8fb; border-radius: .5rem; overflow: hidden; }
.open-result-card img { width: 4rem; height: 4rem; object-fit: cover; }
.open-result-card > div { padding: 0 .625rem; font-size: .875rem; }
.open-result__finish { padding: .875rem; margin: 1rem; text-align: center; color: #fff; background: #184aef; border-radius: .5rem; }
</style>
