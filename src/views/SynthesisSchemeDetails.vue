<template>
  <div class="scheme-page">
    <!-- 顶部导航（源码 M navbar：合成详情 + 右侧「合成规则」入口） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack">
        <span class="nav-title">合成详情</span>
      </div>
      <div class="rule-entry" @click="state.ruleShow = true">
        <span class="rule-entry__text">合成规则</span><span class="rule-entry__arrow">›</span>
      </div>
    </div>
    <div class="xh-navbar-placeholder"></div>

    <div v-if="state.loading" class="page-loading">加载中…</div>
    <div v-else class="scheme-detail">
      <!-- 目标藏品 swiper -->
      <div class="target-cards" :class="{ 'target-cards--multiple': isMultiTarget }">
        <van-swipe :initial-swipe="0" :show-indicators="false" @change="onTargetChange">
          <van-swipe-item v-for="(t, i) in targetCards" :key="i" class="target-cards__item">
            <div class="target-card">
              <div class="target-card__header">
                <span class="target-card__label">目标藏品</span>
                <span class="target-card__page">{{ i + 1 }}/{{ targetCards.length }}</span>
              </div>
              <img class="target-card__brand" src="/img/synthesis/scheme-detail-brand-logo.png" alt="">
              <div class="target-card__body">
                <img v-if="t.type === 'C'" class="target-card__image" :src="imgUrl(t.info?.main_image || state.image)" alt="">
                <div v-else class="target-card__currency">
                  <img class="currency-icon" src="/img/icon/yuanbao.png" alt=""><text>元宝</text>
                </div>
                <div class="target-card__info">
                  <div class="target-card__name">{{ t.info?.name || state.title || '--' }}</div>
                  <div class="target-card__issue-label">发行数量</div>
                  <div class="target-card__issue-value">
                    <span class="target-card__issue-number">{{ t.info?.total_num ?? '--' }}</span>
                    <span class="target-card__issue-unit">份</span>
                  </div>
                  <img class="target-card__barcode" src="/img/synthesis/scheme-detail-barcode.png" alt="">
                </div>
              </div>
            </div>
          </van-swipe-item>
        </van-swipe>
      </div>

      <!-- 过渡装饰 + 合成材料标题 -->
      <div class="scheme-transition">
        <img class="scheme-transition__connector" src="/img/synthesis/scheme-detail-connector.png" alt="">
        <img class="scheme-transition__keychain" src="/img/synthesis/scheme-detail-keychain.png" alt="">
        <div class="materials-heading">
          <div class="materials-heading__corner"></div>
          <div class="materials-heading__line materials-heading__line--left"></div>
          <div class="materials-heading__title">合成材料</div>
          <div class="materials-heading__line"></div>
        </div>
      </div>

      <!-- 合成材料列表（源码 changeMaterials 组件） -->
      <div class="materials-list">
        <div v-if="state.rule_text.length" class="materials-list__line"></div>
        <div v-for="(rule, i) in state.rule_text" :key="rule.rule_id || i" class="material-item">
          <div class="material-item__dot"></div>
          <div class="material-item__card" @click="openPicker(i)">
            <img class="material-item__image" :src="imgUrl(materialImage(rule))" alt="">
            <div class="material-item__info">
              <div class="material-item__name">{{ rule.name }}x{{ rule.number }}</div>
              <div class="material-item__codes">{{ state.quantity > 1 ? '系统自动分配' : (codesOf(rule) || '待选择') }}</div>
            </div>
            <div v-if="state.quantity <= 1" class="material-item__action"
              :class="{ 'material-item__action--selected': (rule.collectionList || []).length > 0 }">
              {{ (rule.collectionList || []).length > 0 ? '重新选择' : '选择藏品' }}
            </div>
          </div>
        </div>
        <div v-if="!state.rule_text.length" class="materials-list__empty">暂无合成材料</div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div v-if="!state.loading && !state.pickerShow" class="scheme-footer">
      <div v-if="state.batchEnabled && !state.pending && !state.recordIds.length" class="batch-controls">
        <div class="batch-controls__row">
          <div>
            <div class="batch-controls__title">合成次数</div>
            <div class="batch-controls__hint">最多可合成 {{ state.maxBatchCount }} 次</div>
          </div>
          <div class="batch-controls__stepper">
            <button :disabled="busy || state.quantity <= 1" @click="step(-1)">−</button>
            <text>{{ state.quantity }}</text>
            <button :disabled="busy || state.quantity >= state.maxBatchCount" @click="step(1)">+</button>
          </div>
        </div>
        <div v-if="state.quantity > 1" class="batch-controls__hint">批量合成由系统自动分配材料。</div>
      </div>
      <div v-if="state.notice" class="batch-controls__hint">{{ state.notice }}</div>
      <div v-if="!state.loading" class="scheme-footer__button" :class="{ disabled: submitDisabled }" @click="onSubmit">
        <span class="scheme-footer__text">{{ buttonText }}</span>
      </div>
    </div>

    <!-- 藏品选择器（底部弹窗） -->
    <van-popup v-model:show="picker.show" position="bottom" :click-outside-to-close="false"
      :style="{ borderRadius: '1rem 1rem 0 0' }">
      <div class="collection-picker">
        <div class="collection-picker__header">
          <div class="collection-picker__title">请选择{{ picker.requiredCount }}个藏品</div>
          <img class="collection-picker__close" src="/img/synthesis/scheme-detail-picker-close.png" alt="关闭" @click="picker.show = false">
        </div>
        <div class="collection-picker__list">
          <div v-for="c in picker.userHave" :key="c.id" class="collection-picker__item" @click="toggleSelect(c)">
            <img class="collection-picker__image" :src="imgUrl(c.main_image || c.img)" alt="">
            <div class="collection-picker__info">
              <div class="collection-picker__code">#{{ c.collection_code || c.code || c.id }}</div>
              <div class="collection-picker__meta">持仓天数 {{ c.day ?? 0 }}</div>
            </div>
            <img class="collection-picker__checkbox"
              :src="isSelected(c) ? '/img/synthesis/scheme-detail-checkbox-active.png' : '/img/synthesis/scheme-detail-checkbox.png'" alt="">
          </div>
          <div v-for="c in picker.needBuy" :key="'buy-' + c.id" class="collection-picker__item" @click="goBuy(c)">
            <img class="collection-picker__image" :src="imgUrl(c.main_image || c.img)" alt="">
            <div class="collection-picker__info collection-picker__info--purchase">
              <div class="collection-picker__code">{{ c.name }}</div>
            </div>
            <div class="material-popup__button">去购买</div>
          </div>
          <div v-if="!picker.userHave.length && !picker.needBuy.length" class="collection-picker__empty"> 暂无可选择藏品 </div>
        </div>
        <div class="collection-picker__footer">
          <div class="collection-picker__selected">已选择 <text>{{ picker.selectedIds.length }}</text> 个</div>
          <div class="collection-picker__confirm-button" :class="{ disabled: picker.selectedIds.length !== picker.requiredCount }"
            @click="confirmPicker">确定</div>
        </div>
      </div>
    </van-popup>

    <!-- 合成结果弹窗 -->
    <van-popup v-model:show="state.resultShow" :click-outside-to-close="false" :style="{ width: '21.4375rem', borderRadius: '.625rem' }">
      <div class="synthesis-result">
        <div class="synthesis-result__hero">
          <img class="synthesis-result__logo" src="/img/synthesis/synthesis-result-logo.png" alt="">
          <div class="synthesis-result__title">合成成功</div>
          <img class="synthesis-result__character" src="/img/synthesis/synthesis-result-character.png" alt="">
        </div>
        <div class="synthesis-result__scroll">
          <div class="synthesis-result__body">
            <van-swipe :autoplay="resultMulti ? 3000 : 0" :loop="state.resultInfo.result.length > 2"
              :show-indicators="false" :class="{ 'synthesis-result__swiper--multiple': resultMulti }">
              <van-swipe-item v-for="(r, i) in state.resultInfo.result" :key="i">
                <div class="synthesis-result__collection">
                  <img class="synthesis-result__image" :src="imgUrl(r.main_image || r.image)" alt="">
                  <div class="synthesis-result__name">{{ r.name || '--' }}</div>
                  <div class="synthesis-result__number-label">编号</div>
                  <div class="synthesis-result__number">#{{ r.user_collection_code || r.collection_code || '--' }}</div>
                </div>
              </van-swipe-item>
            </van-swipe>
            <div class="synthesis-result__complete" @click="onResultDone">完成</div>
            <div v-if="state.resultInfo.consume.length" class="synthesis-result__materials">
              <div v-for="(c, i) in state.resultInfo.consume" :key="i" class="synthesis-result__material">
                <span class="synthesis-result__material-label">材料{{ i + 1 }}</span>
                <div class="synthesis-result__material-detail">
                  <span v-if="methodMap[c.method]" class="synthesis-result__material-label">{{ methodMap[c.method] }}－</span>
                  <span>{{ c.name }} ×{{ c.number }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- 合成规则弹窗 -->
    <van-popup v-model:show="state.ruleShow" :style="{ width: '21.5625rem', borderRadius: '.5625rem' }">
      <div class="rule-popup">
        <div class="rule-popup__title">合成规则</div>
        <div class="rule-popup__content">{{ state.description || '暂无合成规则' }}</div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 合成详情 · pages/synthesis/schemeDetails（组件 xi，scope data-v-2509ed1e）
 * 真实接口（POST JSON + token）：
 *   /synthesis/playInfo        {play_id,classify,grp}         → 详情
 *   /synthesis/selectCollection {collection_ids}              → 持仓/需购藏品
 *   /synthesis/synthesizeNow   {...param, user_json, quantity, request_id} → recordId(s)
 *   /synthesis/recordInfo      {record_id}                    → result/consume
 * 幂等：pending/recordIds 存 localStorage（key 含 token+play_id+classify+grp）
 * 默认走 mock 数据（src/mock/synthesis.js，两件藏品合成一件）；
 * 带 ?real=1 时改走上述真实接口。
 */
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Popup as VanPopup, Swipe as VanSwipe, SwipeItem as VanSwipeItem, showToast, showLoadingToast, closeToast } from 'vant'
import {
  playInfo as mockPlayInfo, selectCollection as mockSelectCollection,
  synthesizeNow as mockSynthesizeNow, recordInfo as mockRecordInfo
} from '../mock/synthesis'

