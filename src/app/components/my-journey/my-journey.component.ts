import { CommonModule, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, inject, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';

import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { BadgeDetailsPopupComponent } from '../badge-details-popup/badge-details-popup.component';
import { environment } from '../../../environments/environment';
import { LoaderComponent } from "../../loader/loader.component";



interface UserProfile {
 uid: string;
 uname: string;
 email: string;
 project: string;
 department: string;
 image: string;
 learningCoins: number;
 badgeProgress: any[];
}


@Component({
 selector: 'app-my-journey',
 standalone: true,
 imports: [
    CommonModule,
    BadgeDetailsPopupComponent,
    LoaderComponent
],
 templateUrl: './my-journey.component.html',
 styleUrl: './my-journey.component.css',
})
export class MyJourneyComponent {
 isProfilePopupVisible: boolean = false;
 isRewardDetailsVisible = false;
 isNotificationVisible = false;
 timeLeft = '1 Month';
 tabs: string[] = ['Learning Badges', 'Earning Badges', 'Contribution Badges'];
 subTabs: string[] = ['In Progress', 'Assigned', 'Completed'];
 completedBadges: any[] = [];
 allBadges: any[] = [];
 medalCount: any;
 medalQuests: any[] = [];
 badgeTitle: string = '';
 completedQuests: number = 0;
 totalQuests: number = 0;
 currentImageIndex: number = 0;
 isPopupVisible = false;
 activeTab = 'learning';
 activeSubTab = 'In Progress';
 currentPage = 1;
 totalPages = 2;
 showPopup: boolean = false;
 selectedTab: string = 'learning';
 selectedStatus: string = 'In Progress';
 userProfile!: UserProfile;
 uid: string = '';
 imageList: any[] = [];
 activeIndex: number = 0;
 activeImageIndex = 0;
 profileData: { name: string; email: string; department: string; project: string; image: string } | null = null;
 roles: any[] = [];
 badgesByStatus: { [key: string]: any[] } = {
   completed: [],
   inprogress: [],
   assigned: []
 };
 selectedQuests: any[] = [];
 selectedBadge: any = null;
 missionSteps: string[] = [];
 activeStep: number = 0;
 progressPercentage: number = 0;
 hoveredIndex: number | null = null;
 badgeDetails: any[] = [];
 badgeDetailsByStep: { [key: number]: any[] } = {};
 roleData: any[] = [];
 showMedalPopupFlag: boolean = false;
 isTabEnabled: boolean = false;
 isPopupActive: boolean = false;
 inProgressPopupActive: boolean = false;
 assignedPopupActive: boolean = false;
 isProfileDropdownVisible: boolean = false;
 hoveredCompleted = false;
 private hoverTimeout: any;
 private readonly HOVER_DELAY_MS = 0;
isLoading: boolean = true;

 constructor(
   private keycloakService: KeycloakService,
   private router: Router,
   private missionStateService: MissionStateService,
   private badgeService: BadgeServiceService,
   private authService: AuthService,
   private cdr: ChangeDetectorRef
 ) {}


 private datePipe = inject(DatePipe);


 async ngOnInit(): Promise<void> {
   this.loadUserProfile();
   const storedUID = sessionStorage.getItem('uid');
   if (storedUID) {
     this.uid = storedUID;
     if (!this.userProfile?.uid) {
      
     }
     if (this.userProfile?.uid) {
       this.profileData = {
         name: this.userProfile.uname,
         email: this.userProfile.email,
         image: this.userProfile?.image || '/assets/profile_img.png',
         department: this.userProfile?.department || 'N/A',
         project: this.userProfile?.project || 'N/A'
       };
     }
     await this.initializeData();
    
   } 
 }


 loadUserProfile(): void {
   const storedUserProfile = localStorage.getItem('userProfile');
   if (storedUserProfile) {
     this.userProfile = JSON.parse(storedUserProfile);
   } else {
    
   }
 }


 async initializeData(): Promise<void> {
   await this.fetchAllRoles();
   return new Promise((resolve) => {
     this.badgeService.getBadgesByUid(this.uid).subscribe({
       next: (response: any) => {
         if (response && Array.isArray(response.data)) {
           this.badgeDetails = response.data.map((badge: any) => ({
             ...badge,
             imageurl: badge.imageurl || '/assets/default.png'
           }));
          
           this.missionSteps.forEach((_, index) => {
             this.badgeDetailsByStep[index] = this.getBadgeDots(index);
           });
           this.refreshBadges();
           this.cdr.detectChanges();
           resolve();
         } else {
           this.badgeDetails = [];
           this.missionSteps.forEach((_, index) => {
             this.badgeDetailsByStep[index] = [];
           });
           resolve();
         }
       },
       error: (error) => {
         console.error('❌ Error fetching badge details:', error);
         this.badgeDetails = [];
         this.missionSteps.forEach((_, index) => {
           this.badgeDetailsByStep[index] = [];
         });
         resolve();
       }
     });
   });
 }


 async fetchAllRoles(): Promise<void> {
   return new Promise((resolve, reject) => {
     this.badgeService.getAllRoles().subscribe({
       next: (rolesResponse: any) => {
         const roles = rolesResponse.data || [];
         this.missionSteps = roles.map((role: any) => role.orname);
         this.badgeService.getOroles(this.uid).subscribe({
           next: (oroleResponse: any) => {
             const oroleData = oroleResponse.data || [];
             this.roleData = rolesResponse.data.map((role: any) => {
               const matchingOrole = oroleData.find(
                 (oRole: any) => oRole.orname === role.orname
               );
               return {
                 ...role,
                 orlid: matchingOrole ? matchingOrole.orlid : null
               };
             });
               this.isLoading = false;
             resolve();
           },
           error: (oroleErr) => {
             console.error('❌ Error fetching oroles:', oroleErr);
             this.missionSteps = [];
             reject(oroleErr);
           }
         });
       },
       error: (err) => {
         console.error('❌ Error fetching roles:', err);
         this.missionSteps = [];
         reject(err);
       }
     });
   });
 }








 refreshBadges() {
   this.badgeService.getBadgesByUid(this.uid).subscribe((response: any) => {
     if (response && Array.isArray(response.data)) {
       this.allBadges = response.data;
       this.completedBadges = response.data
         .filter((badge: any) => badge.bstatus?.trim().toLowerCase() === 'completed'||'Completed')
         .map((badge: any) => ({
           ...badge,
           completedAt: this.datePipe.transform(badge.unlocked_at, 'dd MMM yyyy') || 'N/A',
           btype: this.getBadgeTypeByStatus(badge.bstatus)
         }));
       this.missionSteps.forEach((_, index) => {
         this.badgeDetailsByStep[index] = this.getBadgeDots(index);
       });
       this.cdr.detectChanges();
     } else {
       console.error("❌ Data is not an array or is missing.");
       this.completedBadges = [];
     }
   });
 }


 getBadgeTypeByStatus(bstatus: string, btype?: string): string {
   if (btype) return btype.toLowerCase().trim();
   switch (bstatus.toLowerCase().trim()) {
     case 'Completed':
       return 'learning';
     case 'Assigned':
       return 'earning';
     case 'In Progress':
       return 'contribution';
     default:
       return 'unknown';
   }
 }



isGoldenStar(index: number): boolean {
   if (index === 0) {
     return true;
   }
   const selectedRole = this.missionSteps[index];
   const storedGoldenStars = JSON.parse(localStorage.getItem('goldenStars') || '{}');
   if (storedGoldenStars[selectedRole]) {
     return true;
   }
   const selectedRoleId = this.roleData?.find(
     (role: any) => role.orname === selectedRole
   )?.orlid;
   if (!selectedRoleId) {
     return false;
   }
   const roleBadges = this.badgeDetails?.filter(
     (badge) => badge.orlid === selectedRoleId
   );
   const allRoleBadgesCompleted = roleBadges?.length > 0 &&
     roleBadges.every(
       (badge) => badge.bstatus?.toLowerCase() === 'completed' ||
                  badge.bstatus?.toLowerCase() === 'in progress'
     );
   if (allRoleBadgesCompleted) {
     storedGoldenStars[selectedRole] = true;
     localStorage.setItem('goldenStars', JSON.stringify(storedGoldenStars));
   }
   return allRoleBadgesCompleted;
 }



 getBadgeDots(index: number): any[] {
   const selectedRole = this.missionSteps[index];
   const selectedRoleId = this.roleData?.find(
     (role: any) => role.orname === selectedRole
   )?.orlid;
   if (!selectedRoleId) {
     console.warn(`No role ID found for role: ${selectedRole}`);
     return [];
   }
   const roleBadges = this.badgeDetails?.filter(
     (badge) => badge.orlid === selectedRoleId
   ) || [];
   return roleBadges;
 }


 getDotPosition(index: number, totalBadges: number): string {
   if (totalBadges <= 1) {
     return '50%';
   }
   const spacing = 100 / (totalBadges + 1);
   return `${(index + 1) * spacing}%`;
 }


 getBadgeCount(bstatus: string): number {
   if (!this.completedBadges || this.completedBadges.length === 0) {
     return 0;
   }
   return this.completedBadges.filter(badge =>
     badge.bstatus?.trim().toLowerCase() === bstatus.toLowerCase()
   ).length;
 }


 getTotalBadgeCount(): number {
   return this.allBadges?.length || 0;
 }


 getProgressWidth(index: number): string {
   const completedBadges = this.getCompletedBadgesCount(index);
   const totalBadges = 5;
   const progressPercentage = (completedBadges / totalBadges) * 100;
   return `${progressPercentage}%`;
 }


 getCompletedBadgesCount(index: number): number {
   const relevantBadges = this.completedBadges.filter(
     (badge: any) => badge.rindex === index
   );
   return relevantBadges.length;
 }


 getDotPositionForAllBadges(index: number): number {
   const totalBadges = this.allBadges.length;
   return (index / (totalBadges - 1)) * 100;
 }


 getOverallProgressWidth(): string {
   const totalSteps = this.missionSteps.length;
   const currentStep = this.missionSteps.findIndex((step, i) => this.isGoldenStar(i));
   return `${((currentStep + 1) / totalSteps) * 100}%`;
 }


 getShiftAmount(index: number): number {
   const badgeCount = this.badgeDetails?.length;
   console.log("badge count is ", badgeCount);
   const baseShift = 5; // Base shift value in vw
   const shiftPerBadge = 3; // Additional shift per badge in vw
   return badgeCount > 0 ? baseShift + (badgeCount - 1) * shiftPerBadge : baseShift;
 }
 getbadgelength(index: number): number {
   const badgeCount = this.badgeDetails?.length;
   const baseShift = 8; // Base shift value in vw
   const shiftPerBadge = 2; // Additional shift per badge in vw
   const totalshift= badgeCount > 4? baseShift + (badgeCount - 4) * shiftPerBadge : baseShift;
   console.log("total shift is ", totalshift);
  return totalshift;
 }


 getLineScale(index: number): number {
   const badgeCount = this.badgeDetailsByStep[index]?.length || 0;
   console.log("badgedeatils bystep is ", this.badgeDetailsByStep);
   const baseScale = 5; // Base scale factor from original CSS
   const scalePerBadge = 0.3; // Additional scale per badge
   return badgeCount > 0 ? baseScale + (badgeCount - 1) * scalePerBadge : baseScale;
 }


 showBadgeDetails(index: number): void {
   if (this.isPopupActive) return;
   clearTimeout(this.hoverTimeout);
   this.hoveredIndex = index;
   this.hoveredCompleted = true;
   this.badgeDetails = this.badgeDetailsByStep[index] || [];
   this.cdr.detectChanges();
 }


 hideBadgeDetails(): void {
   if (this.isPopupActive) return;
   this.hoveredIndex = null;
   this.hoveredCompleted = false;
   this.cdr.detectChanges();
 }


 onBadgeHover(badge: any, index: number): void {
   clearTimeout(this.hoverTimeout);
   this.hoveredIndex = index;
   this.hoveredCompleted = true;
   this.badgeDetails = this.badgeDetailsByStep[index] || [];
   this.cdr.detectChanges();
 }


 onBadgeLeave(): void {
   this.hoverTimeout = setTimeout(() => {
     if (!this.isPopupActive) {
       this.hoveredIndex = null;
       this.hoveredCompleted = false;
       this.cdr.detectChanges();
     }
   }, this.HOVER_DELAY_MS);
 }


 onBadgeClick(badge: any): void {
  
   if (!badge || !badge.bstatus) return;
   this.selectedBadge = badge;
   this.isPopupActive = true;
   if (badge.bstatus.toLowerCase() === 'completed') {
     this.fetchQuestDetails(badge.bid);
   } else {
     this.medalQuests = [];
   }
 }


 showMedalPopup(badge: any): void {
   if (!this.uid) {
     console.error('❌ User ID not found!');
     return;
   }
   if (!badge || !badge.bid) {
     console.warn('⚠️ Invalid badge data!');
     return;
   }
   this.selectedBadge = badge;
   this.isPopupActive = true;
   this.fetchQuestDetails(badge.bid);
 }


 


 closeMedalPopup(): void {
   this.showMedalPopupFlag = false;
   this.isPopupActive = false;
   this.selectedBadge = null;
   this.cdr.detectChanges();
 }


 keepHovering(index: number): void {
   clearTimeout(this.hoverTimeout);
   this.hoveredIndex = index;
   this.hoveredCompleted = true;
   this.badgeDetails = this.badgeDetailsByStep[index] || [];
   this.cdr.detectChanges();
 }


 stopHovering(): void {
   this.hoverTimeout = setTimeout(() => {
     if (!this.isPopupActive) {
       this.hoveredIndex = null;
       this.hoveredCompleted = false;
       this.cdr.detectChanges();
     }
   }, this.HOVER_DELAY_MS);
 }


 @HostListener('document:click', ['$event'])
 onDocumentClick(event: MouseEvent): void {
   const target = event.target as HTMLElement;
   const clickedInside = target.closest('.progress-line-container') ||
                        target.closest('.badge-details') ||
                        target.closest('.badge-dot') ||
                        target.closest('.mission-step');
   if (!clickedInside && !this.isPopupActive) {
     clearTimeout(this.hoverTimeout);
     this.hoveredIndex = null;
     this.hoveredCompleted = false;
     this.cdr.detectChanges();
   }
 }


 fetchQuestDetails(bid: number): void {
   this.badgeService.getQuestsForBadge(this.uid, bid).subscribe(
     (questResponse) => {
       if (questResponse && questResponse.length > 0) {
         this.medalQuests = questResponse.map((quest: any) => ({
           title: quest.qname,
           startDate: quest.startDate,
           completedDate: quest.completedDate,
           timeTaken: this.calculateTimeTaken(quest.startDate, quest.completedDate),
           reward: quest.reward || 0
         }));
       } else {
         this.medalQuests = [];
       }
       this.showMedalPopupFlag = true;
       this.cdr.detectChanges();
     },
     (error) => console.error('❌ Error fetching quests:', error)
   );
 }


 calculateTimeTaken(startDate: string, completedDate: string): string {
   if (!startDate || !completedDate) return 'N/A';
   const start = new Date(startDate);
   const end = new Date(completedDate);
   const diffInDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
   return diffInDays > 0 ? `${diffInDays} days` : 'Less than a day';
 }


 resumeMission(badge: any): void {
   console.log(`Resuming mission for badge: ${badge.name}`);
 }


 get filteredBadges() {
   return this.badgeDetails.filter((badge) => badge.bstatus?.toLowerCase() === this.selectedStatus.toLowerCase());
 }







}

