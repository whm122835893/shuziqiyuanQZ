<template>
  <div class="success-page">
    <!-- 顶部导航（源码 Al：back-btn，transparent bg） -->
    <div class="xh-navbar-inner">
      <div class="xh-navbar-inner__left">
        <img class="back-btn" src="/img/icon/back-btn.png" alt="返回" @click="onBack">
      </div>
    </div>

    <div v-if="loading" class="page-loading">加载中…</div>
    <div v-else class="page-content">
      <!-- 成功标题 -->
      <div class="success-title">
        <img class="success-img" src="/img/synthesis/success.png" alt="">
        <div class="success-h1">合成成功</div>
        <div class="success-tip">您可以到 我的 - 我的资产 中查看藏品</div>
      </div>

      <!-- 合成结果 swiper -->
      <div class="result-swiper">
        <van-swipe :show-indicators="true" indicator-color="#184aef" :autoplay="0" :loop="false">
          <van-swipe-item v-for="r in info.result" :key="r.id">
            <div class="result-card">
              <img class="result-card__img" :src="imgUrl(r.main_image)" alt="">
              <div class="result-card__info">
                <div class="result-card__name">{{ r.name }}</div>
                <div class="result-card__divider"></div>
                <div class="result-card__num-label">编号</div>
                <div class="result-card__num">#{{ r.user_collection_code }}</div>
              </div>
            </div>
          </van-swipe-item>
        </van-swipe>
      </div>

      <!-- 销毁详情 -->
      <div class="detail-section">
        <div class="detail-title">本次合成销毁详情如下：</div>
        <div class="detail-list">
          <div v-for="(c, i) in info.consume" :key="i" class="detail-item">
            <span class="item-left">材料{{ i + 1 }}</span>
            <span class="item-right">
              <span class="status-text">{{ methodMap[c.method] }}-</span>
              <span class="item-desc">{{ c.name }}X{{ c.number }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部确认 -->
    <div v-if="!loading" class="footer-bar">
      <div class="confirm-btn" @click="onBack">确认</div>
    </div>
  </div>
</template>

<script setup>
import { API_BASE, IMG_BASE } from '../config'
/**
 * 合成成功 · pages/synthesis/successPage（组件 Ci，scope data-v-61dfc92e）
 * 真实接口：POST /synthesis/recordInfo {record_id} → data{result[],consume[]}
 * 入口参数：recordId（route.query.recordId / record_id）
 * 默认走 mock 数据（src/mock/synthesis.js）；带 ?real=1 时改走真实接口。
 */
import { reactive, ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Swipe as VanSwipe, SwipeItem as VanSwipeItem } from 'vant'
import { recordInfo as mockRecordInfo } from '../mock/synthesis'

const route = useRoute()
const router = useRouter()
// 默认用 mock 数据；带 ?real=1 时才走真实接口
const useMock = computed(() => route.query.real !== '1')
const API = API_BASE
const IMG = IMG_BASE
const imgUrl = (p) => (p ? (String(p).startsWith('http') || String(p).startsWith('/') ? p : IMG + p) : '')
const methodMap = { 10: '销毁', 20: '保留', 30: '回收' }
const token = ref('')

const loading = ref(true)
const info = reactive({ image: '', result: [], consume: [] })

const ensureToken = async () => {
  try {
    const r = await fetch(`${API}/user/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '17587881293', password: 'whm981004' }) }).then((x) => x.json())
    token.value = r.data?.userinfo?.token || ''
  } catch (e) {}
}

const load = async () => {
  const recordId = String(route.query.recordId || route.query.record_id || '')
  try {
    let data
    if (useMock.value) {
      data = mockRecordInfo
    } else {
      const r = await fetch(`${API}/synthesis/recordInfo`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', token: token.value },
        body: JSON.stringify({ record_id: recordId })
      }).then((x) => x.json())
      data = r.data || {}
    }
    info.result = Array.isArray(data.result) ? data.result : []
    info.consume = Array.isArray(data.consume) ? data.consume : []
  } catch (e) {
    info.result = []; info.consume = []
  } finally { loading.value = false }
}

const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.replace('/pages/tabbar/user/index')
}

onMounted(async () => { await ensureToken(); load() })
</script>

<style scoped>
.success-page{min-height:100vh;background:#fff}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.75rem}
.xh-navbar-inner__left{height:2.75rem;flex:1;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
.back-btn{width:1rem;height:1rem;margin-right:.375rem;cursor:pointer}
.page-loading{padding-top:40vh;text-align:center;color:#999;font-size:.875rem}

.page-content{padding:2.1875rem 1rem 1.25rem;display:flex;flex-direction:column;align-items:center}
.success-title{margin-top:.625rem;display:flex;flex-direction:column;align-items:center}
.success-img{width:7.375rem}
.success-h1{margin-top:1.375rem;color:#1e2630;font-family:ttf-HYX,serif;font-size:1.5rem;font-weight:400}
.success-tip{margin-top:.6875rem;color:rgba(30,38,48,.3);font-family:regular,sans-serif;font-size:.6875rem;font-weight:400}

.result-swiper{width:100%;height:7.5rem;margin-top:1.375rem}
.result-card{display:flex;box-sizing:border-box;width:21rem;height:5.75rem;padding:.5rem;background-image:url(/img/synthesis/list-header-bg.png);background-size:100% auto;background-repeat:no-repeat;background-position:bottom center;background-color:#f5f8fb;border-radius:.5rem}
.result-card__img{width:5.75rem;height:5.75rem;box-sizing:border-box;border-radius:.25rem;flex-shrink:0;object-fit:cover}
.result-card__info{display:flex;flex-direction:column;justify-content:space-between;flex:1;height:100%;margin-left:.5rem;min-width:0}
.result-card__name{color:#111;font-family:semibold,sans-serif;font-size:.875rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.result-card__divider{width:100%;height:.0625rem;background:rgba(0,0,0,.05)}
.result-card__num-label{color:rgba(0,0,0,.3);font-family:regular,sans-serif;font-size:.75rem}
.result-card__num{color:#0e0e0f;font-family:ttf-HYX,serif;font-size:1.125rem;font-weight:600;margin-top:.25rem;line-height:1.25}

.detail-section{margin-top:1.5rem;width:100%}
.detail-title{font-size:.75rem;color:rgba(30,38,48,.4);margin-bottom:.5rem;font-weight:400;text-align:center}
.detail-list{border-radius:.375rem;padding:0 .75rem;background:#f5f8fb}
.detail-item{display:flex;align-items:center;justify-content:space-between;padding:.75rem 0;border-bottom:.03125rem solid rgba(0,0,0,.05);font-size:.8125rem}
.detail-item:last-child{border-bottom:none}
.item-left{color:#999}
.item-right{font-size:.75rem}
.status-text{color:rgba(30,38,48,.3)}
.item-desc{color:rgba(30,38,48,.5)}

.footer-bar{padding:.625rem 1rem 1.25rem}
.confirm-btn{width:100%;height:3.25rem;line-height:3.25rem;text-align:center;background:#c61302;color:#fff;font-size:1rem;border-radius:.5rem;cursor:pointer}
</style>
