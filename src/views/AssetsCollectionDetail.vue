<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 资产 · 藏品详情
 * 源码 pages/assets/detail/collection/index（组件 Fo，scope data-v-54527499）
 * query：{id}（user_collection 明细id）
 * 真实接口：POST /user_collection/user_collection/detail/ids/{id}
 * 底部按钮按 Lo 状态：上链中(user_hash空) / 暂未开启寄售(weither_resale=1) / 寄售 / 寄售中(is_lock→锁定中 / 否则取消寄售)
 * 取消寄售 → POST /market/market/changeMarketGoods {id: market_goods_id}
 */
import { ref, computed, onMounted } from 'vue'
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
const info = ref(null)
const loading = ref(true)
const showCancelConfirm = ref(false)

const COLLECTING = 1, RESALEING = 2
const action = computed(() => {
  const it = info.value
  if (!it) return null
  if (it.status !== COLLECTING) {
    if (it.status === RESALEING) {
      if (it.product?.is_lock) return { type: 'disabled', text: '锁定中', disabled: true }
      return { type: 'primary', text: '取消寄售', disabled: false, fn: () => { showCancelConfirm.value = true } }
    }
    return null
  }
  if (!it.user_hash) return { type: 'disabled', text: '上链中', disabled: true }
  if (it.product?.weither_resale == 1) return { type: 'disabled', text: '暂未开启寄售', disabled: true }
  return { type: 'primary', text: '寄售', disabled: false, fn: () => router.push({ path: '/pages/assets/sell/index', query: { id: String(id) } }) }
})