const route = useRoute()
const router = useRouter()
// 默认用 mock 数据；带 ?real=1 时才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/') ? p : IMG + p) : '')
const methodMap = { 10: '销毁', 20: '保留', 30: '回收' }
const token = ref('')

const param = reactive({ play_id: '', classify: '', grp: '' })
const state = reactive({
  loading: true, refreshFailed: false, submitting: false,
  batchEnabled: false, maxBatchCount: 1, quantity: 1, quantityEdited: false,
  notice: '', pending: null, recordIds: [],
  image: '', title: '', description: '', rule_text: [], rule_hc_result: [],
  ruleShow: false, pickerShow: false, resultShow: false,
  resultInfo: { result: [], consume: [] }
})

// 目标藏品（rule_hc_result 为空时用合成结果占位）
const targetCards = computed(() => state.rule_hc_result.length
  ? state.rule_hc_result
  : [{ type: 'C', info: { name: state.title, main_image: state.image, total_num: '--' } }])
const isMultiTarget = computed(() => targetCards.value.length > 1)
const onTargetChange = () => {}
const materialImage = (rule) => {
  const c = (rule.collectionList || [])[0] || (rule.collectionInfo || [])[0] || {}
  return c.main_image || c.img || ''
}
const codesOf = (rule) => (rule.collectionList || []).map((c) => `#${c.collection_code || c.code || c.id}`).join('、')
const busy = computed(() => state.loading || state.refreshFailed || state.submitting)
const resultMulti = computed(() => state.resultInfo.result.length > 1)

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

