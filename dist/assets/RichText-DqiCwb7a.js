import{A as y}from"./config-BkyzCFti.js";import{_ as m,r,p as v,c as g,a as o,t as x,f as b,x as k,o as w}from"./index-DInU0Kvl.js";const T={class:"rich-page"},S={class:"navbar"},B={class:"navbar__title"},P=["innerHTML"],j=`
  <div style="color:#c8c9cc;font-size:14px;line-height:1.8;padding:4px 0;">
    <h3 style="color:#fff;font-size:17px;margin:8px 0 12px;">数字起源用户服务协议</h3>
    <p style="margin:8px 0;">欢迎使用数字起源（以下简称"本平台"）。本协议由您与本平台就使用本平台服务所订立，具有法律效力。请您在注册或使用本平台服务前仔细阅读并充分理解本协议的全部内容。</p>
    <p style="margin:8px 0;">一、服务说明：本平台为用户提供数字藏品的浏览、购买、兑换、寄存及相关社区服务。您在使用本平台服务时，应当遵守中华人民共和国相关法律法规及本协议约定。</p>
    <p style="margin:8px 0;">二、用户账号：您需使用本人真实有效的手机号码完成注册与实名认证。账号仅限本人使用，不得转让、出租或出借。因账号保管不善造成的损失由您自行承担。</p>
    <p style="margin:8px 0;">三、注意事项：数字藏品为虚拟商品，购买后不支持无理由退换。请您在购买前充分了解商品信息与相关规则，理性消费。</p>
    <p style="margin:8px 0;">四、免责声明：因不可抗力、网络故障、系统维护等原因导致服务中断的，本平台将在合理范围内承担责任，但不承担间接损失。</p>
    <p style="margin:12px 0;color:#7a7d85;">如您对本协议有任何疑问，请联系平台客服。本协议自您确认之日起生效。</p>
  </div>
`,A={__name:"RichText",setup(C){const l=b(),c=k(),p=()=>{window.history.length>1?l.back():l.replace("/pages/tabbar/home/index")},u=y,d=r(""),n=r(""),i=r(""),h=()=>c.query.preview==="1",_=async()=>{var t;const e=c.query.key||"";if(h()){n.value=c.query.title||"用户服务协议",i.value=j,document.title=n.value;return}if(!e){p();return}try{const a=(t=(await fetch(`${u}/index/getConfigV2`,{method:"POST",headers:{"Content-Type":"application/json",token:d.value},body:JSON.stringify({key:e})}).then(f=>f.json())).data)==null?void 0:t[e];a&&(i.value=a.value||"",n.value=a.title||"",document.title=n.value)}catch{}};return v(async()=>{var e,t;if(h()){_();return}try{const s=await fetch(`${u}/user/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({account:"17587881293",password:"whm981004"})}).then(a=>a.json());d.value=((t=(e=s.data)==null?void 0:e.userinfo)==null?void 0:t.token)||""}catch{}_()}),(e,t)=>(w(),g("div",T,[o("div",S,[o("img",{class:"navbar__back",src:"/img/icon/number-safe-back.png",alt:"返回",onClick:p}),o("span",B,x(n.value),1)]),o("div",{class:"rich-content",innerHTML:i.value},null,8,P)]))}},q=m(A,[["__scopeId","data-v-64b0d9bc"]]);export{q as default};