const ensureToken = async () => {
  if (useMock.value) return
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}
const load = async () => {
  if (!id) { showToast({ message: '参数错误', icon: 'none' }); setTimeout(() => router.back(), 1500); return }
  loading.value = true
  try {
    const r = await fetch(`${API}/user_collection/user_collection/detail/ids/${id}`, { method: 'POST', headers: { token: token.value } }).then((x) => x.json())
    if (r.code === 1 && r.data) info.value = r.data
    else showToast({ message: r.msg || '加载失败', icon: 'none' })
  } catch (e) { showToast({ message: '加载失败', icon: 'none' }) }
  finally { loading.value = false }
}
const cancelResale = async () => {
  const gid = info.value?.market_goods?.id || info.value?.market_goods_id
  if (!gid) { showToast({ message: '缺少寄售单号', icon: 'none' }); return }
  showToast({ message: '取消中', icon: 'none' })
  try {
    await fetch(`${API}/market/market/changeMarketGoods`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', token: token.value }, body: JSON.stringify({ id: gid }) }).then((x) => x.json())
    showToast({ message: '取消成功', icon: 'none' })
    showCancelConfirm.value = false
    await load()
  } catch (e) {}
}
onMounted(async () => { await ensureToken(); load() })
</script>

<template>
  <div class="acd-page">
    <div class="acd-navbar"><img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="router.back()"><img class="acd-navbar__logo" src="/img/product/collection-detail-header-logo.png" alt=""></div>

    <template v-if="info">
      <div class="collection-detail-show">
        <img class="collection-detail-show__image" :src="imgUrl(info.product?.main_image || info.product?.listimg)" alt="">
        <div class="collection-detail-show__name-row"><div class="collection-detail-show__name">{{ info.product?.name }}</div><img class="collection-detail-show__barcode" src="/img/product/collection-detail-barcode.png" alt=""></div>
        <div class="collection-detail-show__series">{{ info.product?.series?.name || info.product?.series_name || '藏品系列' }}</div>
        <div class="collection-detail-code"><span class="acd-code-label">编号</span><span class="acd-code-value"> #{{ info.collection_code }}/{{ info.product?.total_num }}</span></div>
        <div class="collection-detail-show__publisher">
          <img class="collection-detail-show__avatar" :src="imgUrl(info.user?.avatar)" alt="">
          <div class="collection-detail-show__publisher-copy"><div>持有人</div><div class="collection-detail-show__publisher-name">{{ info.user?.nickname || '-' }}</div></div>
          <img class="collection-detail-show__watermark" src="/img/product/watermark.png" alt="">
        </div>
      </div>

      <div class="collection-detail-info">
        <div class="w-ino-card"><div class="w-ino-card__title"><span>藏品</span><span>故事</span></div><div class="w-ino-card__content" v-html="info.product?.introduce_image"></div></div>
        <div class="w-ino-card"><div class="w-ino-card__title"><span>藏品</span><span>须知</span></div><div class="w-ino-card__content" v-html="info.product?.purchase_information"></div></div>
      </div>
    </template>
    <div v-if="!loading && !info" class="empty"><img src="/img/common/empty.png" alt=""><div>暂无数据</div></div>

    <div v-if="action" class="acd-action">
      <button :class="['acd-action__btn', action.type]" :disabled="action.disabled" @click="action.fn && action.fn()">{{ action.text }}</button>
    </div>

    <div v-if="showCancelConfirm" class="modal-mask" @click.self="showCancelConfirm = false">
      <div class="modal">
        <div class="modal__title">提示</div>
        <div class="modal__content">确定取消该次寄售吗？</div>
        <div class="modal__btns"><button @click="showCancelConfirm = false">取消</button><button class="primary" @click="cancelResale">确定</button></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.acd-page { min-height: 100vh; background: #fff; padding-bottom: calc(5rem + env(safe-area-inset-bottom)); }
.acd-navbar { display: flex; align-items: center; justify-content: space-between; height: 2.75rem; padding: .375rem .9375rem; box-sizing: border-box; }
.back-btn { width: 1rem; height: 1rem; }
.acd-navbar__logo { width: 6.5rem; height: 2rem; }
.collection-detail-show { margin: .625rem 1.75rem 0; }
.collection-detail-show__image { width: 100%; height: 20.25rem; object-fit: cover; border-radius: .5rem; }
.collection-detail-show__name-row { display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; }
.collection-detail-show__name { font-family: ttf-HYX, sans-serif; font-size: 1.25rem; color: #1a1a1a; }
.collection-detail-show__barcode { width: 4rem; height: 1.25rem; }
.collection-detail-show__series { margin-top: .25rem; font-family: ttf-HYX, sans-serif; font-weight: 600; font-size: .875rem; color: #8e8e8e; }
.collection-detail-code { display: flex; align-items: baseline; margin-top: .6875rem; padding: .625rem 0 .5rem; border-top: .0625rem solid #ececec; }
.acd-code-label { font-size: .625rem; color: #0e0e0f; }
.acd-code-value { font-family: ttf-HYX, sans-serif; font-size: 1.375rem; color: #0e0e0f; }
.collection-detail-show__publisher { display: flex; align-items: center; margin-top: .875rem; padding: .75rem; border-radius: .5rem; background: #f8f8f8; }
.collection-detail-show__avatar { width: 2.5rem; height: 2.5rem; border-radius: 50%; }
.collection-detail-show__publisher-copy { margin-left: .625rem; font-size: .75rem; color: #999; }
.collection-detail-show__publisher-name { margin-top: .125rem; font-size: .875rem; color: #1a1a1a; }
.collection-detail-show__watermark { width: 3.5rem; height: 1.5rem; margin-left: auto; }
.collection-detail-info { margin: .875rem 1rem 0; }
.w-ino-card { margin-bottom: .75rem; }
.w-ino-card__title { font-family: ttf-HYX, sans-serif; font-size: 1.125rem; color: #000; }
.w-ino-card__content { margin-top: .5rem; border-radius: .5rem; overflow: hidden; font-size: .8125rem; color: #333; }
.w-ino-card__content :deep(img) { max-width: 100%; height: auto; display: block; }
.acd-action { position: fixed; bottom: 0; left: 0; width: 100vw; padding: .75rem 1rem calc(.75rem + env(safe-area-inset-bottom)); box-sizing: border-box; background: #fff; border-top: .0625rem solid #f0f0f0; }
.acd-action__btn { width: 100%; height: 2.75rem; border: 0; border-radius: .5rem; font-family: semibold, sans-serif; font-weight: 600; font-size: 1rem; }
.acd-action__btn.primary { color: #fff; background: url(/img/product/primary-action-bg.png) 0 0/100% 100% no-repeat; }
.acd-action__btn.disabled { color: #999; background: url(/img/buttons/disabled-action-bg.png) 0 0/100% 100% no-repeat; }
.empty { display: flex; flex-direction: column; align-items: center; padding-top: 8rem; color: #999; font-size: .75rem; }
.empty img { width: 5.375rem; height: 6.4375rem; }
.modal-mask { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.5); }
.modal { width: 18.75rem; background: #fff; border-radius: .75rem; overflow: hidden; }
.modal__title { padding: 1.25rem 1rem .25rem; font-family: semibold, sans-serif; font-size: .9375rem; font-weight: 600; text-align: center; }
.modal__content { padding: 1rem; font-size: .8125rem; color: #666; text-align: center; }
.modal__btns { display: flex; border-top: .0625rem solid #eee; }
.modal__btns button { flex: 1; padding: .875rem 0; background: none; font-size: .875rem; color: #666; }
.modal__btns button.primary { color: #184aef; border-left: .0625rem solid #eee; }
</style>
