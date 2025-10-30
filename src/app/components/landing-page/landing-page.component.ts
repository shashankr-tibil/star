import { CommonModule, DatePipe } from '@angular/common';
import {
 ChangeDetectorRef,
 Component,
 ElementRef,
 HostListener,
 inject,
 OnInit,
 ViewChild,
} from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MissionButtonGroupComponent } from '../mission-button-group/mission-button-group.component';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { ProfileViewComponent } from '../profile-view/profile-view.component';
import { AuthService } from '../../../auth/auth.service';
import { CoinsDisplayComponent } from '../coins-display/coins-display.component';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { firstValueFrom, interval, Observable, Subject, Subscription, takeUntil } from 'rxjs';
import { SmileyMeterComponent } from '../smiley-meter/smiley-meter.component';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { CoinService } from '../../services/coinsservice/coin.service';
import { KeycloakService } from 'keycloak-angular';
import { environment } from '../../../environments/environment';
import { BadegsComponentComponent } from '../badegs-component/badegs-component.component';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
export interface UserProfile {
 project: string;
 department: string;
 image: string;
 uid: string;
 uname: string;
 email: string;
 learningCoins: number;
 badgeProgress: any[];
}
export interface ProfileData {
 name: string;
 email: string;
 image?: string;
 department?: string;
 project?: string;
}


@Component({
 selector: 'app-landing-page',
 standalone: true,
 imports: [
   RouterOutlet,
   CommonModule,
   MissionButtonGroupComponent,
   ProfileViewComponent,
   CoinsDisplayComponent,
   SmileyMeterComponent,
   NotificationPopupComponent,
   BadegsComponentComponent,
   RouterModule,
 ],
 templateUrl: './landing-page.component.html',
 styleUrl: './landing-page.component.css',
})
export class LandingPageComponent implements OnInit {
 learningCoins: number = 0; // when we are updating earning and contribution coins then make this an obj
 response: any;
 missionSteps: string[] = [];
 activeStep: number = 0;
 progressPercentage = 0;
 isProfilePopupVisible = false;
 isEditProfileVisible = false;
 isRewardDetailsVisible = false;
 isNotificationVisible = false;
 activeTab = 'learning';
 activeSubTab = 'inProgress';
 currentPage = 1;
 totalPages = 2;
 showPopup = false;
 selectedTab = 'learning';
 selectedStatus = 'inProgress';
 selectedMission = '';
 userProfile: UserProfile | null = null;
 profileData: ProfileData | null = null;
 uid: string = '';
 isLoading = true;
 learningThresholds = [0, 1000, 2000, 3000, 5000]; // Define learning coins required for each role
 // Adjust these values based on logic
 completedBadges: any[] = [];
 allBadges: any[] = [];
 isProfileDropdownVisible: boolean = false;
 oroleBadges: { orlid: number; bstatus: string }[] = [];
 // basePositions: number[] = [21, 32, 43, 54, 66 , 77]; // Adjust based on how many roles you have
 // roleThresholds: number[] = [21, 22, 23, 24, 25]; // These should be the actual role IDs (like Solution Trainee = 1)
 basePositions: number[] = [8, 26, 44, 62, 80];
 roleThresholds: number[] = [21, 22, 23, 24, 25];
 astronautPosition: string = '8%'; // Default starting position
 roleBadgeCounts: { [roleName: string]: number } = {};
 userBadges: any[] = [];
 roleIdNameMap: { [orlid: string]: string } = {};
 profileImage: any;


 private refreshSubscription: Subscription | null = null;
private unsubscribe$ = new Subject<void>();
 private datePipe = inject(DatePipe);
 userID$!: Observable<any[]>;
 constructor(
   private router: Router,
   private globalService: GlobalserviceService,
   private missionStateService: MissionStateService,
   private authService: AuthService,
   private badgeService: BadgeServiceService,
   private coinService: CoinService,
   private keycloakService: KeycloakService,
   private http: HttpClient,
    private cdRef: ChangeDetectorRef
 ) {
   this.userID$=this.globalService.userID$
 }


 async ngOnInit(): Promise<void> {
  
   this.loadUserProfile();


   if (!this.userProfile?.uid) {
     await this.fetchUserProfile(); // Ensures user profile is set before fetching data
   }


   if (this.userProfile?.uid) {
     this.getImage(this.userProfile?.uid);
     this.uploadImage(this.userProfile?.uid);
   
     this.initializeUserCoins(this.userProfile?.uid); // Initialize user coins


     this.profileData = {
       name: this.userProfile.uname,
       email: this.userProfile.email,
       image: this.userProfile?.image || '/assets/profile_img.png',
       department: this.userProfile?.department || 'N/A',
       project: this.userProfile?.project || 'N/A',
     };
     this.refreshBadges();
     console.log(this.userProfile);
   } else {
     console.warn(
       '❗ User profile not found. Coins and badges cannot be fetched.'
     );
   }


   // No dependency on coins
 }


