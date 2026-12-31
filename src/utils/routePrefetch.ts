type PrefetchFn = () => Promise<unknown>;

const routeLoaders: Record<string, PrefetchFn> = {
  "/student": () => import("@/pages/student/StudentDashboardScreen"),
  "/student/lectures": () => import("@/pages/student/StudentLearningScreens"),
  "/student/materials": () => import("@/pages/student/StudentLearningScreens"),
  "/student/assignments": () => import("@/pages/student/StudentWorkScreens"),
  "/student/logbook": () => import("@/pages/student/StudentWorkScreens"),
  "/student/chat": () => import("@/pages/student/StudentPortalMiscScreens"),
  "/student/announcements": () => import("@/pages/student/StudentPortalMiscScreens"),
  "/student/profile": () => import("@/pages/student/StudentPortalMiscScreens"),
  "/student/attendance": () => import("@/pages/student/StudentPortalMiscScreens"),
};

const prefetched = new Set<string>();

export function prefetchRoute(path: string): void {
  const key = Object.keys(routeLoaders).find((k) => path === k || path.startsWith(`${k}/`));
  if (!key || prefetched.has(key)) return;
  prefetched.add(key);
  const loader = routeLoaders[key];
  loader().catch(() => {
    prefetched.delete(key);
  });
}

export function prefetchHandlers(path: string) {
  return {
    onMouseEnter: () => prefetchRoute(path),
    onTouchStart: () => prefetchRoute(path),
    onFocus: () => prefetchRoute(path),
  };
}
