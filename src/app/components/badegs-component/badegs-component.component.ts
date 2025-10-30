import {
 Component,
 EventEmitter,
 inject,
 Input,
 Output,
 OnDestroy,
 OnInit,
} from '@angular/core';
import { AuthService } from '../../../auth/auth.service';
import { CommonModule, DatePipe } from '@angular/common';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { Router, RouterModule } from '@angular/router';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { Observable, Subject, takeUntil } from 'rxjs';
import { ChangeDetectorRef } from '@angular/core';


interface UserProfile {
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
 selector: 'app-badges-component', // renamed from badegs
 standalone: true,
 imports: [CommonModule, RouterModule],
 templateUrl: './badegs-component.component.html', // renamed file accordingly
 styleUrls: ['./badegs-component.component.css'], // fixed 'styleUrl' to 'styleUrls'
})
export class BadegsComponentComponent implements OnInit, OnDestroy {
 private unsubscribe$ = new Subject<void>();
 userBadges$!: Observable<any[]>;
 completedBadges: any[] = [];
 allBadges: any[] = [];


 userProfile: UserProfile | null = null;
 profileData: ProfileData | null = null;
 uid: string = '';


 totalBadgesCount: number = 0;
 completedBadgeCount: number = 0;


 private datePipe = inject(DatePipe);
 private router = inject(Router);


 constructor(
   private badgeService: BadgeServiceService,
   private authService: AuthService,
   private globalService: GlobalserviceService,
   private cdRef: ChangeDetectorRef
 ) {
   this.userBadges$ = this.globalService.userBadges$;
 }


 async ngOnInit(): Promise<void> {
   const uuid = sessionStorage.getItem('uid');
   if(uuid){
     this.uid=uuid; 
  
     this.globalService.getBadgeSummaryByUid(this.uid);
   }
    


   this.userBadges$.pipe(takeUntil(this.unsubscribe$)).subscribe((badges) => {
     if (badges && Array.isArray(badges)) {
       this.totalBadgesCount = badges.length;
      
       this.completedBadgeCount = badges.filter(
         (b) => b.bstatus === 'Completed'
       ).length;
       this.cdRef.detectChanges();
     }
   });
 }


 ngOnDestroy(): void {
   this.unsubscribe$.next();
   this.unsubscribe$.complete();
 }


 refreshBadges(): void {
   if (!this.userProfile?.uid) {
     console.error('❌ UID is missing. Badges cannot be fetched.');
     return;
   }
    this.badgeService.getBadgesByUid(this.uid).subscribe({
   
     next: (response: any) => {
       if (response && Array.isArray(response.data)) {
         this.allBadges = response.data;


         this.completedBadges = response.data
           .filter(
             (badge: any) =>
               badge.bstatus?.trim().toLowerCase() === 'completed'
           )
           .map((badge: any) => ({
             ...badge,
             completedAt:
               this.datePipe.transform(badge.unlocked_at, 'dd MMM yyyy') ||
               'N/A',
             btype: this.getBadgeTypeByStatus(badge.bstatus),
           }));


         console.log('Total badges:', this.allBadges.length);
         console.log('Total completed badges:', this.completedBadges.length);
       } else {
         console.warn('⚠️ No badges found.');
         this.completedBadges = [];
         this.allBadges = [];
       }
     },
     error: (error) => {
       console.error('❌ Error fetching badges:', error);
       this.completedBadges = [];
       this.allBadges = [];
     },
   });
 }


 private badgeTypeMap: Record<string, string> = {
   completed: 'learning',
   assigned: 'earning',
   inprogress: 'contribution',
 };


 getBadgeTypeByStatus(bstatus: string, btype?: string): string {
   if (btype) return btype.toLowerCase().trim();


   return this.badgeTypeMap[bstatus.toLowerCase().trim()] || 'unknown';
 }


 public getBadgeCount(bstatus: string): number {
   if (!this.completedBadges || this.completedBadges.length === 0) {
     console.warn(`⚠️ No completed badges found for status: ${bstatus}`);
     return 0;
   }
   return this.completedBadges.filter(
     (badge) => badge.bstatus?.trim().toLowerCase() === bstatus.toLowerCase()
   ).length;
 }


 public getTotalBadgeCount(): number {
   return this.allBadges?.length || 0;
 }


 showLearningBadge() {
   this.router.navigate(['/home/learning-badges']);
 }
}


