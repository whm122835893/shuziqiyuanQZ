<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, Swipe as VanSwipe, SwipeItem as VanSwipeItem } from 'vant'
import {
  banners, notices, activityImage, signInfo, memberInfo,
  firstLaunchImage, followTabs, listHeaders
} from '../mock/home'

const router = useRouter()
const noticeIdx = ref(0)
const followTab = ref(0)
const bannerIdx = ref(2) // 真机截图态：显示品牌大图，第 3 个圆点激活

const go = (path) => router.push(path)
const todo = () => showToast('暂不支持此功能')
// 源码 IndexAdvertising：首发资产横幅 → v.go({name:"ProductList"})（pages/product/index/index）
const goProduct = () => router.push('/pages/product/index/index')
// 源码 FunctionNav sign-card__button：立即签到 → v.go({name:"Sign"})(pages/sign/index)
const doSign = () => router.push('/pages/sign/index')
// 源码 FunctionNav member-card：v.go({name:"DoMember"})(pages/member/index)
const doMember = () => router.push('/pages/member/index')
</script>

<template>
  <div class="home-page">
    <!-- 首屏 Banner 轮播：3 张真实轮播，自动播放可滑动，底部居中圆点（灰/灰/黑长条激活） -->
    <section class="hero-banner" @click="todo">
      <van-swipe
        class="hero-banner__swiper"
        :autoplay="3000"
        :duration="500"
        loop
        :initial-swipe="bannerIdx"
        :show-indicators="false"
        @change="i => bannerIdx = i"
      >
        <van-swipe-item v-for="(b,i) in banners" :key="i">
          <img :src="b.image" class="hero-banner__img" alt="banner" />
        </van-swipe-item>
        <template #indicator="{ active }">
          <div class="hero-banner__dots">
            <span
              v-for="(b,i) in banners" :key="i"
              class="hero-banner__dot" :class="{ on: active===i }"
            ></span>
          </div>
        </template>
      </van-swipe>
    </section>

    <!-- 公告栏（紧贴 banner 下方，玻璃液态磨砂胶囊） -->
    <section class="notice-bar" @click="todo">
      <span class="notice-bar__tag ttf-HYX">上新公告</span>
      <div class="notice-bar__body">
        <span class="notice-bar__text">{{ notices[noticeIdx] }}</span>
      </div>
      <img src="/img/index/home-notice-arrow.png" class="notice-bar__arrow" alt="更多" />
    </section>

    <!-- 功能三卡片：左活动中心，右上签到、右下会员 -->
    <section class="feature-grid">
      <div class="feature-grid__activity" @click="router.push('/pages/synthesis/index')">
        <img :src="activityImage" alt="活动中心" />
      </div>
      <div class="feature-grid__side">
        <!-- 每日签到 -->
        <div class="sign-card">
          <div class="sign-card__head">
            <div class="sign-card__title ttf-semibold">{{ signInfo.title }}</div>
            <div class="sign-card__subtitle">{{ signInfo.subtitle }}</div>
          </div>
          <div class="sign-card__rewards">
            <div
              v-for="(r,i) in signInfo.rewards" :key="i"
              class="sign-card__reward" :class="{ done: r.done && i===0 }"
            >
              <img :src="signInfo.coin" alt="DO" />
              <span>{{ r.label }}</span>
            </div>
          </div>
          <div class="sign-card__button" @click.stop="doSign">立即签到</div>
        </div>
        <!-- 会员中心（源码 FunctionNav o：v.go({name:"DoMember"})） -->
        <div class="member-card" @click="doMember">
          <div class="member-card__info">
            <div class="member-card__title ttf-semibold">{{ memberInfo.title }}</div>
            <div class="member-card__subtitle">{{ memberInfo.subtitle }}</div>
          </div>
          <img :src="memberInfo.image" class="member-card__image" alt="会员中心" />
        </div>
      </div>
    </section>

    <!-- 首发资产横幅 -->
    <section class="first-launch" @click="goProduct">
      <img :src="firstLaunchImage" alt="首发资产" />
    </section>

    <!-- 关注 / 热门 tab -->
    <section class="follow-tabs">
      <span
        v-for="(t,i) in followTabs" :key="t"
        class="follow-tabs__item" :class="{ on: followTab===i }"
        @click="followTab=i"
      >{{ t }}</span>
    </section>

    <!-- 藏品列表表头 -->
    <section class="list-head">
      <span class="list-head__col" v-for="(h,i) in listHeaders" :key="h">
        {{ h }}
        <template v-if="i>0"><span class="sort-arrows sort-arrows--image"><img src="/img/market/sort-up-inactive.png" alt=""><img src="/img/market/sort-down-inactive.png" alt=""></span></template>
      </span>
    </section>

    <!-- 列表占位区（截图此时为空） -->
    <div class="list-body"></div>
  </div>
