<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 资产 · 资产明细列表
 * 源码 pages/assets/detail/list/index（组件 Ho，scope data-v-e954f170）
 * query：{id,types,hasNum,sellNum,assetValuation}
 * 真实接口：
 *   POST /user_collection/user_collection/detail/ids/{id}  详情
 *   POST /user_collection/user_collection/getDetail  {types,collection_id,page,list_rows} 资产列表
 *   POST /user_collection/user_collection/openbox {openid,id} / openBoxs {openid}  开盒
 *   POST /market/market/batchchangeMarketGoods {collection_id}  批量下架
 * 状态枚举 Lo：COLLECTING=1 持有 / RESALEING=2 寄售中 / RESOLD=3
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'

const route = useRoute()
const router = useRouter()
const API = API_BASE
const IMG = IMG_BASE
// mock 图片为本地 /img/...，原样直出（不拼原站 CDN、不加原站缩略参数）
const imgUrl = (p, w) => (p ? (String(p).startsWith('http') || String(p).startsWith('/img/') ? p : IMG + p + (w ? `?x-oss-process=image/resize,w_${w}` : '')) : '')
const token = ref('')
const useMock = computed(() => route.query.real !== '1')

const query = route.query
const id = Number(query.id || 0)
const type = Number(query.type || 2)
const COLLECTING = 1, RESALEING = 2

const state = reactive({
  info: null, collection: null, list: [], page: 1, loading: true,
  loadingStatus: 'normal', selectMode: false, selected: new Set(), showUnlistConfirm: false,
  showOpenModal: false, currentItem: {}, resultShow: false, resultList: [], openItem: {}
})
const canBatchSell = computed(() => type === 2 && Number(state.collection?.saling_num ?? 0) > 0)
const canBatchUnlist = computed(() => type === 2 && state.collection && Number(state.collection.weither_resale) === 0 && Number(state.collection.batch_up ?? 0) > 0)
const showFooter = computed(() => type === 1 || state.selectMode || canBatchSell.value || canBatchUnlist.value)
const selectedCount = computed(() => state.selected.size)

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

const loadInfo = async () => {
  if (!id) { showToast({ message: '参数错误', icon: 'none' }); setTimeout(() => router.back(), 1500); return }
  try {
    const r = await req(`/user_collection/user_collection/detail/ids/${id}`)
    state.info = r.data || null
    await loadList(true)
  } catch (e) {}
  finally { state.loading = false }
}
const loadList = async (reset = false) => {
  if (reset) { state.page = 1; state.list = []; state.loadingStatus = 'normal' }
  else if (state.loadingStatus === 'loading' || state.loadingStatus === 'noMore') return
  state.loadingStatus = 'loading'
  try {
    const cid = state.info?.product?.id || state.info?.collection_id || id
    const r = await req('/user_collection/user_collection/getDetail', { types: type, collection_id: cid, page: state.page, list_rows: 30 })
    state.collection = r.data?.collection || null
    const rows = r.data?.list?.data || []
    state.list = [...state.list, ...rows]
    state.loadingStatus = rows.length < 30 ? 'noMore' : 'normal'
    if (state.page === 1 && (r.data?.list?.total || 0) === 0) state.loadingStatus = 'empty'
  } catch (e) { state.loadingStatus = 'empty' }
}
const loadMore = () => { state.page++; loadList() }

const toggleSelectMode = () => { state.selectMode = !state.selectMode; state.selected = new Set() }
const toggleSelect = (it) => {
  if (!it.is_link || it.is_lock || it.status === RESALEING) return
  const s = new Set(state.selected)
  s.has(it.id) ? s.delete(it.id) : s.add(it.id)
  state.selected = s
}
const goSell = (it) => {
  const ids = it ? String(it.id) : Array.from(state.selected).join(',')
  if (!ids) return
  router.push({ path: '/pages/assets/sell/index', query: { id: ids } })
}
const unlistAll = async () => {
  const cid = state.collection?.id || id
  if (!cid) return
  showToast({ message: '下架中', icon: 'none' })
  try {
    await req('/market/market/batchchangeMarketGoods', { collection_id: cid })
    showToast({ message: '下架成功', icon: 'none' })
    state.showUnlistConfirm = false; state.selectMode = false; state.selected = new Set()
    await loadList(true)
  } catch (e) {}
}

