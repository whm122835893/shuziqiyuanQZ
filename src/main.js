import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { installMockFetch } from './mock/request'
import './styles/global.css'
import 'vant/lib/index.css'

// 复刻工程：安装全站 mock 请求拦截层，运行时零原站请求（断网可用）
installMockFetch()

createApp(App).use(router).mount('#app')
