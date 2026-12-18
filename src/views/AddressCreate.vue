<script setup>
import { API_BASE } from '../config'
import { reactive, computed, ref, onMounted } from 'vue'
import { showToast } from 'vant'
import { useRouter } from 'vue-router'

/*
  源码页面：pages/setting/address/create（组件 bi，scope data-v-cac1dc7f，name create）
  接口：POST /user/edit_address {s_name,s_phone,province,city,area,address,isdef}
  校验 o：s_name && s_phone && province && address（源码 required）
  手机号：oo(toRef(s_phone)) 手机号格式化 hook
  地区：gi 省市区选择器，n(e) 回填 province/city/area；H5 用三个 select
  结构：card(4 field) + switch-card(设为默认 u-switch) + footer(保存并使用 D 按钮 disabled=!o)
*/
const API = API_BASE
const router = useRouter()
const token = ref('')
const form = reactive({ s_name: '', s_phone: '', province: '', city: '', area: '', address: '', isdef: 0 })
const regionShow = ref(false)

const regionText = computed(() => form.province ? `${form.province}${form.city}${form.area}` : '')
const canSave = computed(() => !!(form.s_name && form.s_phone && form.province && form.address))

// 简化省市区数据（常用省市，H5 交互；源码 gi 为完整三级联动）
const provinces = ['北京市', '上海市', '广东省', '浙江省', '江苏省', '四川省', '山东省', '福建省', '湖北省', '湖南省', '河南省', '河北省', '陕西省', '重庆市', '天津市', '辽宁省', '安徽省', '江西省', '广西壮族自治区', '云南省', '贵州省', '山西省', '黑龙江省', '吉林省', '甘肃省', '海南省', '内蒙古自治区', '新疆维吾尔自治区', '西藏自治区', '宁夏回族自治区', '青海省', '香港特别行政区', '澳门特别行政区', '台湾省']
const citiesMap = {
  '北京市': ['北京市'], '上海市': ['上海市'], '天津市': ['天津市'], '重庆市': ['重庆市'],
  '广东省': ['广州市', '深圳市', '珠海市', '佛山市', '东莞市', '中山市', '惠州市', '汕头市'],
  '浙江省': ['杭州市', '宁波市', '温州市', '嘉兴市', '绍兴市', '金华市'],
  '江苏省': ['南京市', '苏州市', '无锡市', '常州市', '南通市', '徐州市'],
  '四川省': ['成都市', '绵阳市', '德阳市', '宜宾市', '泸州市'],
  '山东省': ['济南市', '青岛市', '烟台市', '潍坊市', '临沂市'],
  '福建省': ['福州市', '厦门市', '泉州市', '漳州市'],
  '湖北省': ['武汉市', '宜昌市', '襄阳市'], '湖南省': ['长沙市', '株洲市', '湘潭市'],
  '河南省': ['郑州市', '洛阳市', '开封市'], '河北省': ['石家庄市', '唐山市', '保定市'],
  '陕西省': ['西安市', '宝鸡市', '咸阳市']
}
const areas = ['东城区', '西城区', '朝阳区', '海淀区', '丰台区', '南山区', '福田区', '天河区', '越秀区', '西湖区', '拱墅区', '鼓楼区', '玄武区', '武侯区', '锦江区', '市辖区', '其它']
const cities = computed(() => citiesMap[form.province] || ['市辖区'])

