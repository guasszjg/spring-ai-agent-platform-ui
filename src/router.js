import { createRouter, createWebHistory } from 'vue-router'
import LoginView from './views/LoginView.vue'
import DashboardView from './views/DashboardView.vue'
import DebugView from './views/DebugView.vue'
import { http } from './api/http'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView },
    { path: '/dashboard', name: 'dashboard', component: DashboardView, meta: { requiresAuth: true } },
    { path: '/debug/:id', name: 'debug', component: DebugView, meta: { requiresAuth: true } },
    // 工作流编辑器：画布依赖按需加载
    { path: '/workflows/:id', name: 'workflow', component: () => import('./views/WorkflowEditorView.vue'), meta: { requiresAuth: true } },
    { path: '/workflows/:id/logs', name: 'workflow-logs', redirect: to => ({ path: '/dashboard', query: { tab: 'workflow-logs', id: to.params.id } }) },
    // 分享链接的免登录聊天页：不走登录校验，单独打包，访客不用加载平台控制台的代码
    { path: '/chat/:code', name: 'share-chat', component: () => import('./views/ShareChatView.vue') },
    { path: '/', redirect: '/dashboard' }
  ]
})

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth && to.name !== 'login') return true

  const cachedUser = localStorage.getItem('user')
  if (to.name === 'login' && !cachedUser) {
    return true
  }

  const session = await http.get('/api/auth/me')
  if (to.meta.requiresAuth && !session.success) {
    localStorage.removeItem('user')
    localStorage.removeItem('csrf_token')
    return '/login'
  }
  if (session.success && session.data) {
    localStorage.setItem('user', JSON.stringify(session.data))
    if (session.data.csrfToken) {
      localStorage.setItem('csrf_token', session.data.csrfToken)
    }
  }
  if (to.name === 'login' && session.success && cachedUser) {
    return '/dashboard'
  }
  return true
})

export default router
