import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { KeycloakService } from 'keycloak-angular';
import { Observable } from 'rxjs';
import { lastValueFrom } from 'rxjs';  
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  public uid: string = '';  // 🔹 UID stored in memory

  constructor(
    private keycloakService: KeycloakService,
    private http: HttpClient
  ) {}

// here you can find all the business logic of keycloak and how to access token and find the payload from token{uid}


  async getUser(): Promise<any> {
    try {
      const isLoggedIn = await this.keycloakService.isLoggedIn();
      if (!isLoggedIn) return null;

      const keycloakInstance = this.keycloakService.getKeycloakInstance();
      const token = keycloakInstance?.token;
      const userEmail = keycloakInstance?.idTokenParsed?.['email'];

      if (!token || !userEmail) return null;

      await this.keycloakService.updateToken();

      const userData = await this.fetchUserDetailsFromBackend(userEmail, token);
      console.log("user details fetching from auth service " , userData)
      if (userData?.uid) {
        this.uid = userData.uid;  
        sessionStorage.setItem('uid', this.uid);  // ✅ Store UID in `sessionStorage`
      }
      console.log('User data:', userData);
      return userData;
    } catch (error) {
      console.error('Error fetching user details:', error);
      return null;
    }
  }

  getStoredUID(): string | null {
    return sessionStorage.getItem('uid');  // 🔹 Retrieve UID from `sessionStorage`
  }



  // here i am fetching user details 
  private async fetchUserDetailsFromBackend(email: string, token: string): Promise<any> {
    const url = `${environment.backend_api_url}/user/get`;

    try {
      const response = await lastValueFrom(
        this.http.post<any>(url, { filter: { email } }, 
          { headers: new HttpHeaders().set('Authorization', `Bearer ${token}`) }) // in backend currently i am not using the token for authorization/authentication
      );

      if (response.code === 2000) {
        console.log('✅ User data fetched successfully from the backend:', response);
        return response.data; 
      } else {
        console.error('❌ Error fetching user data from the backend');
        return null;
      }
    } catch (error) {
      console.error('❌ Error fetching user data from backend API:', error);
      return null;
    }
  }
}