// 幂等 key
const pendingKey = () => `synthesis-pending:${[token.value, param.play_id, param.classify, param.grp].join('|')}`
const validRecords = (arr, len) => Array.isArray(arr) && arr.length === len && arr.every((x) => /^[0-9]+$/.test(String(x)) && Number(x) > 0) && new Set(arr.map(String)).size === len

const applyRuleText = (list) => {
  state.rule_text = list
}
const loadDetail = async (silent = false) => {
  if (!param.play_id) { state.loading = false; return }
  const cur = ++loadSeq
  state.loading = true
  try {
    let o
    if (useMock.value) {
      o = mockPlayInfo
    } else {
      const r = await fetch(`${API}/synthesis/playInfo`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ ...param })
      }).then((x) => x.json())
      if (Number(r.code) !== 1 || !r.data) throw new Error('invalid')
      o = r.data
    }
    if (cur !== loadSeq) return
    // 补全每个 rule 的 collectionList
    let rules = Array.isArray(o.rule_text) ? o.rule_text : []
    if (!useMock.value) {
      rules = await Promise.all(rules.map(async (e) => {
        const need = Number(e.number) || 0
        const list = Array.isArray(e.collectionList) ? e.collectionList.filter((x) => x && x.id) : []
        if (!need || list.length >= need) return { ...e, collectionList: list.slice(0, need) }
        try {
          const r = await fetch(`${API}/synthesis/selectCollection`, { method: 'POST',
            headers: { 'Content-Type': 'application/json', token: token.value },
            body: JSON.stringify({ collection_ids: e.collection_ids })
          }).then((x) => x.json())
          const have = Array.isArray(r.data?.userHaveCollectionList) ? r.data.userHaveCollectionList : []
          for (const c of have) { if (list.length >= need) break; if (!list.some((x) => String(x.id) === String(c.id))) list.push(c) }
        } catch (e) {}
        return { ...e, collectionList: list.slice(0, need) }
      }))
    }
    if (cur !== loadSeq) return
    const isRegular = param.classify === 'regular'
    state.batchEnabled = isRegular && Number(o.batch_enabled) === 1
    const n = o.max_batch_count === '' || o.max_batch_count == null ? NaN : Number(o.max_batch_count)
    state.maxBatchCount = isRegular && Number.isInteger(n) && n >= 0 ? Math.min(state.batchEnabled ? 20 : 1, n) : (state.batchEnabled ? 0 : 1)
    if (!state.pending && !state.recordIds.length) {
      if (state.batchEnabled && !silent) state.quantityEdited = false
      const q = state.quantityEdited ? state.quantity : state.maxBatchCount
      state.quantity = Math.min(q || state.maxBatchCount, state.maxBatchCount)
      state.notice = ''
    }
    state.image = o.image || ''
    state.title = o.title || ''
    state.description = o.description || ''
    state.rule_hc_result = Array.isArray(o.rule_hc_result) ? o.rule_hc_result : []
    applyRuleText(rules)
    state.refreshFailed = false
  } catch (e) {
    if (cur !== loadSeq) return
    state.refreshFailed = true
    if (!state.pending && !state.recordIds.length) state.notice = '合成详情加载失败，请重试。'
  } finally {
    if (cur === loadSeq) state.loading = false
  }
}
let loadSeq = 0

