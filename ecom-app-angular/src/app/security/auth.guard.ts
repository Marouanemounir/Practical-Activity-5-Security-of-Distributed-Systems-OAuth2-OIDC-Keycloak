import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { AuthGuardData, createAuthGuard } from 'keycloak-angular';

/**
 * Same role as the KeycloakAuthGuard of the course: force the login when the user is not
 * authenticated, then compare the realm roles of the token with route.data['roles'].
 */
const isAccessAllowed = async (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
  authData: AuthGuardData,
): Promise<boolean | UrlTree> => {
  // inject() must run synchronously, before the first await
  const router = inject(Router);
  const { authenticated, grantedRoles, keycloak } = authData;

  if (!authenticated) {
    await keycloak.login({ redirectUri: window.location.origin + state.url });
    return false;
  }

  const requiredRoles: string[] = route.data['roles'] ?? [];
  if (requiredRoles.length === 0) return true;

  const hasRole = requiredRoles.every((role) => grantedRoles.realmRoles.includes(role));
  return hasRole ? true : router.parseUrl('/not-authorized');
};

export const authGuard = createAuthGuard<CanActivateFn>(isAccessAllowed);
