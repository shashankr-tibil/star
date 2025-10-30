import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class MissionStateService {
  private currentMissionSelected: boolean = false;
  private upcomingMissionSelected: boolean = false;
  private myJourneySelected: boolean = false;

  // Getters and Setters for selected state
  getCurrentMissionSelected(): boolean {
    return this.currentMissionSelected;
  }

  setCurrentMissionSelected(isSelected: boolean): void {
    this.currentMissionSelected = isSelected;
  }

  getUpcomingMissionSelected(): boolean {
    return this.upcomingMissionSelected;
  }

  setUpcomingMissionSelected(isSelected: boolean): void {
    this.upcomingMissionSelected = isSelected;
  }

  getMyJourneySelected(): boolean {
    return this.myJourneySelected;
  }

  setMyJourneySelected(isSelected: boolean): void {
    this.myJourneySelected = isSelected;
  }
}
