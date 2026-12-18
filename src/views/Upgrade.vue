<template>
  <div class="upgrade-page">
    <!-- 品牌 -->
    <div class="brand">
      <img class="brand__logo" src="/logo.png" alt="数字起源">
      <span class="brand__name">数字起源</span>
    </div>

    <!-- 更新状态 -->
    <div class="upgrade-status">
      <span class="upgrade-status__title">{{ statusText }}</span>
      <span class="upgrade-status__description">请保持网络连接，更新完成后即可继续使用</span>
    </div>

    <!-- 进度面板 -->
    <div class="progress-panel">
      <div class="progress-panel__header">
        <span class="progress-panel__label">更新进度</span>
        <span class="progress-panel__value">{{ progress }}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-inner" :style="{ width: progress + '%' }"></div>
      </div>
    </div>

    <!-- 版本说明 -->
    <div class="release-notes">
      <span class="release-notes__title">版本说明</span>
      <div class="release-notes__content" v-html="versionDesc"></div>
    </div>

    <span class="upgrade-page__hint">更新过程中请勿关闭应用</span>

    <!-- 重启弹窗（原生） -->
    <div class="mask" v-if="showRestart">
      <div class="tip-popup">
        <div class="tip-popup__title">安装完成</div>
        <div class="tip-popup__content">安装完成后需重启生效</div>
        <button class="tip-popup__confirm" @click="onRestart">立即重启</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const progress = ref(0)
const downloading = ref(true)
const showRestart = ref(false)
const statusText = computed(() => downloading.value ? '正在下载更新' : progress.value === 100 ? '下载完成' : '正在准备更新')

const versionDesc = `
  <p style="color:#667085;font-size:14px;line-height:22px;">V2.4.0 版本更新</p>
  <p style="color:#667085;font-size:14px;line-height:22px;">1. 优化了藏品详情展示与开包动画体验；</p>
  <p style="color:#667085;font-size:14px;line-height:22px;">2. 新增团队权益等级与寄售孵化功能；</p>
  <p style="color:#667085;font-size:14px;line-height:22px;">3. 修复若干已知问题，提升系统稳定性。</p>
`

let timer = null
onMounted(() => {
  // H5 环境无原生升级能力，模拟下载进度用于视觉核验
  timer = setInterval(() => {
    if (progress.value < 100) {
      progress.value = Math.min(100, progress.value + Math.ceil(Math.random() * 6))
      if (progress.value === 100) {
        downloading.value = false
        showRestart.value = true
        clearInterval(timer)
      }
    }
  }, 400)
})
onUnmounted(() => { if (timer) clearInterval(timer) })

const onRestart = () => {
  showRestart.value = false
  window.location.reload()
}
</script>

<style scoped>
.upgrade-page{min-height:100vh;width:100%;background-color:#f6f7fc;display:flex;flex-direction:column;align-items:center;padding:3.25rem 1rem 1.75rem;box-sizing:border-box;font-family:regular}
.brand{display:flex;flex-direction:column;align-items:center}
.brand__logo{width:5.5rem;height:5.5rem;border-radius:.75rem;box-shadow:0 .5rem 1.25rem rgba(31,80,241,.16);object-fit:cover}
.brand__name{margin-top:.75rem;font-weight:600;font-size:1rem;line-height:1.375rem;color:#202936}
.upgrade-status{margin-top:2rem;display:flex;flex-direction:column;align-items:center}
.upgrade-status__title{font-weight:600;font-size:1.25rem;line-height:1.75rem;color:#202936}
.upgrade-status__description{margin-top:.375rem;font-size:.8125rem;line-height:1.25rem;color:#98a2b3;text-align:center}
.progress-panel{width:100%;margin-top:1.75rem}
.progress-panel__header{display:flex;align-items:center;justify-content:space-between;margin-bottom:.5625rem}
.progress-panel__label{font-size:.875rem;line-height:1.25rem;color:#475467}
.progress-panel__value{font-weight:600;font-size:1rem;line-height:1.25rem;color:#184aef;font-variant-numeric:tabular-nums}
.progress-track{width:100%;height:.625rem;background-color:#e4e9f2;border-radius:.25rem;overflow:hidden}
.progress-inner{height:100%;border-radius:.25rem;background-color:#184aef;transition:width .3s ease}
.release-notes{width:100%;margin-top:2rem;box-sizing:border-box;padding:1rem;background-color:#fff;border:.0625rem solid #edf0f5;border-radius:.5rem}
.release-notes__title{font-weight:600;font-size:.9375rem;line-height:1.375rem;color:#202936}
.release-notes__content{min-height:4.5rem;max-height:11.25rem;margin-top:.625rem;overflow-y:auto}
.upgrade-page__hint{margin-top:auto;padding-top:1.5rem;font-size:.75rem;line-height:1.125rem;color:#b0b7c3}
.mask{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
.tip-popup{width:19rem;padding:1.75rem 1.5rem;background:#fff;border-radius:.75rem;text-align:center;box-sizing:border-box}
.tip-popup__title{font-size:1.0625rem;font-weight:600;color:#202936}
.tip-popup__content{margin-top:.75rem;font-size:.875rem;color:#667085}
.tip-popup__confirm{width:100%;height:2.75rem;margin-top:1.5rem;border:0;border-radius:.5rem;background:#184aef;color:#fff;font-size:.9375rem;font-weight:600;cursor:pointer}
</style>
