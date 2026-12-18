# 项目最高原则（复刻工程 · 必须遵守）

> 最后更新：2026-12-12 · 用户明确确立的方向性原则

## 核心定位

**本项目只是「复刻原站界面与交互」，绝不依赖原站运行。**

## 硬性规则

1. **不请求原站**：运行时不得向 `api.izenart.cn`、`cache.izenart.cn`、`izenart.cn` 发起任何真实请求。
2. **数据全部 mock**：所有页面数据用本地 mock 代替，字段结构仿照原站接口，但值由我们造。
3. **接口可仿写**：保留原站接口路径/参数形态作为 mock 路由的命名依据，但一律由本地 mock 层返回，不发真实网络请求。
4. **素材本地化**：图片、字体等资源下载到 `public/` 下用本地路径引用，不直连原站 CDN。
5. **登录也 mock**：登录/注册/验证码等接口同样仿写，演示时能进去即可，不依赖原站短信/鉴权。

## 反面教材（禁止再犯）

- ❌ 用真实接口 `GET /box/blind_box/list` 当数据源，原站一清空页面就空（首发资产事故）
- ❌ 花时间验证原站真实接口"今天通不通""要不要 token"
- ❌ 讨论"真实短信登录能不能收到验证码"——不需要，直接 mock 登录
- ❌ 图片直连 `cache.izenart.cn`，原站 CDN 一断全是坏图

## 执行约定