const step = (d) => {
  if (busy.value) return
  state.quantity = Math.max(1, Math.min(state.maxBatchCount, state.quantity + d))
  state.quantityEdited = true
}

// 藏品选择器
const picker = reactive({ show: false, index: -1, requiredCount: 0, selectedIds: [], selectedItems: [], userHave: [], needBuy: [] })
watch(() => picker.show, (v) => { state.pickerShow = v })
const isSelected = (c) => picker.selectedIds.some((id) => String(id) === String(c.id))
const toggleSelect = (c) => {
  if (isSelected(c)) {
    picker.selectedIds = picker.selectedIds.filter((id) => String(id) !== String(c.id))
    picker.selectedItems = picker.selectedItems.filter((x) => String(x.id) !== String(c.id))
  } else if (picker.selectedIds.length >= picker.requiredCount) {
    showToast({ message: `最多选择${picker.requiredCount}个藏品`, icon: 'none' })
  } else {
    picker.selectedIds.push(c.id); picker.selectedItems.push(c)
  }
}
const openPicker = async (i) => {
  if (busy.value || state.quantity > 1) return
  const rule = state.rule_text[i]
  const need = Number(rule.number) || 0
  picker.index = i; picker.requiredCount = need
  picker.selectedItems = (rule.collectionList || []).filter((x) => x && x.id).slice(0, need)
  picker.selectedIds = picker.selectedItems.map((x) => x.id)
  if (useMock.value) {
    picker.userHave = mockSelectCollection.userHaveCollectionList.slice()
    picker.needBuy = mockSelectCollection.needBuyCollectionList.slice()
    picker.show = true
    return
  }
  showLoadingToast({ message: '加载中', forbidClick: true, duration: 0 })
  try {
    const r = await fetch(`${API}/synthesis/selectCollection`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ collection_ids: rule.collection_ids })
    }).then((x) => x.json())
    const d = r.data || {}
    picker.userHave = Array.isArray(d.userHaveCollectionList) ? d.userHaveCollectionList : []
    picker.needBuy = Array.isArray(d.needBuyCollectionList) ? d.needBuyCollectionList : []
    if (!picker.userHave.length && !picker.needBuy.length) return showToast({ message: '暂无可选择藏品', icon: 'none' })
    const map = new Map(picker.userHave.map((c) => [String(c.id), c]))
    const picked = picker.selectedIds.map((id) => map.get(String(id))).filter(Boolean)
    for (const c of picker.userHave) { if (picked.length >= need) break; if (!picked.some((x) => String(x.id) === String(c.id))) picked.push(c) }
    picker.selectedItems = picked.slice(0, need); picker.selectedIds = picker.selectedItems.map((x) => x.id)
    emitChange(); picker.show = true
  } catch (e) { picker.userHave = []; picker.needBuy = [] }
  finally { closeToast() }
}
const confirmPicker = () => {
  if (picker.selectedIds.length !== picker.requiredCount) return
  emitChange(); picker.show = false
}
const emitChange = () => {
  state.rule_text = state.rule_text.map((r, i) => i === picker.index ? { ...r, collectionList: picker.selectedItems.slice() } : r)
}
const goBuy = (c) => router.push({ path: '/pages/market/list/index', query: { id: String(c.id), model: '2' } })

// 提交前置校验（源码 computed disabled）
const submitDisabled = computed(() => {
  if (state.loading || state.submitting || state.resultShow) return true
  if (state.pending || state.recordIds.length || state.refreshFailed) return false
  if (state.quantity < 1 || state.quantity > state.maxBatchCount) return true
  if (!state.rule_text.length) return true
  if (state.quantity > 1) return !state.batchEnabled
  const ids = state.rule_text.flatMap((r) => String(r.collectionList ? r.collectionList.map((c) => c.id).join(',') : r.user_collection_ids || '').split(',').filter(Boolean))
  return new Set(ids.map(String)).size !== ids.length || state.rule_text.some((r) => {
    const sel = (r.collectionList || []).filter((c) => c && c.id)
    return !sel.length || sel.length !== Number(r.number)
  })
})
const buttonText = computed(() => state.submitting ? '处理中…'
  : state.recordIds.length ? '查询合成结果'
  : state.pending ? '重试本次合成'
  : state.refreshFailed ? '重新加载'
  : state.maxBatchCount === 0 ? '暂无可合成次数'
  : state.quantity > 1 ? `批量合成（${state.quantity}次）` : '立即合成')

