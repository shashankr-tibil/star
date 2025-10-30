import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';

@Component({
  selector: 'app-mission-button-group',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mission-button-group.component.html',
  styleUrls: ['./mission-button-group.component.css'],
})
export class MissionButtonGroupComponent implements OnInit, OnDestroy {
  @Input() isHomeClickSelected: boolean = false;
  @Input() isCurrentMissionSelected: boolean = false;
  @Input() isUpcomingMissionSelected: boolean = false;
  @Input() isMyJourneySelected: boolean = false;

  @Output() HomeClick = new EventEmitter<void>();
  @Output() currentMissionClick = new EventEmitter<void>();
  @Output() upcomingMissionClick = new EventEmitter<void>();
  @Output() completedMissionClick = new EventEmitter<void>();

  private routerSubscription!: Subscription;

  constructor(private router: Router) {}

   
  ngOnInit() {
    // Listen to router events to update selection state
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.updateButtonSelectionBasedOnRoute(event.urlAfterRedirects);
      });

    // Initialize button state based on current route
    this.updateButtonSelectionBasedOnRoute(this.router.url);
  }

  ngOnDestroy() {
    // Clean up subscription to prevent memory leaks
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  onHomeClick() {
    this.resetButtonSelection();
    this.isHomeClickSelected = true;
    this.HomeClick.emit();
    this.router.navigate(['home/console-view']);
  }

  onCurrentMissionClick() {
    this.resetButtonSelection();
    this.isCurrentMissionSelected = true;
    this.currentMissionClick.emit();
    // Navigate to the corresponding route if applicable
    this.router.navigate(['home/current-mission']); 
  }

  onUpcomingMissionClick() {
    this.resetButtonSelection();
    this.isUpcomingMissionSelected = true;
    this.upcomingMissionClick.emit();
    // Navigate to the corresponding route if applicable
    this.router.navigate(['home/upcoming-mission']); 
  }

  onCompletedMissionClick() {
    this.resetButtonSelection();
    this.isMyJourneySelected = true;
    this.completedMissionClick.emit();
    // Navigate to the corresponding route if applicable
    this.router.navigate(['home/my-journey']); 
  }

  private resetButtonSelection() {
    // Reset all selections to false
    this.isHomeClickSelected = false;
    this.isCurrentMissionSelected = false;
    this.isUpcomingMissionSelected = false;
    this.isMyJourneySelected = false;
  }

  private updateButtonSelectionBasedOnRoute(url: string) {
    // Reset all selections first
    this.resetButtonSelection();
    const normalizedUrl = url.replace(/^\/+/, '');
    // Set the appropriate button based on the route
    if (normalizedUrl === 'home/console-view') {
      this.isHomeClickSelected = true;
    } else if (normalizedUrl === 'home/current-mission') {
      this.isCurrentMissionSelected = true;
    } else if (normalizedUrl === 'home/upcoming-mission') {
      this.isUpcomingMissionSelected = true;
    } else if (normalizedUrl === 'home/my-journey') {
      this.isMyJourneySelected = true;
    }
  }
}