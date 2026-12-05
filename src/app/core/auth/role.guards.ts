import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService, ROLE_IDS } from './auth.service';

/**
 * Permite acesso exclusivo às telas de configuração do Administrador (roleId = 1).
 * Usuários não autenticados são levados ao /login; outros perfis vão para sua rota padrão.
 */
export const adminGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.ensureVerifiedUser().pipe(
    map((user) => {
      if (!user) {
        return router.createUrlTree(['/login']);
      }
      if (user.roleId !== ROLE_IDS.ADMIN) {
        return router.createUrlTree([authService.getDefaultRouteForRole(user.roleId)]);
      }
      return true;
    }),
  );
};

/**
 * Bloqueia o Administrador (roleId = 1) de visualizar telas operacionais de Professor/Coordenador,
 * redirecionando-o sempre para /admin/courses.
 */
export const nonAdminGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.ensureVerifiedUser().pipe(
    map((user) => {
      if (!user) {
        return router.createUrlTree(['/login']);
      }
      if (user.roleId === ROLE_IDS.ADMIN) {
        return router.createUrlTree(['/admin/courses']);
      }
      return true;
    }),
  );
};