// 合成 + 查结果 + 幂等
const submit = async () => {
  if (submitDisabled.value) return
  if (state.refreshFailed && !state.pending && !state.recordIds.length) { loadDetail(); return }
  state.submitting = true
  try {
    if (state.recordIds.length) { await fetchResult(); return }
    let req = state.pending
    const key = pendingKey()
    if (!req) {
      req = { ...param }
      if (state.quantity === 1) req.user_json = state.rule_text.map((r) => ({ rule_id: r.rule_id, collection_ids: r.collection_ids, number: r.number, user_collection_ids: (r.collectionList || []).map((c) => c.id).join(',') }))
      if (state.batchEnabled) {
        req.quantity = state.quantity
        req.request_id = ['syn', Date.now().toString(36), Math.random().toString(36).slice(2), Math.random().toString(36).slice(2)].join('_')
        localStorage.setItem(key, JSON.stringify({ request: req }))
        state.pending = req
      }
    }
    let records
    if (useMock.value) {
      records = state.quantity > 1
        ? { code: 1, data: { records: Array.from({ length: state.quantity }, (_, i) => ({ recordId: String(8001 + i) })) } }
        : mockSynthesizeNow
    } else {
      records = await fetch(`${API}/synthesis/synthesizeNow`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ ...req })
      }).then((x) => x.json())
    }
    if (Number(records.code) !== 1) throw { code: records.code }
    const n = req.quantity || 1
    const ids = n > 1 && Array.isArray(records.data?.records) ? records.data.records.map((r) => r?.recordId) : [records.data?.recordId]
    if (!validRecords(ids, n)) throw new Error('invalid records')
    state.recordIds = ids
    if (state.pending) { try { localStorage.setItem(key, JSON.stringify({ request: req, recordIds: ids })) } catch (e) {} }
    await fetchResult()
  } catch (e) {
    if (Number(e?.code) === 0) {
      localStorage.removeItem(pendingKey()); state.pending = null; loadDetail(true)
    } else {
      state.notice = state.pending ? '本次结果尚未确认，重试会沿用原请求。' : '未取得合成结果，请先核对资产后再操作。'
    }
  } finally { state.submitting = false }
}
const onSubmit = () => { if (state.submitting) return; submit() }

const fetchResult = async () => {
  try {
    const all = await Promise.all(state.recordIds.map(async (id) => {
      if (useMock.value) {
        return mockRecordInfo
      }
      const r = await fetch(`${API}/synthesis/recordInfo`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ record_id: id })
      }).then((x) => x.json())
      if (Number(r.code) !== 1 || !Array.isArray(r.data?.result) || !r.data.result.length) throw new Error('no result')
      return r.data
    }))
    state.resultInfo = { result: all.flatMap((x) => x.result), consume: all.flatMap((x) => Array.isArray(x.consume) ? x.consume : []) }
    state.notice = ''; state.resultShow = true
  } catch (e) { state.notice = '结果尚未加载，请重新查询；不会再次合成。' }
}
const onResultDone = () => {
  localStorage.removeItem(pendingKey())
  state.pending = null; state.resultShow = false; state.recordIds = []
  loadDetail(true)
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/synthesis/index')
}
watch(() => [route.query.play_id, route.query.classify, route.query.grp], () => init(), { immediate: false })

function init() {
  param.play_id = String(route.query.play_id || '')
  param.classify = String(route.query.classify || 'regular')
  param.grp = String(route.query.grp || '')
  // 恢复 pending / recordIds
  state.pending = null; state.recordIds = []
  try {
    const saved = JSON.parse(localStorage.getItem(pendingKey()) || 'null')
    if (saved?.request?.request_id && Number.isInteger(saved.request.quantity) && saved.request.quantity >= 1 && saved.request.quantity <= 20) {
      state.pending = saved.request; state.quantity = saved.request.quantity
      if (validRecords(saved.recordIds, saved.request.quantity)) { state.recordIds = saved.recordIds; state.notice = '有一笔合成结果待查看。' }
      else state.notice = '上次合成结果尚未确认，重试会沿用原请求。'
    }
  } catch (e) {}
  loadDetail()
}

onMounted(async () => { await ensureToken(); init() })
</script>

