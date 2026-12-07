export const OWNER_ROUTES = [
  '/owner',
  '/owner/tenants',
  '/owner/income',
  '/owner/users',
  '/owner/activity',
  '/owner/profile',
] as const

export type OwnerRoute = (typeof OWNER_ROUTES)[number]

export function isOwnerRoute(pathname: string): pathname is OwnerRoute {
  return (OWNER_ROUTES as readonly string[]).includes(pathname)
}
