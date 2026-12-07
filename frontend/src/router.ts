/*
 * sri sri guru gauranga jayatah
 */

import { subjects } from '@/abilities';
import { store } from '@/store';
import _ from 'lodash';
import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
} from 'vue-router';

const routeDefinitions: RouteRecordRaw[] = [
  { path: '/:pathMatch(.*)*', redirect: '/' },
  {
    path: '/',
    component: () => import('@/views/Layout/MainLayout.vue'),
    children: [
      {
        path: '',
        component: () => import('@/views/Home.vue'),
      },
      {
        path: 'login',
        component: () => import('@/views/Login.vue'),
        meta: { auth: { guestOnly: true } },
      },
      {
        path: 'listen/:fileName',
        component: () => import('@/views/Listen.vue'),
      },
      {
        path: 'form/sound-quality-report/:fileName/:token',
        component: () => import('@/views/SQR/Form.vue'),
      },
      {
        path: 'form/donation/cash/:token',
        component: () => import('@/views/DonationReceiptForm.vue'),
      },
      {
        path: 'sqr/',
        component: () => import('@/views/SQR/SQR.vue'),
        meta: {
          activator: true,
          activatorName: 'Sound Quality Reporting',
          menuIcon: 'fas fa-headphones',
        },
        children: [
          {
            path: 'allot',
            component: () => import('@/views/SQRAllotment.vue'),
            meta: {
              menuItem: true,
              auth: {
                ability: { subject: subjects.SQR.tasks, action: 'allot' },
              },
            },
          },
        ],
      },
      {
        path: 'te/',
        component: () => import('@/views/TE/TE.vue'),
        meta: {
          activator: true,
          activatorName: 'Track Editing',
          menuIcon: 'fas fa-cut',
        },
        children: [
          {
            path: 'tasks',
            component: () => import('@/views/TE/Tasks.vue'),
            meta: {
              menuItem: true,
              auth: {
                ability: {
                  subject: subjects.TE.tasks,
                  action: 'view',
                },
              },
              homePageLink: { text: 'TE' },
            },
          },
          {
            path: 'allot',
            component: () => import('@/views/TE/Allotment.vue'),
            meta: {
              menuItem: true,
              auth: {
                ability: {
                  subject: subjects.TE.tasks,
                  action: 'allot',
                },
              },
            },
          },
          {
            path: 'my',
            component: () => import('@/views/TE/MyTasks.vue'),
            meta: {
              menuItem: true,
              menuLinkName: 'My Tasks',
              auth: {
                ability: {
                  subject: subjects.TE.myTasks,
                  action: 'view',
                },
              },
            },
          },
          {
            path: 'upload',
            component: () => import('@/views/TE/Upload.vue'),
            meta: {
              menuItem: true,
              auth: {
                ability: {
                  subject: subjects.TE.task,
                  action: 'upload',
                },
              },
              homePageLink: { text: 'Upload' },
            },
          },
          {
            path: 'tasks/:taskId',
            component: () => import('@/views/TE/Task.vue'),
            meta: {
              menuItem: false,
              auth: {
                ability: {
                  subject: subjects.TE.task,
                  action: 'view',
                },
              },
            },
          },
        ],
      },
    ],
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes: routeDefinitions,
});

const getRootRouteChildren = (): any[] => {
  return ((routeDefinitions.find((route: any) => route.path === '/') as any)
    .children ?? []) as any[];
};

type RouteAbility = { action: string; subject: string };

export const filterRoutesByClaims =
  (
    filterCb: (
      route: any,
      parentAbility: RouteAbility | undefined,
      ...args: any[]
    ) => any
  ) =>
  (
    routes: any[] = [],
    parentAbility: RouteAbility | undefined = undefined,
    ...args: any[]
  ): any[] => {
    return routes.reduce((filteredRoutes, route) => {
      const ability = _.get(route, 'meta.auth.ability', parentAbility);
      const filteredRoute = filterCb(route, ability, ...args);
      if (filteredRoute) filteredRoutes.push(filteredRoute);
      return filteredRoutes;
    }, [] as any[]);
  };

const filterHomePageRoutes = filterRoutesByClaims((route, ability): any => {
  const homePageButton = _.get(route, 'meta.homePageLink', false);
  let filteredRoute = route;

  if (route.children) {
    const routeChildren = filterHomePageRoutes(route.children, ability);
    filteredRoute = { ...route, children: routeChildren };
  }

  if (
    homePageButton &&
    ability &&
    store.getters['user/ability'].can(ability.action, ability.subject)
  ) {
    return filteredRoute;
  } else if (filteredRoute.children && filteredRoute.children.length) {
    filteredRoute = _.setWith(
      _.clone(filteredRoute),
      'meta.homePageLink',
      false,
      _.clone
    );
    return filteredRoute;
  }
});

export const getHomePageRoutes = () => {
  return filterHomePageRoutes(getRootRouteChildren());
};

const filterMenuItems = filterRoutesByClaims((route: any, ability): any => {
  if (route.meta?.activator) {
    const childRoutes = filterMenuItems(route.children, ability);
    if (childRoutes.length) return { ...route, children: childRoutes };
  } else if (
    ability &&
    store.getters['user/ability'].can(ability.action, ability.subject)
  ) {
    return route;
  } else if (!ability) {
    return route;
  }
});

export const getMenuItems = () => {
  return filterMenuItems(
    getRootRouteChildren().filter((route: any) => {
      return route.meta && (route.meta.activator || route.meta.menuItem);
    })
  );
};

export const checkAuth = (to: any) => {
  const restrictedRoute = [...to.matched]
    .reverse()
    .find(({ meta }) => (meta as any).auth);

  if (!restrictedRoute) return true;

  const {
    auth: { requireAuth, guestOnly, ability },
  } = restrictedRoute.meta as any;

  if ((requireAuth || ability) && !store.getters['user/isSignedIn']) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    };
  }

  if (guestOnly && store.getters['user/isSignedIn']) return '/';

  if (ability) {
    return store.getters['user/ability'].can(ability.action, ability.subject)
      ? true
      : '/';
  }

  return true;
};

export const redirectSections = (to: any) => {
  const matchedRoutes = to.matched || [];
  const targetRoute = matchedRoutes[matchedRoutes.length - 1];
  const isActivator = targetRoute
    ? targetRoute.meta?.activator
    : to.meta?.activator;
  if (!isActivator) return true;

  const activator = getRootRouteChildren().find(
    (route: any) => `/${route.path}` === `${to.fullPath}/`
  );
  const childRedirectRoute = activator?.children?.find((route: any) => {
    const ability = _.get(route, 'meta.auth.ability');
    return (
      ability &&
      store.getters['user/ability'].can(ability.action, ability.subject)
    );
  });

  return childRedirectRoute ? `${to.fullPath}/${childRedirectRoute.path}` : '/';
};

router.beforeEach(async (to, from) => {
  // Make sure roles exist before auth checks run.
  if (store.getters['user/isSignedIn'] && from.name === null) {
    await store.dispatch('user/updateUserRoles');
  }
  return true;
});
router.beforeEach(redirectSections);
router.beforeEach(checkAuth);