<style scoped>
.scheme-page{min-height:100vh;background:#fff}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;
  align-items:center;justify-content:space-between;padding:0 .9375rem 0 .9375rem;background:#fff;border-bottom:.03125rem solid rgba(0,0,0,.04)}
.xh-navbar-inner__left{display:flex;align-items:center}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.nav-title{color:#1e2630;font-family:semibold,sans-serif;font-size:1rem;font-weight:600}
.xh-navbar-placeholder{height:2.75rem;flex-shrink:0}
.page-loading{padding-top:40vh;text-align:center;color:#999;font-size:.875rem}

.scheme-detail{box-sizing:border-box;min-height:100%;padding-top:.1875rem;padding-bottom:6rem;background:#fff}
.target-cards{width:23.4375rem;height:13.375rem}
.target-cards--multiple{height:12.125rem}
.target-cards__item{box-sizing:border-box}
.target-cards--multiple .target-cards__item{padding-right:.75rem}
.target-card{position:relative;box-sizing:border-box;width:100%;height:13.375rem;padding:.875rem;overflow:hidden;background:#fff;border:.0625rem solid rgb(236,236,236);border-radius:.625rem}
.target-card__header{display:flex;height:1.375rem;align-items:center}
.target-card__label{color:#000;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.375rem}
.target-card__page{margin-left:.3125rem;color:#000;font-family:semibold,sans-serif;font-size:.75rem;font-weight:600;line-height:1.0625rem}
.target-card__brand{position:absolute;top:1.1875rem;right:.875rem;display:block;width:2rem;height:.875rem}
.target-card__body{display:flex}
.target-card__image{width:9.5625rem;height:9.75rem;flex-shrink:0;display:block;object-fit:cover;border-radius:.9375rem}
.target-card__currency{width:9.5625rem;height:9.75rem;flex-shrink:0;display:flex;align-items:center;justify-content:center;gap:.375rem;flex-direction:column}
.currency-icon{width:5.5rem;height:5.5rem}
.target-card__currency text{color:#0e0e0f;font-family:ttf-HYX,serif;font-size:1rem;line-height:1.375rem}
.target-card__info{position:relative;min-width:0;height:9.75rem;margin-left:.75rem;flex:1}
.target-card__name{position:absolute;top:0;left:0;width:100%;overflow:hidden;color:#0e0e0f;font-family:semibold,sans-serif;font-size:1.125rem;font-weight:600;line-height:1.1875rem;text-overflow:ellipsis;white-space:nowrap}
.target-card__issue-label{position:absolute;top:4.25rem;left:0;color:#0e0e0f;font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:1.1875rem}
.target-card__issue-value{position:absolute;top:4.875rem;left:0;display:flex;height:2.5rem;align-items:flex-end}
.target-card__issue-number{max-width:6.25rem;overflow:hidden;color:#184aef;font-family:ttf-HYX,serif;font-size:1.625rem;font-weight:105;line-height:2.25rem;text-overflow:ellipsis;white-space:nowrap}
.target-card__issue-unit{margin:0 0 .375rem;color:#0e0e0f;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.125rem}
.target-card__barcode{position:absolute;right:0;bottom:.0625rem;display:block;width:4.625rem;height:1.125rem}
.target-cards--multiple .target-card{height:12.125rem}
.target-cards--multiple .target-card__image,.target-cards--multiple .target-card__currency{width:8.25rem}

.scheme-transition{position:relative;height:4.875rem}
.scheme-transition__connector{position:absolute;top:-.3125rem;left:11.25rem;display:block;width:1rem;height:3.5625rem}
.scheme-transition__keychain{position:absolute;top:-.5rem;right:.875rem;display:block;width:7.6875rem;height:4.5rem}
.materials-heading{position:absolute;bottom:0;left:0;display:flex;box-sizing:border-box;width:100%;height:1.5625rem;align-items:center;padding-right:.875rem}
.materials-heading__corner{box-sizing:border-box;width:1.25rem;height:1.25rem;margin-left:1.1875rem;margin-right:-.625rem;background:#fff;border-top:.0625rem solid rgb(24,74,239);border-left:.0625rem solid rgb(24,74,239);border-radius:.625rem 0 0;flex-shrink:0;transform:translateY(.59375rem)}
.materials-heading__line{height:.0625rem;background:#184aef;flex:1}
.materials-heading__line--left{position:relative;flex:0 0 7.4375rem}
.materials-heading__title{width:3.75rem;margin:0 .625rem;color:#000;font-family:ttf-HYX,serif;font-size:1rem;font-weight:105;line-height:1.375rem;text-align:center;white-space:nowrap}

.materials-list{position:relative;box-sizing:border-box;padding:0 .875rem 1.75rem 2rem}
.materials-list__line{position:absolute;top:-.15625rem;bottom:2.125rem;left:1.1875rem;width:.0625rem;background:#184aef}
.materials-list__empty{padding:1.5rem 0;color:rgba(30,38,48,.5);font-family:regular,sans-serif;font-size:.75rem;line-height:1.0625rem;text-align:center}
.material-item{position:relative;width:100%;margin-bottom:.625rem}
.material-item:last-of-type{margin-bottom:0}
.material-item__dot{position:absolute;top:2.125rem;left:-1.125rem;box-sizing:border-box;width:.625rem;height:.625rem;background:#fff;border:.125rem solid rgb(24,74,239);border-radius:50%;z-index:1}
.material-item__card{display:flex;box-sizing:border-box;width:100%;height:4.25rem;align-items:center;padding:.375rem;background:#fff;border:.0625rem solid rgb(242,242,242);border-radius:.5rem;cursor:pointer}
.material-item__image{display:block;width:3.5rem;height:3.5rem;flex-shrink:0;border-radius:.375rem;object-fit:cover}
.material-item__info{min-width:0;margin-left:.5rem;flex:1}
.material-item__name,.material-item__codes{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.material-item__name{color:#1e2630;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem}
.material-item__codes{margin-top:.5rem;color:rgba(30,38,48,.5);font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.0625rem}
.material-item__action{display:flex;width:4.375rem;height:2rem;align-items:center;justify-content:center;margin-left:.5rem;color:#fff;font-family:semibold,sans-serif;font-size:.75rem;font-weight:600;line-height:1.0625rem;background:#184aef;border-radius:1rem}
.material-item__action--selected{color:#000;background:#fff;border:.0625rem solid rgb(0,0,0)}

/* 底部操作栏 */
.scheme-footer{position:fixed;z-index:900;bottom:0;left:0;display:flex;box-sizing:border-box;width:23.4375rem;flex-direction:column;gap:.375rem;padding:.5625rem 1rem calc(.5625rem + env(safe-area-inset-bottom));background:#fff;border-top:.0625rem solid rgb(230,236,243)}
.batch-controls{display:flex;flex-direction:column;gap:.25rem}
.batch-controls__row,.batch-controls__stepper{display:flex;align-items:center;justify-content:space-between}
.batch-controls__title{color:#111;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem}
.batch-controls__hint{color:rgba(30,38,48,.7);font-family:regular,sans-serif;font-size:.75rem;line-height:1.0625rem}
.batch-controls__stepper{gap:.375rem}
.batch-controls__stepper text{min-width:1.5rem;text-align:center;color:#111;font-family:semibold,sans-serif;font-size:.875rem}
.batch-controls__stepper button{width:2.25rem;height:2.25rem;margin:0;padding:0;color:#184aef;font-size:1.125rem;line-height:2.25rem;background:#eef1f8;border:0;border-radius:.375rem}
.batch-controls__stepper button:disabled{color:rgba(30,38,48,.4)}
.scheme-footer__button{display:flex;width:21.4375rem;height:3.25rem;min-height:3.25rem;align-items:center;justify-content:center;margin:0;padding:0;border-radius:0;line-height:3.25rem;
  background:url(/img/buttons/primary-action-bg.png) center/100% 100% no-repeat;cursor:pointer}
.scheme-footer__button.disabled{background:url(/img/buttons/disabled-action-bg.png) center/100% 100% no-repeat}
.scheme-footer__text{color:#fff;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1rem}

/* 藏品选择器 */
.collection-picker{position:relative;display:flex;box-sizing:border-box;width:23.4375rem;height:calc(100vh - 16rem);max-height:calc(100vh - 16rem);flex-direction:column;padding:.875rem 1rem 0;background:#fff;border-radius:1rem 1rem 0 0}
.collection-picker__header{position:relative;height:2.25rem;flex-shrink:0}
.collection-picker__title{color:#000;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:1.375rem}
.collection-picker__close{position:absolute;top:0;right:0;display:block;width:.8125rem;height:.8125rem;cursor:pointer}
.collection-picker__list{box-sizing:border-box;height:0;min-height:0;margin-top:.875rem;padding-bottom:.875rem;flex:1 1 0;overflow-y:auto}
.collection-picker__item{display:flex;box-sizing:border-box;width:100%;height:3.3125rem;align-items:flex-start;padding-bottom:.4375rem;margin-bottom:.875rem;border-bottom:.03125rem solid rgb(227,227,227);cursor:pointer}
.collection-picker__image{display:block;width:2.875rem;height:2.875rem;flex-shrink:0;border-radius:.375rem;object-fit:cover}
.collection-picker__info{min-width:0;margin-left:.5rem;padding-top:.25rem;flex:1}
.collection-picker__code{overflow:hidden;color:#1e2630;font-family:regular,sans-serif;font-size:.8125rem;font-weight:400;line-height:1.125rem;text-overflow:ellipsis;white-space:nowrap}
.collection-picker__meta{margin-top:.3125rem;overflow:hidden;color:rgba(30,38,48,.5);font-family:regular,sans-serif;font-size:.625rem;font-weight:400;line-height:.875rem;text-overflow:ellipsis;white-space:nowrap}
.collection-picker__checkbox{display:block;width:1.25rem;height:1.25rem;margin-top:.8125rem;flex-shrink:0;margin-right:.0625rem}
.collection-picker__empty{padding:2.5rem 0;color:rgba(30,38,48,.5);font-family:regular,sans-serif;font-size:.75rem;line-height:1.0625rem;text-align:center}
.collection-picker__footer{position:relative;display:flex;box-sizing:border-box;width:23.4375rem;align-items:flex-start;justify-content:space-between;margin-left:-1rem;padding:.5rem .625rem .5rem .875rem;flex-shrink:0;background:#fff}
.collection-picker__selected{padding-top:.9375rem;color:#14151a;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.1875rem}
.collection-picker__selected text{color:#184aef}
.collection-picker__confirm-button{display:flex;width:10.6875rem;height:3.25rem;min-height:3.25rem;align-items:center;justify-content:center;padding:0;color:#fff;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:3.25rem;background:#184aef;border-radius:0;cursor:pointer}
.collection-picker__confirm-button.disabled{background:#c8c9cc}

/* 合成结果弹窗 */
.synthesis-result{display:flex;width:21.4375rem;flex-direction:column;overflow:hidden;background:#004cff;border-radius:.625rem .625rem .5rem .5rem;box-shadow:0 .3125rem .625rem .0625rem rgba(0,0,0,.05)}
.synthesis-result__hero{position:relative;height:4.9375rem;flex-shrink:0}
.synthesis-result__logo{position:absolute;top:1.0625rem;left:1.375rem;display:block;width:8.8125rem;height:.875rem}
.synthesis-result__title{position:absolute;top:2.15625rem;left:1.375rem;color:#fff;font-family:ttf-HYX,serif;font-size:1.5rem;font-weight:105;line-height:2.125rem}
.synthesis-result__character{position:absolute;top:.3125rem;right:1.0625rem;display:block;width:4rem;height:4.125rem}
.synthesis-result__scroll{max-height:calc(100vh - 5.9375rem);background:#fff;border-radius:.5rem;flex-shrink:0;overflow-y:auto}
.synthesis-result__swiper--multiple{--swiper-margin:1px}
.synthesis-result__collection{position:relative;width:100%;height:19rem}
.synthesis-result__image{position:absolute;top:0;left:50%;display:block;width:13.8125rem;height:14.0625rem;border-radius:.5rem;transform:translateX(-50%);object-fit:cover}
.synthesis-result__swiper--multiple .synthesis-result__image{top:1.375rem;width:11.1875rem;height:11.3125rem}
.synthesis-result__name{position:absolute;top:14.5625rem;left:0;width:100%;overflow:hidden;color:#111;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;line-height:1.25rem;text-align:center;text-overflow:ellipsis;white-space:nowrap}
.synthesis-result__swiper--multiple .synthesis-result__name{top:13.3125rem}
.synthesis-result__number-label{position:absolute;top:16.25rem;left:0;width:100%;color:rgba(0,0,0,.5);font-family:regular,sans-serif;font-size:.75rem;font-weight:400;line-height:1.125rem;text-align:center}
.synthesis-result__swiper--multiple .synthesis-result__number-label{top:15rem}
.synthesis-result__number{position:absolute;top:17.3125rem;left:0;width:100%;overflow:hidden;color:#0e0e0f;font-family:ttf-HYX,serif;font-size:1.125rem;font-weight:105;line-height:1.5625rem;text-align:center;text-overflow:ellipsis;white-space:nowrap}
.synthesis-result__swiper--multiple .synthesis-result__number{top:16.0625rem}
.synthesis-result__complete{display:flex;width:18.9375rem;height:3.375rem;align-items:center;justify-content:center;margin:.6875rem auto 0;color:#fff;font-family:semibold,sans-serif;font-size:1rem;font-weight:600;line-height:3.375rem;background:url(/img/buttons/synthesis-result-bg.png) center/100% 100% no-repeat;cursor:pointer}
.synthesis-result__materials{margin-top:.9375rem;padding:0 .625rem;background:#eef1f8;border-radius:.5rem}
.synthesis-result__material{display:flex;min-height:2.5625rem;box-sizing:border-box;align-items:center;justify-content:space-between;gap:.5rem;padding:.375rem 0;color:#1e2630;font-family:regular,sans-serif;font-size:.6875rem;font-weight:400;line-height:1rem}
.synthesis-result__material+.synthesis-result__material{border-top:.03125rem dashed rgba(0,0,0,.05)}
.synthesis-result__material-label{color:rgba(30,38,48,.5);flex-shrink:0}
.synthesis-result__material-detail{min-width:0;text-align:right;overflow-wrap:anywhere}

/* 合成规则弹窗 */
.rule-popup{box-sizing:border-box;width:21.5625rem;padding:1rem;background:#fff;border-radius:.5625rem}
.rule-popup__title{color:#1e2630;font-family:semibold,sans-serif;font-size:1.125rem;font-weight:600;line-height:1.5625rem;text-align:center}
.rule-popup__content{min-height:9.375rem;max-height:18.75rem;margin-top:1.5rem;overflow-y:auto;color:#1e2630;font-family:regular,sans-serif;font-size:.875rem;line-height:1.5rem}
</style>