const canOpen = (it) => type === 1 && it.status === COLLECTING && !it.is_lock
const openBoxModal = (it) => { state.openItem = it; state.showOpenModal = true }
const openBox = async () => {
  showToast({ message: '开启中...', icon: 'none' })
  try {
    const blindBoxId = state.info?.blind_box_id
    const r = await req('/user_collection/user_collection/openbox', { openid: blindBoxId, id: state.openItem.id })
    state.resultList = [r.data]; state.resultShow = true; state.showOpenModal = false
    try { localStorage.setItem('openReslut', JSON.stringify(r.data)) } catch (e) {}
    setTimeout(() => loadList(true), 1000)
  } catch (e) {}
}
const openBoxAll = async () => {
  showToast({ message: '开启中...', icon: 'none' })
  try {
    const blindBoxId = state.info?.blind_box_id
    const r = await req('/user_collection/user_collection/openBoxs', { openid: blindBoxId })
    state.resultList = r.data || []; state.resultShow = true
    try { localStorage.setItem('openReslutList', JSON.stringify(r.data || [])) } catch (e) {}
  } catch (e) {}
}
const closeResult = () => { state.resultShow = false }

const unlistSingle = async (it) => {
  const gid = it.market_goods_id || it.market_goods?.id
  if (!gid) { showToast({ message: '缺少寄售单号', icon: 'none' }); return }
  showToast({ message: '取消中', icon: 'none' })
  try {
    await req('/market/market/changeMarketGoods', { id: gid })
    showToast({ message: '取消成功', icon: 'none' })
    await loadList(true)
  } catch (e) {}
}

const goDetail = (it) => {
  if (state.selectMode) { toggleSelect(it); return }
  if (type === 1) router.push({ path: '/pages/assets/detail/box/index', query: { id: String(it.id) } })
  else router.push({ path: '/pages/assets/detail/collection/index', query: { id: String(it.id) } })
}

onMounted(async () => { await ensureToken(); loadInfo() })
</script>

