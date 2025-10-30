
import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';

@Injectable({
  providedIn: 'root',
})
export class RoleGuard implements CanActivate {
  private readonly allowedRoles = ['user', 'admin'];

  constructor(
    private keycloakService: KeycloakService,
    private router: Router
  ) {}

  async canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Promise<boolean> {
    try {
      // 🔁 Try to refresh token if it's expiring in the next 30 seconds
      await this.keycloakService.updateToken(30);

      const isAuthenticated = await this.keycloakService.isLoggedIn();
      if (!isAuthenticated) {
        this.router.navigate(['/google']);
        return false;
      }

      // 🔐 Check if user has any of the allowed roles
      const userRoles = this.keycloakService.getUserRoles();
      const hasValidRole = userRoles.some(role => this.allowedRoles.includes(role));

      if (!hasValidRole) {
        console.warn('Access Denied: Insufficient role');
        this.router.navigate(['/google']);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in RoleGuard:', error);
      this.router.navigate(['/google']);
      return false;
    }
  }
}


