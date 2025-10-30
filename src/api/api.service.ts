import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

interface ApiResponse {
  status: string;
  data: {
    user:{
    badgeProgress: never[];
    learningCoins: number;
    progress: number;
    uid: string;
    uname: string;
    email: string;
    func_role: string;
    org_role: string;
    }
  };
}
@Injectable({
  providedIn: 'root'
})
export class ApiService {
  getTaskDetails(arg0: string, arg1: number, arg2: number) {
    throw new Error('Method not implemented.');
  }
  private apiUrl = environment. backend_api_url; // Your API endpoint

  constructor(private http: HttpClient) {}

  getUserProfile(filter: { uid?: string; uname?: string; email?: string }): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/user_entity/get`, { filter });
  }

  getUserBadges(data: { uid: string}): Observable<any[]> {
    return this.http.post<any[]>(`${this.apiUrl}/user_entity/badges/get`, data);
  }

  updateBadgeStatus(badgeId: number, status: string, data: { bid: number; bstatus: string; }): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/user_entity/badge`, data);
  }

  getOroles(uid: string): Observable<string[]> {
    return this.http.post<string[]>(`${this.apiUrl}/user_entity/oroles/get`, { uid });
  }
  
  getAllRoles(): Observable<{ code: number, data: { orid: number,  orlid: number,orname: string }[] }> {
    return this.http.get<{ code: number, data: { orid: number,  orlid: number,orname: string }[] }>(
      `${this.apiUrl}/user_entity/oroles/getAll`
    );
  }
}