</template>

<style scoped>
/* 保留原站全局样式（字体、uni 变量、reset） */
@import '../styles/home.css';

/* 覆盖原站 .home-page：无透明导航栏让位需求，去掉负 margin 与横向 padding，由各区块自管边距 */
.home-page{background:#fff;min-height:100vh;padding-bottom:5rem;width:100%;margin-top:0;padding-left:0;padding-right:0}

/* === 首屏 Banner：通栏铺满 + 真实轮播（原站轮播高度 15.25rem，与品牌图比例一致）=== */
.hero-banner{position:relative;width:100%;height:15.25rem !important;background:#fff;overflow:hidden;line-height:0}
.hero-banner__swiper{width:100%;height:100%}
.hero-banner__img{width:100%;height:100%;object-fit:cover;display:block}
.hero-banner__dots{position:absolute;left:0;right:0;bottom:1.25rem;display:flex;justify-content:center;align-items:center;gap:.45rem;line-height:1;z-index:2}
.hero-banner__dot{width:.35rem;height:.35rem;border-radius:50%;background:rgba(150,150,155,.55);cursor:pointer}
.hero-banner__dot.on{width:1.15rem;height:.4rem;border-radius:.2rem;background:#0a0a0a}

/* === 公告栏：悬浮叠压在 banner 底部之上（原站真实位置），玻璃液态磨砂胶囊 ===
   真机截图实测：胶囊顶边压在 banner 上、透过磨砂玻璃隐约透出 banner 蓝色，
   胶囊底边与 banner 底边几乎齐平（约 0.13rem 露出在白区） */
/* === 公告栏：胶囊中心对齐 banner 底边（用户指定），样式按源码包 index.css 原值 1:1 还原 === */
.notice-bar{position:relative;margin:-0.9375rem .875rem 0;height:1.875rem;display:flex;align-items:center;
  padding:0 .375rem 0 .5rem;
  border:.0625rem solid rgb(255,255,255);border-radius:.625rem;
  background-color:rgba(255,255,255,.66);
  box-shadow:0 .125rem .4375rem rgba(31,49,93,.08);
  -webkit-backdrop-filter:blur(.625rem);backdrop-filter:blur(.625rem);z-index:3}
.notice-bar__tag{display:flex;box-sizing:border-box;height:1.1875rem;flex-shrink:0;align-items:center;
  padding:0 .4375rem;border:.0625rem solid rgb(44,82,238);border-radius:.625rem;
  color:#2c52ee;font-size:.6875rem;line-height:1;white-space:nowrap}
.notice-bar__body{flex:1;min-width:0;overflow:hidden;height:1.0625rem;margin-left:.5rem;display:flex;align-items:center}
.notice-bar__text{font-size:.75rem;color:#0e0e0f;font-family:regular;line-height:1.0625rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%}
.notice-bar__arrow{width:1rem;height:1rem;flex-shrink:0}

/* === 功能三卡片（原站1024宽截图实测：卡块总高615px=14.08rem，签到卡9.59rem/会员卡3.94rem/纵间距0.55rem）=== */
.feature-grid{display:flex;gap:.55rem;margin:.75rem .875rem 0;height:14.1rem}
.feature-grid__activity{width:10.82rem;flex-shrink:0;border-radius:.75rem;overflow:hidden}
.feature-grid__activity img{width:100%;height:100%;object-fit:cover;display:block}
.feature-grid__side{flex:1;display:flex;flex-direction:column;gap:.55rem;min-width:0}

/* 每日签到（原站实测：1px #eaeaea 实线边框 + 白底；格子上沿距卡内顶3.46rem） */
.sign-card{flex:2.4;background:#fff;border:.0625rem solid #eaeaea;border-radius:.75rem;
  padding:.8rem .625rem .35rem;display:flex;flex-direction:column;box-sizing:border-box}
.sign-card__title{font-size:1.05rem;font-weight:700;color:#111;line-height:1.2}
.sign-card__subtitle{font-size:.75rem;color:#9aa0aa;margin-top:.1rem;line-height:1.2}
.sign-card__rewards{display:flex;gap:.26rem;margin-top:.3rem}
.sign-card__reward{flex:1;min-width:0;height:3.2rem;background:#f2f3f5;border-radius:.4rem;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15rem}
.sign-card__reward.done{background:#2c52ee}
.sign-card__reward img{width:1.1rem;height:1.1rem;object-fit:contain}
.sign-card__reward span{font-size:.7rem;color:#333}
.sign-card__reward.done span{color:#fff}
.sign-card__button{margin-top:.6rem;height:1.8rem;flex-shrink:0;border:.125rem solid #2c52ee;border-radius:2rem;
  color:#2c52ee;display:flex;align-items:center;justify-content:center;font-size:.85rem;font-weight:500}

/* 会员中心（同原站 1px #eaeaea 边框；图片几乎占满卡高3.55rem，文字上移） */
.member-card{flex:1;background:#fff;border:.0625rem solid #eaeaea;border-radius:.75rem;
  padding:.2rem .625rem;display:flex;align-items:center;justify-content:space-between;overflow:hidden}
.member-card__info{flex:1;min-width:0;padding-top:.6rem}
.member-card__title{font-size:1.05rem;font-weight:700;color:#111;white-space:nowrap}
.member-card__subtitle{font-size:.68rem;color:#9aa0aa;margin-top:.2rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.member-card__image{width:3.4rem;height:3.4rem;object-fit:contain;object-position:right center;flex-shrink:0}

/* === 首发资产横幅（整图含文字，左右等边距；原站卡块底→首发资产顶=0.5rem）=== */
.first-launch{margin:.5rem .875rem 0;border-radius:.75rem;overflow:hidden}
.first-launch img{width:100%;display:block}

/* === 关注 / 热门 tab === */
.follow-tabs{display:flex;align-items:center;gap:1.5rem;padding:.9rem .875rem .5rem}
.follow-tabs__item{font-size:1.05rem;color:#9aa0aa;position:relative;padding-bottom:.5rem}
.follow-tabs__item.on{color:#111;font-weight:700}
.follow-tabs__item.on::after{content:'';position:absolute;left:.3rem;right:.3rem;bottom:0;height:.1875rem;
  background:#2c52ee;border-radius:.1rem}

/* === 列表表头 === */
.list-head{display:flex;align-items:center;padding:.5rem .875rem;border-top:.03125rem solid #f0f0f0}
.list-head__col{flex:1;font-size:.8rem;color:#9aa0aa;display:flex;align-items:center;gap:.25rem}
.list-head__col:first-child{flex:1.4}
.list-head__col:nth-child(2){justify-content:center}
.list-head__col:last-child{justify-content:flex-end}
.sort-arrows--image{display:flex;flex-direction:column;justify-content:space-between;width:.21625rem;height:.50406rem;gap:0;flex-shrink:0}
.sort-arrows--image img{width:.21625rem;height:.19156rem;display:block}
.list-body{height:8rem;background:#fff}
</style>
