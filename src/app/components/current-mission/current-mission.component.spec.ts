import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { HttpClientModule } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { KeycloakService } from 'keycloak-angular';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { PuzzleStateService } from '../../services/puzzlestateservice/puzzle-state.service';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { CurrentMissionComponent } from './current-mission.component';
import { MissionButtonGroupComponent } from '../mission-button-group/mission-button-group.component';
import { LearningBadgesComponent } from '../learning-badges/learning-badges.component';
import { ProfileViewComponent } from '../profile-view/profile-view.component';
import { CoinsDisplayComponent } from '../coins-display/coins-display.component';
import { SmileyMeterComponent } from '../smiley-meter/smiley-meter.component';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { BadegsComponentComponent } from '../badegs-component/badegs-component.component';
import { ChangeDetectorRef } from '@angular/core';

describe('CurrentMissionComponent', () => {
  let component: CurrentMissionComponent;
  let fixture: ComponentFixture<CurrentMissionComponent>;
  let routerSpy: jasmine.SpyObj<Router>;
  let keycloakServiceSpy: jasmine.SpyObj<KeycloakService>;
  let missionStateServiceSpy: jasmine.SpyObj<MissionStateService>;
  let badgeServiceSpy: jasmine.SpyObj<BadgeServiceService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let puzzleStateServiceSpy: jasmine.SpyObj<PuzzleStateService>;
  let missionProgressServiceSpy: jasmine.SpyObj<MissionProgressService>;
  let cdrSpy: jasmine.SpyObj<ChangeDetectorRef>;

  const mockUserProfile = {
    user: {
      uid: '123',
      uname: 'Test User',
      email: 'test@example.com',
      func_role: 'Developer',
      org_role: 'Engineer',
      progress: 50,
      image: '/assets/profile_img.png',
      department: 'Engineering',
      project: 'Test Project',
      learningCoins: 100,
      badgeProgress: []
    }
  };

  const mockBadges = [
    {
      bid: 1,
      bname: 'Badge 1',
      bcode: 'B1',
      bstatus: 'In Progress',
      imageurl: '/assets/badge1.png'
    },
    {
      bid: 2,
      bname: 'Badge 2',
      bcode: 'B2',
      bstatus: 'In Progress',
      imageurl: '/assets/badge2.png'
    },
    {
      bid: 3,
      bname: 'Badge 3',
      bcode: 'B3',
      bstatus: 'Completed',
      imageurl: '/assets/badge3.png'
    }
  ];

  const mockQuests = [
    { qid: 1 },
    { qid: 2 }
  ];

  const mockUserCoins = {
    total_learning_coins: 100,
    assessmentCoins: 0,
    learningCoins: 100,
    contributionCoins: 0,
    total_contribution_coins: 0,
    earningCoins: 0,
    totalCoins: 100,
    total_earning_coins: 0
  };

  beforeEach(async () => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate', 'navigateByUrl']);
    keycloakServiceSpy = jasmine.createSpyObj('KeycloakService', ['logout']);
    missionStateServiceSpy = jasmine.createSpyObj('MissionStateService', [
      'getCurrentMissionSelected',
      'getUpcomingMissionSelected',
      'getMyJourneySelected',
      'setCurrentMissionSelected',
      'setUpcomingMissionSelected',
      'setMyJourneySelected'
    ]);
    badgeServiceSpy = jasmine.createSpyObj('BadgeServiceService', [
      'getBadgesByUid',
      'getQuestsForBadge',
      'getUserCoins',
      'getUserProfile',
      'updateBadgeStatus'
    ]);
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUser', 'getStoredUID']);
    puzzleStateServiceSpy = jasmine.createSpyObj('PuzzleStateService', ['getPuzzleState']);
    missionProgressServiceSpy = jasmine.createSpyObj('MissionProgressService', ['dummyMethod']);
    cdrSpy = jasmine.createSpyObj('ChangeDetectorRef', ['detectChanges']);

    // Mock service responses
    authServiceSpy.getStoredUID.and.returnValue('123');
    authServiceSpy.getUser.and.returnValue(Promise.resolve({ email: 'test@example.com' }));
    badgeServiceSpy.getUserProfile.and.returnValue(of({ status: 'success', data: mockUserProfile }));
    badgeServiceSpy.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
    badgeServiceSpy.getQuestsForBadge.and.returnValue(of(mockQuests));
    badgeServiceSpy.getUserCoins.and.returnValue(of(mockUserCoins));
    badgeServiceSpy.updateBadgeStatus.and.returnValue(of({}));
    puzzleStateServiceSpy.getPuzzleState.and.returnValue([1]);
    missionStateServiceSpy.getCurrentMissionSelected.and.returnValue(true);
    missionStateServiceSpy.getUpcomingMissionSelected.and.returnValue(false);
    missionStateServiceSpy.getMyJourneySelected.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        MatIconModule,
        HttpClientModule, // Added to provide HttpClient
        CurrentMissionComponent,
        MissionButtonGroupComponent,
        LearningBadgesComponent,
        ProfileViewComponent,
        CoinsDisplayComponent,
        SmileyMeterComponent,
        NotificationPopupComponent,
        BadegsComponentComponent
      ],
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: {} } } },
        { provide: KeycloakService, useValue: keycloakServiceSpy },
        { provide: MissionStateService, useValue: missionStateServiceSpy },
        { provide: BadgeServiceService, useValue: badgeServiceSpy },
        { provide: AuthService, useValue: authServiceSpy },
        { provide: PuzzleStateService, useValue: puzzleStateServiceSpy },
        { provide: MissionProgressService, useValue: missionProgressServiceSpy }, // Added back with spy
        { provide: ChangeDetectorRef, useValue: cdrSpy }
      ]
    }).compileComponents();

    // Mock localStorage
    spyOn(localStorage, 'getItem').and.callFake((key: string) => {
      if (key === 'userProfile') return JSON.stringify(mockUserProfile.user);
      if (key === 'progress') return JSON.stringify({ 1: 50 });
      return null;
    });
    spyOn(localStorage, 'setItem').and.callFake(() => {});
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CurrentMissionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should initialize with stored UID and load user profile', fakeAsync(() => {
      component.ngOnInit();
      tick();
      expect(authServiceSpy.getStoredUID).toHaveBeenCalled();
      expect(component.uid).toBe('123');
      expect(component.userProfile).toEqual(mockUserProfile.user);
      expect(badgeServiceSpy.getBadgesByUid).toHaveBeenCalledWith('123');
      expect(component.profileData).toBeTruthy();
    }));

    it('should fetch user profile if no stored UID', fakeAsync(() => {
      authServiceSpy.getStoredUID.and.returnValue(null);
      component.ngOnInit();
      tick();
      expect(authServiceSpy.getUser).toHaveBeenCalled();
      expect(badgeServiceSpy.getUserProfile).toHaveBeenCalled();
      expect(component.userProfile).toEqual(mockUserProfile.user);
    }));

    it('should handle error in fetchUserProfile', fakeAsync(() => {
      const consoleErrorSpy = spyOn(console, 'error');
      badgeServiceSpy.getUserProfile.and.returnValue(throwError(() => new Error('API Error')));
      component.ngOnInit();
      tick();
      expect(consoleErrorSpy).toHaveBeenCalledWith('❌ fetchUserProfile error:', jasmine.any(Error));
    }));
  });

  describe('Template Rendering', () => {
    it('should show progress container when inProgressBadges exist and hasInProgressBadges is true', () => {
      component.inProgressBadges = mockBadges.filter(b => b.bstatus === 'In Progress');
      fixture.detectChanges();
      const progressContainer = fixture.nativeElement.querySelector('.progress-container');
      expect(progressContainer).toBeTruthy();
      expect(progressContainer.textContent).toContain('Pick up where you left off!');
    });

    it('should show no mission message when no inProgressBadges and hasInProgressBadges is false', () => {
      component.inProgressBadges = [];
      component.allBadges = [];
      fixture.detectChanges();
      const noMissionMessage = fixture.nativeElement.querySelector('.badge-message .no-badge-message');
      expect(noMissionMessage).toBeTruthy();
      expect(noMissionMessage.textContent).toContain('No current missions available');
    });

    it('should render puzzle pieces when puzzlePieces exist', () => {
      component.inProgressBadges = mockBadges.filter(b => b.bstatus === 'In Progress');
      component.puzzlePieces = [
        {
          id: 1, src: '/assets/piece1.png', isPlaced: false, isTransparent: true,
          position: ''
        },
        {
          id: 2, src: '/assets/piece2.png', isPlaced: false, isTransparent: false,
          position: ''
        }
      ];
      fixture.detectChanges();
      const puzzlePieces = fixture.nativeElement.querySelectorAll('.puzzle-piece img');
      expect(puzzlePieces.length).toBe(2);
      expect(puzzlePieces[0].classList).toContain('transparent');
      expect(puzzlePieces[1].classList).toContain('colored');
    });

    it('should render navigation buttons when multiple inProgressBadges exist', () => {
      component.inProgressBadges = mockBadges.filter(b => b.bstatus === 'In Progress');
      fixture.detectChanges();
      const nextButton = fixture.nativeElement.querySelector('#right-arrow');
      const backButton = fixture.nativeElement.querySelector('#left-arrow');
      expect(nextButton).toBeTruthy();
      expect(backButton).toBeTruthy();
    });

    it('should not render navigation buttons when only one badge exists', () => {
      component.inProgressBadges = [mockBadges[0]];
      fixture.detectChanges();
      const nextButton = fixture.nativeElement.querySelector('#right-arrow');
      const backButton = fixture.nativeElement.querySelector('#left-arrow');
      expect(nextButton).toBeNull();
      expect(backButton).toBeNull();
    });

    it('should show popup when showPopup is true', () => {
      component.showPopup = true;
      fixture.detectChanges();
      const popup = fixture.nativeElement.querySelector('.popup-overlay');
      expect(popup).toBeTruthy();
    });
  });

  describe('Methods', () => {
    beforeEach(() => {
      component.inProgressBadges = mockBadges.filter(b => b.bstatus === 'In Progress');
      component.imageList = ['/assets/badge1.png', '/assets/badge2.png'];
      component.activeIndex = 0;
      component.activeImageIndex = 0;
      fixture.detectChanges();
    });

    it('should navigate to next badge on onNextClick', () => {
      component.onNextClick();
      expect(component.activeIndex).toBe(1);
      expect(component.activeImageIndex).toBe(1);
      component.onNextClick();
      expect(component.activeIndex).toBe(0);
      expect(component.activeImageIndex).toBe(0);
    });

    it('should navigate to previous badge on onBackClick', () => {
      component.activeIndex = 1;
      component.activeImageIndex = 1;
      component.onBackClick();
      expect(component.activeIndex).toBe(0);
      expect(component.activeImageIndex).toBe(0);
      component.onBackClick();
      expect(component.activeIndex).toBe(1);
      expect(component.activeImageIndex).toBe(1);
    });

    it('should handle onResumeClick and navigate to mission', () => {
      spyOn(component, 'updateBadgeStatus').and.callThrough();
      component.onResumeClick();
      expect(localStorage.setItem).toHaveBeenCalledWith('unlockedBadgeId', JSON.stringify(1));
      expect(localStorage.setItem).toHaveBeenCalledWith('unlockedBadgeImage', JSON.stringify('/assets/badge1.png'));
      expect(component.updateBadgeStatus).toHaveBeenCalledWith(1, 'In Progress', jasmine.any(Function));
      expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('home/mission?bid=1');
    });

    it('should update badge status and refresh badges', () => {
      const callback = jasmine.createSpy('callback');
      component.updateBadgeStatus(1, 'Completed', callback);
      expect(badgeServiceSpy.updateBadgeStatus).toHaveBeenCalledWith('123', 1, 'Completed');
      expect(component.inProgressBadges.length).toBe(1);
      expect(component.inProgressBadges.find(b => b.bid === 1)).toBeUndefined();
      expect(badgeServiceSpy.getBadgesByUid).toHaveBeenCalled();
      expect(callback).toHaveBeenCalled();
    });

    it('should calculate progress correctly', () => {
      component.puzzlePieces = [{
        id: 1,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      }, {
        id: 2,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      }, {
        id: 3,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      }, {
        id: 4,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      }];
      component.completedQuests = [1, 2];
      component.calculateProgress();
      expect(component.totalPieces).toBe(4);
      expect(component.completedPieces).toBe(2);
      expect(component.progress).toBe(50);
    });

    it('should split image into pieces', () => {
      const canvasMock = {
        width: 100,
        height: 100,
        getContext: () => ({
          drawImage: jasmine.createSpy(),
          toDataURL: () => '/assets/piece.png'
        })
      } as unknown as HTMLCanvasElement;
      spyOn(document, 'createElement').and.returnValue(canvasMock);
      component.splitImageIntoPieces('/assets/badge1.png', 4, 1);
      expect(component.imagePuzzlePieces.length).toBe(1);
      expect(component.imagePuzzlePieces[0].pieces.length).toBe(4);
    });

    it('should update puzzle pieces', () => {
      component.imagePuzzlePieces = [{
        imageSrc: '/assets/badge1.png',
        badgeId: 1,
        pieces: [{
          id: 1, src: '/assets/piece1.png', isPlaced: false,
          position: '',
          isTransparent: false
        }]
      }];
      component.imageList = ['/assets/badge1.png'];
      component.inProgressBadges = [{ bid: 1, bstatus: 'In Progress' }];
      component.updatePuzzlePieces();
      expect(component.puzzlePieces.length).toBe(1);
      expect(component.puzzlePieces[0].isTransparent).toBeTrue();
    });

    it('should close popup', () => {
      component.showPopup = true;
      component.closePopup();
      expect(component.showPopup).toBeFalse();
    });

    it('should handle getProgressbadgecount', () => {
      component.allBadges = mockBadges;
      const count = component.getProgressbadgecount('in progress');
      expect(count).toBe(2);
    });

    it('should return correct hasInProgressBadges', () => {
      component.inProgressBadges = mockBadges.filter(b => b.bstatus === 'In Progress');
      expect(component.hasInProgressBadges).toBeTrue();
      component.inProgressBadges = [];
      expect(component.hasInProgressBadges).toBeFalse();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty inProgressBadges in onNextClick and onBackClick', () => {
      component.inProgressBadges = [];
      component.onNextClick();
      expect(component.activeIndex).toBe(0);
      component.onBackClick();
      expect(component.activeIndex).toBe(0);
    });

    it('should handle invalid badge ID in onResumeClick', () => {
      component.inProgressBadges = [];
      const consoleErrorSpy = spyOn(console, 'error');
      component.onResumeClick();
      expect(consoleErrorSpy).toHaveBeenCalledWith('❌ Invalid badge ID');
    });

    it('should handle no puzzle pieces in calculateProgress', () => {
      component.puzzlePieces = [];
      component.calculateProgress();
      expect(component.progress).toBe(0);
    });

    it('should handle missing image in splitImageIntoPieces', () => {
      const consoleErrorSpy = spyOn(console, 'error');
      const img = new Image();
      spyOn(window, 'Image').and.returnValue(img);
      component.splitImageIntoPieces('/assets/invalid.png', 4, 1);
      img.dispatchEvent(new Event('error'));
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error loading image:', jasmine.anything());
    });
  });
});