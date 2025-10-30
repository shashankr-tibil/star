import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { BadgeServiceService } from '../badgesservice/badge-service.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface UserCoins {
  assessmentCoins: any;
  learningCoins: number;
  contributionCoins: number;
  earningCoins: number;
  total_learning_coins: number;
  total_earning_coins: number;
  total_contribution_coins: number;
}

@Injectable({
  providedIn: 'root'
})
export class CoinService {
  static getLearningCoins$(): any {
    throw new Error('Method not implemented.');
  }
  public learningCoinsSubject = new BehaviorSubject<number>(0);
  private earningCoinsSubject = new BehaviorSubject<number>(0);
  private contributionCoinsSubject = new BehaviorSubject<number>(0);

  // Observables
  learningCoins$ = this.learningCoinsSubject.asObservable();
  earningCoins$ = this.earningCoinsSubject.asObservable();
  contributionCoins$ = this.contributionCoinsSubject.asObservable();

  private apiUrl = environment. backend_api_url;

 // ✅ Ensure `initCoinValues()` is called on service initialization
constructor(private badgeService: BadgeServiceService, private http: HttpClient) {
  this.initCoinValues();  
}


  // ✅ Initialize Coins from `sessionStorage` on Service Load
  initCoinValues() {
    const storedLearningCoins = Number(sessionStorage.getItem('learningCoins')) || 0;
    const storedEarningCoins = Number(sessionStorage.getItem('earningCoins')) || 0;
    const storedContributionCoins = Number(sessionStorage.getItem('contributionCoins')) || 0;

    this.learningCoinsSubject.next(storedLearningCoins);
    this.earningCoinsSubject.next(storedEarningCoins);
    this.contributionCoinsSubject.next(storedContributionCoins);
  }

  // ✅ Updated Coin Update Logic with Storage Persistence
  updateCoins(uid: string, ttype: string, coins: number): void {
    if (!uid) return;
  
    let coinType = ttype === 'Assessment' ? 'Learning' : ttype;

    if (coinType === 'Learning') {
      const newTotal = this.learningCoinsSubject.value + coins;
      this.learningCoinsSubject.next(newTotal);
      sessionStorage.setItem('learningCoins', newTotal.toString());
    } else if (coinType === 'Earning') {
      const newTotal = this.earningCoinsSubject.value + coins;
      this.earningCoinsSubject.next(newTotal);
      sessionStorage.setItem('earningCoins', newTotal.toString());
    } else if (coinType === 'Contribution') {
      const newTotal = this.contributionCoinsSubject.value + coins;
      this.contributionCoinsSubject.next(newTotal);
      sessionStorage.setItem('contributionCoins', newTotal.toString());
    }

    // ✅ Then, update the backend
    this.badgeService.updateUserCoins(uid, coinType, coins).subscribe(
      () => {
        this.fetchUserCoins(uid); // Fetch fresh data from backend
      },
      (error) => {
        console.error('❌ Error updating coins:', error);
      }
    );
  }

  // ✅ Enhanced fetchUserCoins to Load from `sessionStorage` First
  fetchUserCoins(uid: string) {
    // ✅ Step 1: Load UI immediately from sessionStorage
    this.learningCoinsSubject.next(Number(sessionStorage.getItem('learningCoins')) || 0);
    this.earningCoinsSubject.next(Number(sessionStorage.getItem('earningCoins')) || 0);
    this.contributionCoinsSubject.next(Number(sessionStorage.getItem('contributionCoins')) || 0);
  
    // ✅ Step 2: Add a slight delay to ensure UI shows session values first
    setTimeout(() => {
      this.http.get<UserCoins>(`${this.apiUrl}/user/coins/${uid}`).subscribe(
        (data) => {
          this.learningCoinsSubject.next(data?.total_learning_coins || 0);
          this.earningCoinsSubject.next(data?.total_earning_coins || 0);
          this.contributionCoinsSubject.next(data?.total_contribution_coins || 0);
  
          // ✅ Step 3: Persist in sessionStorage
          sessionStorage.setItem('learningCoins', (data?.total_learning_coins || 0).toString());
          sessionStorage.setItem('earningCoins', (data?.total_earning_coins || 0).toString());
          sessionStorage.setItem('contributionCoins', (data?.total_contribution_coins || 0).toString());
        },
        (error) => {
          console.error("❌ Error fetching user coins:", error);
        }
      );
    }, 300); // 🔹 Small delay ensures session values are shown first
}

  
}
