import { Injectable } from '@angular/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../../auth/auth.service';
// adjust path if needed


@Injectable({
 providedIn: 'root'
})
export class GlobalserviceService {
 private apiUrl = environment.backend_api_url;


 // BehaviorSubjects for shared state
 private userBadgesSubject = new BehaviorSubject<any[]>([]);
 private userCoinsSubject = new BehaviorSubject<any | null>(null);
 private userIdSubject=new BehaviorSubject<any | null>(null);
 // Public observables
 userBadges$ = this.userBadgesSubject.asObservable();
 userCoins$ = this.userCoinsSubject.asObservable();
 userID$=this.userIdSubject.asObservable();
 constructor(private http: HttpClient , private authService:AuthService) {}


 // Load user profile from localStorage
 loadUserProfileFromLocalStorage() {
   const userProfileString = localStorage.getItem('userProfile');
   return userProfileString ? JSON.parse(userProfileString) : null;
 }
//  updateUserID(data: any): void {
//    this.userIdSubject.next(data);
//  }




 // Update coins manually from any component
 updateUserCoins(data: any): void {
   this.userCoinsSubject.next(data);
 }


 // Update badges manually from any component
 updateUserBadges(data: any[]): void {
   this.userBadgesSubject.next(data);
 }


 // Fetch coins from backend and update state
 fetchUserCoins(uid: string): void {
   this.http.get<{ data: any }>(`${this.apiUrl}/user/coins/${uid}`).subscribe({
     next: (res) => {
       this.updateUserCoins(res.data);
     
       console.log('User coins updated:', res.data);
     },
     error: (error: Error) => {
       console.error('Error fetching coins:', error);
     }
   });
 }




//whenerve task is completed , check all task is completed then call this function and if you get 2000 code and success then call getBadeg function so that i can get the latest data
updateBadgeStatus(uid: string, badgeId: number, bstatus: string): any{
 const body = { uid, bid: badgeId, bstatus };
 const headers = { 'Content-Type': 'application/json' };
 let responseData:any;
  this.http.patch<any>(`${this.apiUrl}/user/badge`, body ,{headers}).subscribe({
   next: (res) => {
    responseData=res
    console.log(responseData , res);
   },
   error: (error: Error) => {
     console.error(`Error fetching while updating the badges${badgeId}:`, error);
   }
 })
 return responseData
}


 getBadgeSummaryByUid(uid: string): void {
  
   const headers = { 'Content-Type': 'application/json' };
   this.http.post<{ data: any[] }>(`${this.apiUrl}/user/badges/get`, { uid }, { headers })
     .subscribe({
       next: (res) => {


         this.updateUserBadges(res.data);  // You define this to update your state
         console.log('Raw badge data fetched:', res.data);
       },
       error: (error: Error) => {
         console.error('Error fetching badges:', error);
       }
     });
 }
 
 uuploadFileToBackend(file: any ,uid: string) {
   const formData = new FormData();
   formData.append('image', file);
   formData.append('uid', uid); 
   // Key must match backend expectation
    this.http.post(`${this.apiUrl}/user/image`, formData).subscribe({
     next: (res) => console.log('File uploaded!', res),
     error: (err) => console.error('Upload failed!', err),
   });
 }
 // update image data
 updateFileToBackend(file: any ,uid: string) {
   const formData = new FormData();
   formData.append('image', file);
   // formData.append('uid', uid); 
   // Key must match backend expectation
    this.http.patch(`${this.apiUrl}/user/image/${uid}`, formData).subscribe({
     next: (res) => console.log('File updated!', res),
     error: (err) => console.error('Update failed!', err),
   });
 }

addUserCoinDetails(uid: string) {
  const body = { uid };

  return this.http.post(`${this.apiUrl}/user/coins/add`, body).subscribe({
    next: (res) => console.log('user details added successfully ', res),
    error: (err) => console.error('Failed to add user details in coins table', err),
  });
}

//fetch user image data


getImageByUid(uid: string): Promise<string> {
 return new Promise((resolve, reject) => {
   this.http.get<{ data: any }>(`${this.apiUrl}/user/image/${uid}`)
     .subscribe({
       next: (res: any) => {
         const imageSrc = 'data:image/png;base64,' + res?.data?.image_base64;
         resolve(imageSrc);
       },
       error: (error: any) => {
         console.error('Error fetching image:', error);
         reject(error);
       }
     });
 });
}

// async fetchUserProfile(): Promise<string | void> {
//  try {
//    const user = await this.authService.getUser();
 
//    console.log('user data comming from landing page ::::::', user);
//    if (!user?.email) {
//      console.error('❌ Auth user missing');
//      return;
//    }
//    if(user.uid){
  
//      this.updateUserID(user.uid)
//    }
  
  
//  } catch (error) {
//    console.error('❌ fetchUserProfile error:', error);
//    throw error;
//  }
// }

 }