<template>
  <div class="assets-list-page">
    <div class="assets-header">
      <div class="assets-navbar">
        <div class="assets-navbar__side"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"></div>
        <div class="assets-navbar__title">{{ type === 2 ? '藏品列表' : '盲盒列表' }}</div>
        <div class="assets-navbar__side"></div>
      </div>
      <div class="collection-card">
        <img v-if="state.info" class="collection-card__cover" :src="imgUrl(state.info.product?.listimg || state.info.product?.main_image, 276)" alt="">
        <div v-else class="collection-card__cover"></div>
        <div class="collection-card__content">
          <div class="collection-card__top">
            <text class="collection-card__name">{{ state.info?.product?.name || '' }}</text>
            <img class="collection-card__brand" src="/img/assets/assets-list-brand-logo.png" alt="">
          </div>
          <div class="collection-card__divider"></div>
          <div class="collection-card__stats">
            <div class="collection-stat"><text class="collection-stat__label">持仓数量</text><div class="collection-stat__value"><text>{{ Number(query.hasNum || state.collection?.num || 0) }}</text><text class="collection-stat__unit">份</text></div></div>
            <div class="collection-stat"><text class="collection-stat__label">寄售中</text><div class="collection-stat__value"><text>{{ Number(query.sellNum || state.collection?.saling_num || 0) }}</text><text class="collection-stat__unit">份</text></div></div>
          </div>
        </div>
      </div>
    </div>

    <div class="assets-page">
      <div class="assets-overview">
        <div class="assets-overview__title"><text>总资产估值</text><img src="/img/user/user-assets-eye.png" alt=""></div>
        <div class="assets-overview__value"><text>{{ Number(query.assetValuation || 0).toLocaleString('zh-CN') }}</text><text class="assets-overview__currency">CNY</text></div>
        <text class="assets-overview__hint">根据您当前的持有进行估值</text>
        <img class="assets-overview__chart" src="/img/user/user-assets-chart.png" alt="">
      </div>

      <div class="asset-list">
        <div v-for="it in state.list" :key="it.id" class="asset-item" @click="goDetail(it)">
          <div v-if="state.selectMode && it.is_link && !it.is_lock && it.status !== RESALEING" class="asset-item__checkbox" :class="{ checked: state.selected.has(it.id) }" @click.stop="toggleSelect(it)">{{ state.selected.has(it.id) ? '✓' : '' }}</div>
          <div class="asset-item__cover-wrap"><img class="asset-item__cover" :src="imgUrl(state.collection?.listimg || state.info?.product?.listimg, 252)" alt=""></div>
          <div class="asset-item__info">
            <div class="asset-item__code-row"><text class="asset-item__code">#{{ it.collection_code ?? '--' }}</text><text v-if="it.status === RESALEING" class="asset-item__status">寄售中</text></div>
            <text class="asset-item__price">购入价￥{{ it.from_price == null ? '--' : Number(it.from_price).toFixed(1) }}</text>
          </div>
          <div class="asset-item__actions">
            <div v-if="type === 1" class="asset-action asset-action--outline" @click.stop="openBoxModal(it)">打开</div>
            <div class="asset-action" :class="{ 'asset-action--unlist': it.status === RESALEING }" @click.stop="it.status === RESALEING ? unlistSingle(it) : goSell(it)">{{ it.status === RESALEING ? '取消寄售' : '寄售' }}</div>
          </div>
        </div>
        <div v-if="state.loadingStatus === 'empty'" class="empty"><img src="/img/common/empty.png" alt=""><div>暂无数据</div></div>
        <div v-if="state.loadingStatus === 'loading'" class="load-tip">加载中...</div>
        <div v-if="state.loadingStatus === 'noMore' && state.list.length" class="load-tip">没有更多了</div>
      </div>
    </div>

    <div v-if="showFooter" class="batch-footer">
      <template v-if="type === 1">
        <div class="batch-footer__main">
          <text class="batch-footer__label">批量打开</text>
          <div class="batch-stepper"><span>−</span><text>1</text><span>＋</span></div>
          <div class="batch-footer__open" @click="openBoxAll">开启</div>
        </div>
      </template>
      <template v-else-if="state.selectMode">
        <div class="batch-footer__main">
          <text class="batch-count">已选 {{ selectedCount }} 份</text>
          <div class="batch-actions">
            <button class="batch-cancel" @click="toggleSelectMode">取消</button>
            <button class="batch-sell" :disabled="selectedCount === 0" @click="goSell()">立即寄售</button>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="batch-footer__main">
          <div class="batch-actions">
            <button v-if="canBatchSell" class="action-btn" @click="toggleSelectMode">批量寄售</button>
            <button v-if="canBatchUnlist" class="action-btn action-btn--plain" @click="state.showUnlistConfirm = true">批量下架</button>
          </div>
        </div>
      </template>
      <div class="batch-footer__safe"></div>
    </div>

    <!-- 确认弹窗（批量下架 / 开盒） -->
    <div v-if="state.showUnlistConfirm || state.showOpenModal" class="modal-mask" @click.self="state.showUnlistConfirm = false; state.showOpenModal = false">
      <div class="modal">
        <div class="modal__title">{{ state.showUnlistConfirm ? '提示' : '温馨提示' }}</div>
        <div class="modal__content">{{ state.showUnlistConfirm ? '确定下架全部寄售中的藏品吗？' : `确定要开启编号为 #${state.openItem.collection_code} 的盲盒吗？` }}</div>
        <div class="modal__btns">
          <button @click="state.showUnlistConfirm = false; state.showOpenModal = false">{{ state.showUnlistConfirm ? '取消' : '暂不开启' }}</button>
          <button class="primary" @click="state.showUnlistConfirm ? unlistAll() : openBox()">{{ state.showUnlistConfirm ? '确定' : '确认开启' }}</button>
        </div>
      </div>
    </div>

    <!-- 开盒结果弹窗 -->
    <div v-if="state.resultShow" class="result-mask">
      <div class="open-result">
        <div class="open-result__header"><img src="/img/assets/open-result-brand.png" alt=""><text>开启结果</text><img src="/img/assets/open-result-character.png" alt=""></div>
        <div class="open-result__list">
          <div v-for="(r, i) in state.resultList" :key="i" class="open-result-card"><img :src="imgUrl(r.main_image)" alt=""><div><div>{{ r.name }}</div><div>#{{ r.collection_code }}</div></div></div>
        </div>
        <div class="open-result__finish" @click="closeResult">完成</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.assets-list-page { min-height: 100vh; background: #fff; padding-bottom: 4.5rem; }
.assets-header { box-sizing: border-box; padding: 0 1rem; padding-top: var(--status-bar-height, 0); }
.assets-navbar { display: flex; align-items: center; height: 2.75rem; }
.assets-navbar__side { display: flex; align-items: center; flex: 1; }
.back-btn { width: 1rem; height: 1rem; }
.assets-navbar__title { font-family: semibold, sans-serif; font-size: 1rem; font-weight: 600; color: #1e2630; text-align: center; }
.collection-card { display: flex; box-sizing: border-box; height: 6.75rem; margin-top: .3125rem; padding: .5rem; background: linear-gradient(180deg,#fff,#e4ebf2); border: .0625rem solid #eee; border-radius: .5rem; overflow: hidden; }
.collection-card__cover { width: 5.75rem; height: 5.75rem; background: #fff; border: .0625rem solid #eee; border-radius: .25rem; box-sizing: border-box; flex-shrink: 0; object-fit: cover; }
.collection-card__content { min-width: 0; flex: 1; margin-left: .5rem; }
.collection-card__top { display: flex; align-items: flex-start; justify-content: space-between; height: 2rem; padding-top: .25rem; box-sizing: border-box; }
.collection-card__name { min-width: 0; margin-right: .375rem; overflow: hidden; font-family: semibold, sans-serif; font-size: .875rem; font-weight: 600; color: #111; text-overflow: ellipsis; white-space: nowrap; }
.collection-card__brand { width: 2rem; height: .875rem; margin-top: .1875rem; flex-shrink: 0; }
.collection-card__divider { height: .0625rem; background: rgba(0,0,0,.05); }
.collection-card__stats { display: grid; grid-template-columns: 7.5rem 1fr; padding-top: .5625rem; }
.collection-stat { display: flex; flex-direction: column; }
.collection-stat__label { font-family: regular, sans-serif; font-size: .75rem; color: rgba(0,0,0,.5); }
.collection-stat__value { display: flex; align-items: baseline; height: 1.6875rem; font-family: HYXingHeJianDui, sans-serif; font-size: 1.125rem; color: #0e0e0f; }
.collection-stat__unit { margin-left: .0625rem; font-family: semibold, sans-serif; font-size: .625rem; }
.assets-page { padding: 0 1rem 1rem; background: #fff; }
.assets-overview { position: relative; height: 5rem; margin-top: 1.25rem; }
.assets-overview__title { display: flex; align-items: center; font-size: .75rem; color: #0e0e0f; }
.assets-overview__title img { width: .8125rem; height: .5rem; margin-left: .375rem; opacity: .7; }
.assets-overview__value { display: flex; align-items: baseline; height: 3.0625rem; font-family: HYXingHeJianDui, sans-serif; font-size: 2rem; color: #000; }
.assets-overview__currency { margin-left: .1875rem; font-family: semibold, sans-serif; font-size: .875rem; color: rgba(14,14,15,.5); }
.assets-overview__hint { position: absolute; left: 0; bottom: 0; font-size: .625rem; color: rgba(14,14,15,.5); }
.assets-overview__chart { position: absolute; top: .4rem; right: 0; width: 7.9375rem; height: 4.25rem; }
.asset-list { margin-top: 1.4375rem; }
.asset-item { position: relative; display: flex; align-items: flex-start; box-sizing: border-box; height: 3.8125rem; margin-bottom: .625rem; border-bottom: .0625rem solid rgba(0,0,0,.05); }
.asset-item__checkbox { width: 1.125rem; height: 1.125rem; margin: .9rem .375rem 0 0; flex-shrink: 0; border: .0625rem solid #ccc; border-radius: .1875rem; font-size: .75rem; color: #fff; text-align: center; line-height: 1.0625rem; }
.asset-item__checkbox.checked { background: #184aef; border-color: #184aef; }
.asset-item__cover-wrap { display: flex; align-items: center; justify-content: center; width: 3.125rem; height: 3.125rem; background: #fff; border: .0625rem solid #eee; border-radius: .25rem; box-sizing: border-box; flex-shrink: 0; }
.asset-item__cover { width: 2.625rem; height: 2.625rem; border-radius: .125rem; }
.asset-item__info { min-width: 0; flex: 1; padding: .25rem .375rem 0 .5625rem; }
.asset-item__code-row { display: flex; align-items: center; }
.asset-item__code { font-family: HYXingHeJianDui, sans-serif; font-size: .875rem; color: #0e0e0f; }
.asset-item__status { margin-left: .4375rem; padding: 0 .1875rem; font-size: .625rem; color: #184aef; border: .03125rem solid #184aef; border-radius: .1875rem; }
.asset-item__price { display: block; margin-top: .125rem; font-size: .625rem; color: rgba(14,14,15,.5); }
.asset-item__actions { display: flex; align-items: center; gap: .375rem; padding-top: .75rem; flex-shrink: 0; }
.asset-action { width: 3.375rem; height: 1.6875rem; font-family: semibold, sans-serif; font-size: .75rem; font-weight: 600; line-height: 1.6875rem; color: #fff; text-align: center; background: #184aef; border-radius: .5rem; box-sizing: border-box; }
.asset-action--outline { color: #184aef; background: #fff; border: .0625rem solid #184aef; }
.asset-action--unlist { width: 5rem; color: #184aef; background: #fff; border: .0625rem solid #184aef; }
.batch-footer { position: fixed; left: 0; right: 0; bottom: 0; background: #fff; border-top: .0625rem solid #f1f1f1; }
.batch-footer__main { display: flex; align-items: center; justify-content: space-between; min-height: 3.5rem; padding: 0 1rem; }
.batch-footer__label { font-size: .875rem; color: #1e2630; }
.batch-stepper { display: flex; align-items: center; gap: .75rem; }
.batch-stepper span { width: 1.5rem; height: 1.5rem; line-height: 1.375rem; text-align: center; border: .0625rem solid #ddd; border-radius: .25rem; }
.batch-footer__open { padding: .375rem 1.25rem; background: #184aef; color: #fff; border-radius: .5rem; font-size: .8125rem; }
.batch-count { font-size: .8125rem; }
.batch-actions { display: flex; gap: .625rem; }
.batch-actions button, .action-btn { padding: .5rem 1rem; border-radius: .5rem; font-size: .8125rem; border: .0625rem solid #184aef; color: #184aef; background: #fff; }
.batch-actions .batch-sell { background: #184aef; color: #fff; }
.batch-actions .batch-sell:disabled { opacity: .5; }
.action-btn--plain { color: #184aef; background: #fff; }
.batch-footer__safe { height: env(safe-area-inset-bottom, 0); }
.empty { display: flex; flex-direction: column; align-items: center; padding-top: 4rem; color: #a1a1a1; font-size: .8125rem; }
.empty img { width: 7rem; height: 7rem; object-fit: contain; }
.load-tip { text-align: center; padding: 1rem 0; color: #a1a1a1; font-size: .75rem; }
.modal-mask, .result-mask { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.5); }
.modal { width: 17.5rem; background: #fff; border-radius: .75rem; overflow: hidden; }
.modal__title { padding: 1.25rem 1rem 0; font-family: semibold, sans-serif; font-size: .9375rem; font-weight: 600; text-align: center; }
.modal__content { padding: 1rem; font-size: .8125rem; color: #666; text-align: center; }
.modal__btns { display: flex; border-top: .0625rem solid #eee; }
.modal__btns button { flex: 1; padding: .875rem 0; background: none; font-size: .875rem; color: #666; }
.modal__btns button.primary { color: #184aef; border-left: .0625rem solid #eee; }
.open-result { width: 20rem; background: #fff; border-radius: .75rem; overflow: hidden; }
.open-result__header { position: relative; padding: 1rem; text-align: center; }
.open-result__header img:first-child { height: 1.25rem; }
.open-result__header img:last-child { position: absolute; right: 1rem; top: .5rem; width: 3rem; height: 3rem; }
.open-result__header text { display: block; font-family: HYXingHeJianDui, sans-serif; font-size: 1.25rem; color: #0e0e0f; }
.open-result__list { max-height: 22rem; overflow-y: auto; padding: 0 1rem; }
.open-result-card { display: flex; align-items: center; margin-bottom: .625rem; background: #f5f8fb; border-radius: .5rem; overflow: hidden; }
.open-result-card img { width: 4rem; height: 4rem; object-fit: cover; }
.open-result-card > div { padding: 0 .625rem; }
.open-result-card font { font-size: .875rem; }
.open-result__finish { padding: .875rem; margin: 1rem; text-align: center; color: #fff; background: #184aef; border-radius: .5rem; font-size: .875rem; }
</style>
