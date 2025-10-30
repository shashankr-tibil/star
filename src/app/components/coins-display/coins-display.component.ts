import { Component, OnInit, OnDestroy, ChangeDetectorRef, Input } from '@angular/core';
import { CoinService } from '../../services/coinsservice/coin.service';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../auth/auth.service';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { FormsModule } from '@angular/forms';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';


@Component({
 selector: 'app-coins-display',
 standalone: true,
 imports: [CommonModule, FormsModule],
 templateUrl: './coins-display.component.html',
 styleUrls: ['./coins-display.component.css']
})
export class CoinsDisplayComponent implements OnInit, OnDestroy {
 learningCoins: number = 0;
 earningCoins = 0;
 contributionCoins = 0;
 completedBadgeCount = 0;


 uid: string = '';
 @Input() updatedlearningCoins!: number;
 private unsubscribe$ = new Subject<void>();


 userCoins$!: Observable<any>;
  ngOnChanges: any;


 constructor(
   public coinService: CoinService,
   private authService: AuthService,
   private badgeService: BadgeServiceService,
   private cdRef: ChangeDetectorRef,
   private globalService: GlobalserviceService
 ) {
   this.userCoins$ = this.globalService.userCoins$;
 }


 ngOnInit(): void {
   const uuid = sessionStorage.getItem('uid');
   if(uuid){
   
     this.uid=uuid;
  
     this.globalService.fetchUserCoins(this.uid);
    
   }
   const userProfile = localStorage.getItem('userProfile');
   // if (!userProfile) return;


   // const parsedProfile = JSON.parse(userProfile);
   // this.uid = parsedProfile.uid;
   if (!this.uid) return;


   // ✅ Fetch coins and badges
   // this.globalService.fetchUserCoins(this.uid);
   // this.globalService.fetchUserBadges(this.uid);


   // ✅ NEW: Subscribe to userCoins$ from GlobalService
   this.userCoins$
     .pipe(takeUntil(this.unsubscribe$))
     .subscribe(coins => {
       if (coins) {
         this.learningCoins = coins.total_learning_coins || 0;
         this.earningCoins = coins.total_earning_coins || 0;
         this.contributionCoins = coins.total_contribution_coins || 0;
         this.cdRef.detectChanges();
       }
     });


   // ✅ Subscribe to completed badges
   this.globalService.userBadges$
     .pipe(takeUntil(this.unsubscribe$))
     .subscribe(badges => {
       if (badges && Array.isArray(badges)) {
         this.completedBadgeCount = badges.filter(b => b.bstatus === 'Completed').length;
         this.cdRef.detectChanges();
       }
     });
 }


 ngOnDestroy(): void {
   this.unsubscribe$.next();
   this.unsubscribe$.complete();
 }
}



