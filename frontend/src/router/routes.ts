import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  { path: "/", redirect: "/login" },
  {
    path: "/login",
    component: () => import("@/modules/auth/Login/LoginComponent.vue")
  },
  {
    path: "/oauth/callback",
    component: () =>
      import("@/modules/auth/OAuthCallback/OAuthCallbackComponent.vue")
  },
  {
    path: "/collection",
    component: () => import("@/modules/home/Collection/CollectionComponent.vue")
  },
  {
    path: "/collection/artist/:artist",
    component: () => import("@/modules/home/Collection/CollectionComponent.vue")
  },
  { path: "/:catchAll(.*)*", redirect: "/collection" }
];

export default routes;
