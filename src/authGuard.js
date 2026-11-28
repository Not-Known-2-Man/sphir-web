// Decides where the router sends a navigation. Returns a path to redirect to,
// or undefined to let it through. A guest may open /login so they can still
// sign in or create an account.
export function authRedirect(to, session) {
  if (to.meta.requiresAuth && !session.isLoggedIn) return '/login'
  if (to.path === '/login' && session.isLoggedIn && !session.isGuest) return '/'
}
