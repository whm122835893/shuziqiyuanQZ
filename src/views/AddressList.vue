<script setup>
import { API_BASE } from '../config'
import { reactive, ref, onMounted } from 'vue'
import { showToast } from 'vant'
import { useRouter, useRoute } from 'vue-router'

/*
  源码页面：pages/setting/address/index（组件 si，scope data-v-5660cb83，name index）
  接口：
    POST /user/address_list → data 数组（本账号实测 []）
    POST /user/edit_address {id,s_name,s_phone,province,city,area,address,isdef} → 设默认/保存
  枚举：is_default 1=默认
  结构：
    - 列表项：radio(选择模式)/默认勾选圆点(普通) + 姓名·手机·默认tag + 地址拼接 + ✎编辑
      c = province+city+area+address（地址拼接）
      s = Number(is_default)===1
    - 普通模式点圆点切换默认（saveAddress）；选择模式(action=select)点整行选中并 back 回传
    - 底部「新建收货地址」按钮 → AddressCreate
    - 空态 Empty 组件（status）
  路由 query：?action=select&id=xxx 选择模式；编辑 → AddressEdit?id=xxx
*/
const API = API_BASE
const router = useRouter()
const route = useRoute()
const token = ref('')
const state = reactive({ list: [], loading: true, selectMode: false, selectedId: 0, saving: 0 })

const joinAddr = (e) => `${e.province || ''}${e.city || ''}${e.area || ''}${e.address || ''}`
const isDefault = (e) => Number(e.is_default) === 1

async function login() {
  const r = await fetch(`${API}/user/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
  }).then((x) => x.json())
  token.value = r.data?.userinfo?.token || ''
}

async function load() {
  state.loading = true
  try {
    const r = await fetch(`${API}/user/address_list`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value }, body: '{}'
    }).then((x) => x.json())
    state.list = r.data || []
  } catch (e) {
    state.list = []
  } finally {
    state.loading = false
  }
}

async function toggleDefault(e) {
  if (state.saving) return
  const l = isDefault(e) ? 0 : 1
  state.saving = e.address_id
  const body = {
    id: e.address_id, s_name: e.name, s_phone: e.mobile,
    province: e.province, city: e.city, area: e.area, address: e.address, isdef: l
  }
  try {
    const r = await fetch(`${API}/user/edit_address`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify(body)
    }).then((x) => x.json())
    showToast({ message: r.msg || '设置成功', icon: 'none' })
    state.list.forEach((it) => {
      if (it.address_id === e.address_id) it.is_default = l
      else if (l === 1) it.is_default = 0
    })
  } finally {
    state.saving = 0
  }
}

function pick(e) {
  if (!state.selectMode) return
  state.selectedId = e.address_id
  // 源码 uni.$emit("addressSelect", e) + back()，H5 用事件总线 / 会话存储回传
  sessionStorage.setItem('selectedAddress', JSON.stringify(e))
  history.back()
}

const goEdit = (e, ev) => { ev.stopPropagation(); router.push({ path: '/pages/setting/address/edit/index', query: { id: String(e.address_id) } }) }
const goCreate = () => router.push('/pages/setting/address/create')
const onBack = () => history.back()

onMounted(async () => {
  const q = route.query
  state.selectMode = q.action === 'select'
  state.selectedId = Number(q.id || 0)
  await login()
  load()
})
</script>

<template>
  <div class="addr-page-wrap">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack"></div>
        <div class="center"><span class="title">收货地址</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="addr-page">
      <div v-if="state.list.length" class="list">
        <div class="item" v-for="e in state.list" :key="e.address_id" @click="pick(e)">
          <div class="left">
            <div :class="['radio', { on: (state.selectMode ? state.selectedId === e.address_id : isDefault(e)) }]"
                 @click.stop="!state.selectMode && toggleDefault(e)"></div>
          </div>
          <div class="center">
            <div class="top">
              <span class="name">{{ e.name }}</span>
              <span class="mobile">{{ e.mobile }}</span>
              <span v-if="isDefault(e)" class="tag">默认</span>
            </div>
            <div class="addr">{{ joinAddr(e) }}</div>
          </div>
          <div class="right" @click="goEdit(e, $event)"><span class="edit">✎</span></div>
        </div>
      </div>
      <div v-else class="empty">
        <img src="/img/invite/friends/common-empty.png" alt="">
        <div>暂无数据</div>
      </div>

      <div class="footer">
        <div class="footer-btn" @click="goCreate">新建收货地址</div>
        <div class="safe"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.xh-navbar .placeholder{height:2.75rem}
.xh-navbar-inner{position:fixed;z-index:999;top:0;left:0;height:2.75rem;box-sizing:border-box;width:100vw;display:flex;padding-inline:.9375rem;align-items:center;justify-content:space-between;background:#fff;border-bottom:.03125rem solid #f3f3f3}
.xh-navbar-inner .left{width:3rem;height:2.75rem;display:flex;align-items:center}
.xh-navbar-inner .back-btn{width:1.5rem;height:1.5rem}
.xh-navbar-inner .center{flex:1;display:flex;justify-content:center;align-items:center}
.xh-navbar-inner .center .title{font-family:semibold,sans-serif;font-size:1rem;line-height:1.375rem;font-weight:600;color:rgba(30,38,48,1)}
.xh-navbar-inner .right{width:3rem;height:2.75rem}

/* 源码 scope data-v-5660cb83，1:1（rpx÷32→rem） */
.addr-page{padding:.75rem .75rem 6.875rem;min-height:100vh;box-sizing:border-box;background:#fff}
.list{background:#fff}
.item{padding:1rem .75rem;display:flex;align-items:flex-start;border-bottom:1px solid #eee}
.item:last-child{border-bottom:none}
.item .left{width:1.75rem;padding-top:.3125rem;flex-shrink:0}
.radio{width:1.125rem;height:1.125rem;box-sizing:border-box;border:2px solid #ccc;border-radius:50%}
.radio.on{border-color:#184aef;background:#184aef;box-shadow:inset 0 0 0 .1875rem #fff}
.item .center{flex:1;min-width:0}
.item .center .top{display:flex;align-items:center;flex-wrap:wrap}
.item .center .top .name{font-weight:600;font-size:1.0625rem;color:#222}
.item .center .top .mobile{margin-left:.625rem;font-weight:400;font-size:.875rem;color:#999}
.item .center .top .tag{margin-left:.625rem;padding:.1875rem .4375rem;border-radius:.1875rem;background:#184aef;color:#fff;font-weight:500;font-size:.75rem;line-height:.75rem}
.item .center .addr{margin-top:.5625rem;font-weight:400;font-size:.875rem;color:#666;line-height:1.375rem}
.item .right{width:1.875rem;display:flex;justify-content:flex-end;padding-top:.25rem;flex-shrink:0}
.item .right .edit{font-size:1.375rem;color:#222;line-height:1.375rem}
.empty{margin-top:5rem;display:flex;flex-direction:column;align-items:center;color:#999;font-size:.875rem}
.empty img{width:8rem;height:auto;opacity:.8}
.footer{position:fixed;left:0;right:0;bottom:0;padding:.75rem;background:transparent}
.footer .footer-btn{width:100%;height:3.125rem;line-height:3.125rem;border-radius:0;background:#184aef;color:#fff;text-align:center;font-size:1rem;font-weight:600}
.footer .safe{height:calc(.75rem + env(safe-area-inset-bottom, 0px))}
</style>
