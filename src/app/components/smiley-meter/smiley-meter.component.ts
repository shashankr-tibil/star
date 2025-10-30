import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Observable, Subject, takeUntil } from 'rxjs';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';

@Component({
  selector: 'app-smiley-meter',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './smiley-meter.component.html',
  styleUrl: './smiley-meter.component.css'
})
export class SmileyMeterComponent implements OnInit, OnDestroy {
  learningCoins: number = 0;
  earningCoins: number = 0;
  contributionCoins: number = 0;
  completedBadgeCount: number = 0;

  uid: string = '';
  @Input() updatedlearningCoins!: number;

  private unsubscribe$ = new Subject<void>();
  userCoins$!: Observable<any>;

  smileyThresholds = [0, 2500, 5000];
  highlightedText: string = '';

  constructor(
    private globalService: GlobalserviceService,
    private cdRef: ChangeDetectorRef
  ) {
    this.userCoins$ = this.globalService.userCoins$;
  }

  ngOnInit(): void {
    const uuid = sessionStorage.getItem('uid');
    if (uuid) {
      this.uid = uuid;
      this.globalService.fetchUserCoins(this.uid);
    }

    this.userCoins$
      .pipe(takeUntil(this.unsubscribe$))
      .subscribe(coins => {
        if (coins) {
          this.learningCoins = coins.total_learning_coins || 0;
          this.earningCoins = coins.total_earning_coins || 0;
          this.contributionCoins = coins.total_contribution_coins || 0;

          this.updateSmileyText();
          this.cdRef.detectChanges();
        }
      });
  }

  ngOnDestroy(): void {
    this.unsubscribe$.next();
    this.unsubscribe$.complete();
  }

  isColoredSmiley(index: number): boolean {
    return (
      this.learningCoins >= this.smileyThresholds[index] &&
      (index === this.smileyThresholds.length - 1 || this.learningCoins < this.smileyThresholds[index + 1])
    );
  }

  updateSmileyText(): void {
    if (this.learningCoins >= 5000) {
      this.highlightedText = "Impressive! Consistency is key!";
    } else if (this.learningCoins >= 2500) {
      this.highlightedText = "Good going. Keep up the efforts!";
    } else {
      this.highlightedText = "Keep your chin up!";
    }
  }

  getHighlightedSmileyText(): string {
    return this.highlightedText;
  }
}
