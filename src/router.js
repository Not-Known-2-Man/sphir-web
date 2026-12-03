import { createRouter, createWebHistory } from 'vue-router'
import { store } from './store.js'
import { authRedirect } from './authGuard.js'

const routes = [
  { path: '/login',             component: () => import('./views/AuthView.vue') },
  { path: '/',                  component: () => import('./views/DashboardView.vue'),        meta: { requiresAuth: true } },
  { path: '/c/:id',             component: () => import('./views/CollectionDetailView.vue'), meta: { requiresAuth: true } },
  { path: '/settings',          component: () => import('./views/SettingsView.vue'),         meta: { requiresAuth: true } },
  { path: '/people',            component: () => import('./views/PeopleView.vue'),           meta: { requiresAuth: true } },
  { path: '/u/:username',       component: () => import('./views/UserProfileView.vue'),      meta: { requiresAuth: true } },
  { path: '/u/:username/c/:id', component: () => import('./views/UserCollectionView.vue'),   meta: { requiresAuth: true } },
  { path: '/inbox',             component: () => import('./views/InboxView.vue'),            meta: { requiresAuth: true } },
  { path: '/clips',             component: () => import('./views/ClipsView.vue'),            meta: { requiresAuth: true } },
  // Public share page: no login (odd/tasks/public-share-link.md S6).
  { path: '/s/:token',          component: () => import('./views/PublicShareView.vue') },
  { path: '/:pathMatch(.*)*',   redirect: '/' }
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to) => authRedirect(to, store))

export default router