- 页面里可以保留 `fetch(\`${API}/原站路径\`)\` 的写法（作为接口仿写的形态），但**必须由统一 mock 请求层拦截并返回本地数据**，不得真正发往原站。
- 新增页面时，数据一律先造 mock，再接 UI；不写真实接口兜底逻辑。
- 验证标准：断网 / 屏蔽原站域名后，全站所有页面仍正常显示、有数据、能交互。

## 已落地的基础设施（2026-12-12）

- `src/mock/request.js`：**全站 fetch 拦截层**，在 `main.js` 入口 `installMockFetch()` 安装。识别原站域名 → 按路径返回本地 mock（`Response` 对象，`.json()` 可消费）；非接口请求放行原生 fetch。
- `src/mock/data.js`：**全站 mock 数据源**，覆盖 86 个接口路径（鉴权/用户/藏品/商品/订单/公告/团队/邀请/签到/抽奖/地址/会员/合成/升级等），字段对齐源码。
- 独立 mock 模块（页面默认 `useMock`，`?real=1` 才走真实接口）：`src/mock/synthesis.js`（合成，两件藏品合成一件）、`src/mock/upgrade.js`（升级，1 件藏品升级为目标藏品）、`src/mock/lottery.js`（抽奖，含本地开奖）、`src/mock/purchase.js`（首发购买流程，烈焰典藏 id=9001：列表→详情→确认订单→下单→订单详情闭环）、`src/mock/shenbuy.js`（藏品申购，星耀申购典藏 id=9004：申购卡→详情页申购区→申购规则→确认申购→申购订单详情，含中签/未中签码；`drawOrderList` 3 条覆盖申购中/已中签/未中签，`getDrawOrders(status)` 供订单页「申购」tab 筛选）、`src/mock/market.js`（活动市场/交易行 tab：系列胶囊 + Top10 榜单 + 行卡片列表，地板价/成交量排序、收藏联动关注 tab；另含 `getMarketDetail`/`getConsignmentList`/`getBegList`/`getEntrustList` 供点进的挂单列表页 MarketList 按 id 取数，`getMarketCollectionDetail(id)` 供市场藏品详情页按 id 取完整商详（series/flux/publisher/富文本，无 id 默认 6001））、`src/mock/box.js`（盲盒详情，`BOX_LIST` 3 款覆盖在售/售罄/倒计时，`getBoxDetail(id)` 按 id 取数、无 id 默认 9101；`BOX_IDS`/`getBoxProductForOrder(id)` 供确认订单页识别盲盒并取数、`getMarketBoxDetail(id)` 供市场盲盒详情页按 id 取商详（price=首发价×1.15/series/collectionlist/富文本，图片全本地，任意 id 含挂单 id 均返回一份数据）；注意 `/box/blind_box/list` 首发资产列表仍用 product.js 的 PRODUCT_LIST，不混用；市场详情同路径 `/market/market/MarketDetail/ids/` 由拦截层按 BOX_IDS 区分盲盒/藏品））、`src/mock/notice.js`（公告页 + 详情页：5 条公告统一数据源，`getNoticeList()` 列表、`getNoticeById(id)` 按 id 精确取数，含富文本正文与相关藏品；data.js/request.js 均复用它，详情页不再永远返回第一条）、、`src/mock/order.js`（订单模块：常规订单 6 条多状态 + 会员订单 6 条 + 寄售（4 条 10元京东E卡，含寄售中/已出售/已取消，#编号+¥10）/求购/委托列表，字段对齐四个订单页模板；`getRoutineOrders`/`getOrderById`/`getVipOrders`/`getVipOrderById`，四个页默认走 mock，?real=1 走接口；另含 `COMPOUND_ORDERS` 合成订单 3 条供申购订单页合成 tab →「材料详情」弹窗 →「去查看我的藏品」跳「我的」页内嵌资产区（原三tab资产首页 assets/index 已删））、`src/mock/asset.js`（用户资产 6 页：独立三tab首页 assets/index 已删，由「我的」页内嵌资产区复用数据源；含明细 + 藏品详情 + 寄售 + 盲盒详情 + 开盒结果两页；`getMyAssets`/`getAssetDetailById`/`getAssetSubList`/`getResaleConfig`/`openBoxOne`/`openBoxAll`，支持资产行 id、collection.id、子项 id 三种定位；7 页 imgUrl 统一识别 `/img/` 本地直出）。活动中心三活动（合成/抽奖/升级）+ 购买 + 申购 + 活动市场 + 市场挂单列表 + 公告/公告详情 + 订单四页 + 用户资产七页均零原站请求。订单列表（`OrderList.vue`）主 tab 现 6 个：常规交易/申购/合成/寄售/求购/委托；「申购」为用户明确要求新增（偏离原站，原站 8 tab 无此项），数据走 `shenbuy.js`，点击进 `shenBuyDetail`。
- 首发列表统一数据源：`src/mock/product.js` 的 MOCK_LIST（5 件：9101 盲盒抢购（goods_type=1）/ 9001 藏品抢购 / 9002 期待 / 9003 售罄 / 9004 申购进行中），拦截层 `/box/blind_box/list` 直接返回它；详情页按 id 取 purchase/shenbuy/box mock，保证列表与详情状态一致。盲盒购买链路已接通：首发资产点盲盒卡 → `BoxDetail?id=9101` → 立即购买 → `OrderSubmit?id=9101`（按 BOX_IDS 走 box.js 数据，goods_type=1）→ 下单跳订单详情；`ProductList.vue` 的 toDetail 不再对盲盒 toast。
  - 页面内 `imgUrl` 需识别本地 `/img/` 开头直接返回，否则会拼原站 CDN 导致破图（本项目踩过坑）。44 页体检后已把 Shop/ShopExchange/TeamIndex/Jichao/InvitePoster 的 `imgUrl` 统一改本地直出（Shop 还将模板 `list_image`→`main_image`）。
  - ⚠️ 全局 fetch 拦截只管 `fetch`，**管不到 `<img src>` / `<iframe src>` / `window.open`**：这类外链会绕过 mock 直连原站。Server 客服页原 `<iframe src="izenart.cn/chat.html">` 已改为本地离线客服会话界面；新增页面若含外链资源，须单独本地化。
  - 新增 mock：在 `data.js` 加数据，在 `request.js` 的 `EXACT`/`PREFIX` 表加路径映射。独立模块（team.js 等）直接在 request.js import 后用。
  - 全站体检（2026-12-12）：76 页逐页屏蔽 `*izenart.cn` 实测，原站请求 0、破图 0、渲染正常，报告 `docs/全站体检报告.md`，机器明细 `.design/audit-all.json`。体检发现的漏网：`MarketSubmit.vue` 的 `imgUrl` 曾未识别 `/img/` 导致本地图拼 CDN（已修为本地直出）——**再次印证每个含图页面的 imgUrl 都必须识别 `/img/` 直出**。
  - 体检脚本注意：详情页需传正确 query 参数（如合成详情要 `?play_id=101&classify=regular`，不是 `?id=1`），否则数据源不加载会出现"空 src 破图"的假阳性，非页面 bug。
  - 登录已 mock：任意手机号+任意密码（或验证码）即可登录，返回含 token/nickname/mobile 的 userinfo。
- 页面代码**零改动**：保留原站 `fetch(\`${API}/路径\`)\` 形态即可，运行时被拦截层接管。
- 验证：CDP `Network.setBlockedURLs(['*izenart.cn*'])` 屏蔽原站全部域名后，首页/公告/首发资产/商城有数据，真实登录流程可走通。截图 `docs/screenshots/final-offline-*.png`。