async function login() {
  const r = await fetch(`${API}/user/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: '17587881293', password: 'whm981004' })
  }).then((x) => x.json())
  token.value = r.data?.userinfo?.token || ''
}

async function save() {
  if (!canSave.value) return
  try {
    const r = await fetch(`${API}/user/edit_address`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', token: token.value },
      body: JSON.stringify({ ...form })
    }).then((x) => x.json())
    showToast({ message: r.msg || '保存成功', icon: 'none' })
    if (r.code === 1 || r.code === 200) setTimeout(() => router.back(), 500)
  } catch (e) {
    showToast({ message: '保存失败', icon: 'none' })
  }
}

const onBack = () => history.back()
onMounted(login)
</script>

<template>
  <div class="addr-form-wrap">
    <div class="xh-navbar">
      <div class="xh-navbar-inner">
        <div class="left"><img class="back-btn" src="/img/icon/number-safe-back.png" alt="返回" @click="onBack"></div>
        <div class="center"><span class="title">新建收货地址</span></div>
        <div class="right"></div>
      </div>
      <div class="placeholder"></div>
    </div>

    <div class="form-page">
      <div class="card">
        <div class="field">
          <div class="label">收货人</div>
          <input class="ipt" v-model="form.s_name" placeholder="请填写收货人姓名" maxlength="20">
        </div>
        <div class="field">
          <div class="label">手机号码</div>
          <input class="ipt" v-model="form.s_phone" type="tel" placeholder="请填写收货人手机号" maxlength="11">
        </div>
        <div class="field">
          <div class="label">选择地区</div>
          <div class="region-row">
            <select v-model="form.province" class="sel" @change="form.city='';form.area=''"><option value="">省</option><option v-for="p in provinces" :key="p" :value="p">{{ p }}</option></select>
            <select v-model="form.city" class="sel" @change="form.area=''"><option value="">市</option><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select>
            <select v-model="form.area" class="sel"><option value="">区</option><option v-for="a in areas" :key="a" :value="a">{{ a }}</option></select>
          </div>
        </div>
        <div class="field">
          <div class="label">详细地址</div>
          <input class="ipt" v-model="form.address" placeholder="小区楼栋乡村名称" maxlength="60">
        </div>
      </div>
      <div class="switch-card">
        <text class="switch-label">设为默认地址</text>
        <div :class="['switch', { on: form.isdef === 1 }]" @click="form.isdef = form.isdef === 1 ? 0 : 1"><span></span></div>
      </div>

      <div class="footer">
        <div :class="['footer-btn', { disabled: !canSave }]" @click="save">保存并使用</div>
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

/* 源码 scope data-v-cac1dc7f，1:1 */
.form-page{padding:.75rem .75rem 6.875rem;min-height:100vh;box-sizing:border-box;background:#fff}
.card{background:#fff;padding:.75rem}
.field{margin-bottom:.8125rem}
.field .label{font-weight:600;font-size:.875rem;color:#222;margin-bottom:.5rem;font-family:semibold,sans-serif}
.ipt{width:100%;height:2.75rem;box-sizing:border-box;padding:0 .75rem;border:.03125rem solid #eee;border-radius:.25rem;font-size:.875rem;color:#1e2630;outline:none;background:#fff}
.ipt::placeholder{color:rgba(30,38,48,.3)}
.region-row{display:flex;gap:.375rem}
.sel{flex:1;min-width:0;height:2.75rem;padding:0 .25rem;border:.03125rem solid #eee;border-radius:.25rem;background:#fff;font-size:.8125rem;color:#1e2630;outline:none}
.switch-card{margin-top:.75rem;background:#fff;padding:.875rem .75rem;display:flex;align-items:center;justify-content:space-between}
.switch-label{font-weight:600;font-size:.875rem;color:#222;font-family:semibold,sans-serif}
.switch{width:2.5rem;height:1.375rem;border-radius:.6875rem;background:#ddd;position:relative;transition:background .2s}
.switch span{position:absolute;top:.125rem;left:.125rem;width:1.125rem;height:1.125rem;border-radius:50%;background:#fff;transition:left .2s}
.switch.on{background:#184aef}
.switch.on span{left:1.25rem}
.footer{position:fixed;left:0;right:0;bottom:0;padding:.75rem;background:#fff}
.footer .footer-btn{width:100%;height:3.125rem;line-height:3.125rem;border-radius:0;background:#184aef;color:#fff;text-align:center;font-size:1rem;font-weight:600}
.footer .footer-btn.disabled{background:#a9c0f5}
.footer .safe{height:calc(.75rem + env(safe-area-inset-bottom, 0px))}
</style>
