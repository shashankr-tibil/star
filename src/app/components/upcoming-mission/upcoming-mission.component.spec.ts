import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { UpcomingMissionComponent } from './upcoming-mission.component';
import { KeycloakService } from 'keycloak-angular';
import { Router } from '@angular/router';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../../api/api.service';
import { AuthService } from '../../../auth/auth.service';
import { PuzzleStateService } from '../../services/puzzlestateservice/puzzle-state.service';
import { ChangeDetectorRef } from '@angular/core';
import { of, throwError } from 'rxjs';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';

describe('UpcomingMissionComponent', () => {
  let component: UpcomingMissionComponent;
  let fixture: ComponentFixture<UpcomingMissionComponent>;
  let keycloakService: jasmine.SpyObj<KeycloakService>;
  let router: jasmine.SpyObj<Router>;
  let missionStateService: jasmine.SpyObj<MissionStateService>;
  let badgeService: jasmine.SpyObj<BadgeServiceService>;
  let missionProgressService: jasmine.SpyObj<MissionProgressService>;
  let apiService: jasmine.SpyObj<ApiService>;
  let authService: jasmine.SpyObj<AuthService>;
  let puzzleStateService: jasmine.SpyObj<PuzzleStateService>;
  let cdr: jasmine.SpyObj<ChangeDetectorRef>;

  beforeEach(async () => {
    const keycloakSpy = jasmine.createSpyObj('KeycloakService', ['logout', 'getUser']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate', 'navigateByUrl']);
    const missionStateSpy = jasmine.createSpyObj('MissionStateService', [
      'getCurrentMissionSelected',
      'getUpcomingMissionSelected',
      'getMyJourneySelected',
      'setCurrentMissionSelected',
      'setUpcomingMissionSelected',
      'setMyJourneySelected',
    ]);
    const badgeServiceSpy = jasmine.createSpyObj('BadgeServiceService', [
      'getBadgesByUid',
      'getQuestsForBadge',
      'updateBadgeStatus',
      'getUserCoins', // Add this line to mock getUserCoins
    ]);
    const missionProgressSpy = jasmine.createSpyObj('MissionProgressService', ['dummyMethod']);
    const apiServiceSpy = jasmine.createSpyObj('ApiService', ['getUserProfile']);
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getUser']);
    const puzzleStateSpy = jasmine.createSpyObj('PuzzleStateService', [
      'getPuzzleState',
      'setPuzzleState',
    ]);
    const cdrSpy = jasmine.createSpyObj('ChangeDetectorRef', ['detectChanges']);
  
    await TestBed.configureTestingModule({
      imports: [UpcomingMissionComponent, HttpClientTestingModule],
      providers: [
        { provide: KeycloakService, useValue: keycloakSpy },
        { provide: Router, useValue: routerSpy },
        { provide: MissionStateService, useValue: missionStateSpy },
        { provide: BadgeServiceService, useValue: badgeServiceSpy },
        { provide: MissionProgressService, useValue: missionProgressSpy },
        { provide: ActivatedRoute, useValue: {} },
        { provide: ApiService, useValue: apiServiceSpy },
        { provide: AuthService, useValue: authServiceSpy },
        { provide: PuzzleStateService, useValue: puzzleStateSpy },
        { provide: ChangeDetectorRef, useValue: cdrSpy },
      ],
    }).compileComponents();
  
    fixture = TestBed.createComponent(UpcomingMissionComponent);
    component = fixture.componentInstance;
  
    keycloakService = TestBed.inject(KeycloakService) as jasmine.SpyObj<KeycloakService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    missionStateService = TestBed.inject(MissionStateService) as jasmine.SpyObj<MissionStateService>;
    badgeService = TestBed.inject(BadgeServiceService) as jasmine.SpyObj<BadgeServiceService>;
    missionProgressService = TestBed.inject(MissionProgressService) as jasmine.SpyObj<MissionProgressService>;
    apiService = TestBed.inject(ApiService) as jasmine.SpyObj<ApiService>;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    puzzleStateService = TestBed.inject(PuzzleStateService) as jasmine.SpyObj<PuzzleStateService>;
    cdr = TestBed.inject(ChangeDetectorRef) as jasmine.SpyObj<ChangeDetectorRef>;
  
    // Initialize required properties
    component.filteredBadges = [{ bid: 1, bstatus: 'assigned' }, { bid: 2, bstatus: 'assigned' }];
    component.puzzlePieces = [{ id: 1 }, { id: 2 }, { id: 3 }];
    component.badge = [{ bid: 1, bstatus: 'assigned', imageurl: '/assets/badge1.png' }];
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should fetch user profile and set userProfile and profileData', async () => {
    const mockUser = { sub: '123', email: 'test@example.com' };
    const mockProfileData = {
      uid: '123',
      uname: 'test',
      email: 'test@example.com',
      func_role: 'Developer',
      org_role: 'Member',
      learningCoins: 0,
      badgeProgress: [],
      progress: 0,
    };
    const mockApiResponse = { status: 'success', data: { user: mockProfileData } };

    authService.getUser.and.returnValue(Promise.resolve(mockUser));
    apiService.getUserProfile.and.returnValue(of(mockApiResponse));

    expect(component.profileData).toEqual({
      name: 'test',
      email: 'test@example.com',
      department: 'Developer',
      project: 'STAR app (POC)',
      image: '/assets/profile_img.png',
    });
  });
  

  it('should refresh upcoming badges and update upcomingBadges', () => {
    const mockBadges = [{ bid: 1, bstatus: 'assigned' }];
    badgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));

    component.refreshUpcomingBadges();
    expect(component.upcomingBadges).toEqual(mockBadges);
  });

  it('should refresh current mission badges and update currentMissionBadges', () => {
    const mockBadges = [{ bid: 1, bstatus: 'in progress' }];
    badgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));

    component.refreshCurrentMissionBadges();
    expect(component.currentMissionBadges).toEqual(mockBadges);
  });

  it('should update badge status and refresh badges', () => {
    const mockResponse = { code: 200, message: 'Success' };
    badgeService.updateBadgeStatus.and.returnValue(of(mockResponse));
    spyOn(component, 'refreshBadges');

    component.updateBadgeStatus('123', { badgeId: 1, status: 'in progress' }, 'in progress');
    expect(badgeService.updateBadgeStatus).toHaveBeenCalledWith('123', 1, 'in progress');
    expect(component.refreshBadges).toHaveBeenCalled();
  });

  it('should navigate to the next badge', () => {
    component.filteredBadges = [
      { bid: 1, bstatus: 'assigned' },
      { bid: 2, bstatus: 'assigned' },
    ];
    component.activeIndex = 0;
  
    component.onNextClick();
    expect(component.activeIndex).toBe(1);
  });
  
  it('should navigate to the previous badge', () => {
    component.filteredBadges = [
      { bid: 1, bstatus: 'assigned' },
      { bid: 2, bstatus: 'assigned' },
    ];
    component.activeIndex = 1;
  
    component.onBackClick();
    expect(component.activeIndex).toBe(0);
  });

  it('should return the unlocked badge or the first badge in the list', () => {
    component.badge = [
      { bid: 1, bstatus: 'assigned', imageurl: '/assets/badge1.png' },
      { bid: 2, bstatus: 'assigned', imageurl: '/assets/badge2.png' },
    ];
    component.filteredBadges = component.badge;
    localStorage.setItem('unlockedBadgeId', JSON.stringify(1));
  
    const unlockedBadge = component.unlockedBadge;
    expect(unlockedBadge.bid).toBe(1);
    expect(unlockedBadge.imageurl).toBe('/assets/badge1.png');
  }); 

  it('should update the grid styles based on puzzle pieces', () => {
    component.puzzlePieces = [{ id: 1 }, { id: 2 }, { id: 3 }];
    component.updateGridStyles();
    expect(component.gridStyles).toBeDefined();
  });

  it('should return the image style based on progress', () => {
    const imageStyle = component.getImageStyle('image1.png');
    expect(imageStyle).toBeDefined();
  });

  it('should return the puzzle pieces for the active image', () => {
    component.puzzlePieces = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const puzzlePieces = component.getPuzzlePiecesForActiveImage();
    expect(puzzlePieces).toEqual(component.puzzlePieces);
  });
});