 refreshBadges(): void {
   if (!this.userProfile?.uid) {
     console.error('❌ UID is missing. Badges cannot be fetched.');
     return;
   }
 }


 loadUserProfile(): void {
   // Load from localStorage to minimize API calls
   const storedUserProfile = localStorage.getItem('userProfile');


   if (storedUserProfile) {
     this.userProfile = JSON.parse(storedUserProfile);
    this.fetchUserId()
     console.warn(this.userProfile)
   } else {
     this.fetchUserProfile();
   
     this.fetchUserId();
   }
 }
 fetchUserId(){
   //
   // this.globalService.fetchUserProfile();
    // this.userID$
   // .pipe(takeUntil(this.unsubscribe$))
   // .subscribe(user => {
   //   if (user) {
   //      //ntg to do
    
   //     this.cdRef.detectChanges();
   //   }
   // });
 }


 async fetchUserProfile(): Promise<string | void> {
   try {
     const user = await this.authService.getUser();
     console.log('user data comming from landing page ::::::', user);
     if (!user?.email) {
       console.error('❌ Auth user missing');
       return;
     }


     this.response = await this.badgeService
       .getUserProfile({ email: user.email })
       .toPromise();


     if (!this.response) {
       console.error('❌ API returned undefined response.');


       return;
     }


     if (this.response.code === 2000 && this.response?.data) {
       const apiUser = this.response.data;
       console.log('🎯 User Profile Response ------:', apiUser);


       this.uid = apiUser.uid;
       this.userProfile = {
         uid: this.uid,
         uname: apiUser.uname,
         email: apiUser.email,
         image: this.userProfile?.image || '/assets/default-avatar.png',
         department: this.userProfile?.department || 'N/A',
         project: this.userProfile?.project || 'N/A',
         learningCoins: 0,
         badgeProgress: [],
       };


       localStorage.setItem('userProfile', JSON.stringify(this.userProfile));


       return this.uid; // 🔹 Critical fix — return UID
     } else {
       console.error('❌ API returned unexpected data format:', this.response);
     }
   } catch (error) {
     console.error('❌ fetchUserProfile error:', error);
     throw error;
   }
 }


 async uploadImage(uid: string) {
   const imagePath = 'assets/profile_img.png'; // relative path for Angular assets
   try {
     console.log('Requesting image:', imagePath);
     const blob = await firstValueFrom(
       this.http.get(imagePath, { responseType: 'blob' })
     );
     if (!blob || !(blob instanceof Blob)) {
       throw new Error('Failed to retrieve image blob.');
     }
     const file = new File([blob], 'profile_img.png', {
       type: blob.type || 'image/png',
     });
     console.log('Image converted to file:', file);
     this.globalService.uuploadFileToBackend(file, uid);
   } catch (error: any) {
     console.error('🚨 Error during image blob fetch or conversion:', error);
   }
 }
initializeUserCoins(uid: string):any{
try {
  this.globalService.addUserCoinDetails(uid)

} catch (error) {
  console.log('Error initializing user details in coins table:', error);
}
}

 @ViewChild('dropdownRef') dropdownRef!: ElementRef;
 toggleProfileDropdown() {
   this.isProfileDropdownVisible = !this.isProfileDropdownVisible;
 }
 @HostListener('document:click', ['$event'])
 onClickOutside(event: MouseEvent) {
   if (
     this.isProfileDropdownVisible &&
     this.dropdownRef &&
     !this.dropdownRef.nativeElement.contains(event.target)
   ) {
     this.isProfileDropdownVisible = false;
   }
 }
 showProfilePopup(): void {
   this.isProfilePopupVisible = true;
 }
 logout() {
   this.keycloakService.logout(environment.logoutRedirectUrl);
 }
 hideProfilePopup() {
   this.isProfilePopupVisible = false;
 }




 toggleNotifications() {
   this.isNotificationVisible = !this.isNotificationVisible;
 }
 async getImage(uid: string) {
   try {
     const res = await this.globalService.getImageByUid(uid);
     console.log('res is', res);
     this.profileImage = res;
   } catch (error) {
     console.log('something went wrong', error);
   }
 }

 showLogoutPopup = false;

openLogoutConfirmation() {
  this.showLogoutPopup = true;
}

cancelLogout() { 
  this.showLogoutPopup = false;
}

confirmLogout() {
  this.showLogoutPopup = false;
  this.keycloakService.logout(environment.logoutRedirectUrl);
}

}