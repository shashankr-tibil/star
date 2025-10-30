import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-google',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './google.component.html',
  styleUrls: ['./google.component.css'],
})
export class GoogleComponent {
  stars: Array<{ left: string; top: string }> = [];

  constructor(
    private keycloakService: KeycloakService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.handlePostLoginRedirection();
  }

  async onGoogleLogin(): Promise<void> {
    localStorage.clear();
    try {
      const baseUrl = environment.loginUrl;
      const keycloakBaseUrl = await this.keycloakService
        .getKeycloakInstance()
        .createLoginUrl({
          idpHint: 'google',
          redirectUri: baseUrl,
        });
      const modifiedUrl = keycloakBaseUrl.includes('?')
        ? `${keycloakBaseUrl}&prompt=select_account`
        : `${keycloakBaseUrl}?prompt=select_account`;
      window.location.href = modifiedUrl;
    } catch (error) {
      console.error('Login failed:', error);
    }
  }

  private async handlePostLoginRedirection(): Promise<void> {
    try {
      const isLoggedIn = await this.keycloakService.isLoggedIn();
      if (isLoggedIn) {
        const userRoles = this.keycloakService.getUserRoles();
        if (userRoles.includes('admin')) {
          this.router.navigate(['/avatar']);
        } else if (userRoles.includes('user')) {
          this.router.navigate(['/home']);
        } else {
          console.error('No recognized roles. Staying on the current page.');
        }
      }
    } catch (error) {
      console.error('Error during role-based redirection:', error);
    }
  }
}
