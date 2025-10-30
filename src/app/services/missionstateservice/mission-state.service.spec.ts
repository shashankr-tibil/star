import { TestBed } from '@angular/core/testing';
import { MissionStateService } from './mission-state.service';

describe('MissionStateService', () => {
  let service: MissionStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MissionStateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize all flags to false', () => {
    expect(service.getCurrentMissionSelected()).toBeFalse();
    expect(service.getUpcomingMissionSelected()).toBeFalse();
    expect(service.getMyJourneySelected()).toBeFalse();
  });

  it('should set and get currentMissionSelected correctly', () => {
    // Set to true and verify
    service.setCurrentMissionSelected(true);
    expect(service.getCurrentMissionSelected()).toBeTrue();

    // Set to false and verify
    service.setCurrentMissionSelected(false);
    expect(service.getCurrentMissionSelected()).toBeFalse();
  });

  it('should set and get upcomingMissionSelected correctly', () => {
    // Set to true and verify
    service.setUpcomingMissionSelected(true);
    expect(service.getUpcomingMissionSelected()).toBeTrue();

    // Set to false and verify
    service.setUpcomingMissionSelected(false);
    expect(service.getUpcomingMissionSelected()).toBeFalse();
  });

  it('should set and get myJourneySelected correctly', () => {
    // Set to true and verify
    service.setMyJourneySelected(true);
    expect(service.getMyJourneySelected()).toBeTrue();

    // Set to false and verify
    service.setMyJourneySelected(false);
    expect(service.getMyJourneySelected()).toBeFalse();
  });

  it('should manage states independently', () => {
    // Set currentMissionSelected to true
    service.setCurrentMissionSelected(true);
    expect(service.getCurrentMissionSelected()).toBeTrue();
    expect(service.getUpcomingMissionSelected()).toBeFalse();
    expect(service.getMyJourneySelected()).toBeFalse();

    // Set upcomingMissionSelected to true
    service.setUpcomingMissionSelected(true);
    expect(service.getCurrentMissionSelected()).toBeTrue();
    expect(service.getUpcomingMissionSelected()).toBeTrue();
    expect(service.getMyJourneySelected()).toBeFalse();

    // Set myJourneySelected to true
    service.setMyJourneySelected(true);
    expect(service.getCurrentMissionSelected()).toBeTrue();
    expect(service.getUpcomingMissionSelected()).toBeTrue();
    expect(service.getMyJourneySelected()).toBeTrue();

    // Reset all flags
    service.setCurrentMissionSelected(false);
    service.setUpcomingMissionSelected(false);
    service.setMyJourneySelected(false);
    expect(service.getCurrentMissionSelected()).toBeFalse();
    expect(service.getUpcomingMissionSelected()).toBeFalse();
    expect(service.getMyJourneySelected()).toBeFalse();
  });
});