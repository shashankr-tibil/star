import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Badge } from '../../badge';
import { UserCoins } from '../coinsservice/coin.service';

export interface ApiResponse {
  status: string;
  data: {
    user: {
      badgeProgress: never[];
      learningCoins: number;
      progress: number;
      uid: string;
      uname: string;
      email: string;
      func_role: string;
      org_role: string;
    };
  };
}

@Injectable({
  providedIn: 'root'
})
export class BadgeServiceService {
  private badges: Badge[] = [
    { id: '1', name: 'Badge 1', image: '/assets/badge1.png', status: 'locked' },
    { id: '2', name: 'Badge 2', image: '/assets/badge2.png', status: 'locked' },
    // Add more badges
  ];
  private apiUrl = environment.backend_api_url;
  selectedBadge: Badge | null = null;

  constructor(private http: HttpClient) {}

  // User Profile Methods
  getUserProfile(filter: { uid?: string; uname?: string; email?: string }): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/user/get`, { filter });
  }

  getOroles(uid: string): Observable<string[]> {
    return this.http.post<string[]>(`${this.apiUrl}/user/org/role/get`, { uid });
  }

  getAllRoles(): Observable<{ code: number, data: { orid: number, orlid: number, orname: string }[] }> {
    return this.http.get<{ code: number, data: { orid: number, orlid: number, orname: string }[] }>(
      `${this.apiUrl}/user/org/roles/getAll`      
    );
  }

  // Badge-Related Methods
  getBadgesByUid(uid: string): Observable<any> {
    const headers = { 'Content-Type': 'application/json' };
    return this.http.post(`${this.apiUrl}/user/badges/get`, { uid }, { headers });
  }

  getQuestsForBadge(uid: string, bid: number): Observable<any[]> {
    return this.http.post<any[]>(`${this.apiUrl}/user/badge/quests/get`, { uid, bid });
  }

  updateBadgeImage(uid: string, bid: number, imageurl: string) {
    const apiUrl = `${this.apiUrl}/user/badges/${bid}/image`;
    return this.http.patch(apiUrl, { imageurl });
  }

  updateBadgeStatus(uid: string, badgeId: number, bstatus: string): Observable<any> {
    const body = { uid, bid: badgeId, bstatus };
    return this.http.patch<any>(`${this.apiUrl}/user/badge`, body);
  }

  // Quest and Task Methods
  getTaskDetails(uid: string, badgeId: number, questId: number): Observable<any> {
    const body = { uid, bid: badgeId, qid: questId };
    return this.http.post<any>(`${this.apiUrl}/user/badge/quest/tasks/get`, body);
  }

  updateQuestStatus(uid: string, questId: number, qstatus: string) {
    const body = { uid, qid: questId, qstatus };
    return this.http.patch(`${this.apiUrl}/user/badge/quest`, body);
  }

  // updateTaskStatus(uid: string, badgeId: number, questId: number, tid: number, tstatus: string ,ttype?:any , image?:any) {
  //     console.log("file to be uploaded is :", image);
  //   const body = { uid, bid: badgeId, qid: questId, tid, tstatus , ttype, image};
  //   return this.http.patch(`${this.apiUrl}/user/badge/quest/task`, body);
  // }
  updateTaskStatus(
  uid: string,
  badgeId: number,
  questId: number,
  tid: number,
  tstatus: string,
  ttype?: any,
  image?: File|null|any
) {

  const formData = new FormData();
  formData.append("uid", uid);
  formData.append("bid", badgeId.toString());
  formData.append("qid", questId.toString());
  formData.append("tid", tid.toString());
  formData.append("tstatus", tstatus);
  if (ttype) formData.append("ttype", ttype);
   formData.append("image", image);  // ✅ real file attached

  return this.http.patch(`${this.apiUrl}/user/badge/quest/task`, formData);
}


  // Coin Management
  updateUserCoins(uid: string, ttype: string, coins: number) {
    return this.http.patch(`${this.apiUrl}/user/coins`, { uid, ttype, coins });
  }

  getUserCoins(uid: string): Observable<UserCoins> {
    return this.http.get<UserCoins>(`${this.apiUrl}/user/coins/${uid}`);
  }

  // Local Badge Management
  getLockedBadges() {
    return this.badges.filter(badge => badge.status === 'locked');
  }

  getUnlockedBadges() {
    return this.badges.filter(badge => badge.status === 'unlocked');
  }

  unlockBadge(id: string) {
    const badge = this.badges.find(b => b.id === id);
    if (badge) {
      badge.status = 'unlocked';
    }
  }
}