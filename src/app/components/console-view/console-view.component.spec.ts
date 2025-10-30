import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ConsoleViewComponent, ProfileData, UserProfile } from './console-view.component';
import { CommonModule, DatePipe } from '@angular/common';
import { MissionButtonGroupComponent } from '../mission-button-group/mission-button-group.component';
import { LearningBadgesComponent } from '../learning-badges/learning-badges.component';
import { ProfileViewComponent } from '../profile-view/profile-view.component';
import { CoinsDisplayComponent } from '../coins-display/coins-display.component';
import { SmileyMeterComponent } from '../smiley-meter/smiley-meter.component';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { BadegsComponentComponent } from '../badegs-component/badegs-component.component';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { AuthService } from '../../../auth/auth.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { CoinService } from '../../services/coinsservice/coin.service';
import { KeycloakService } from 'keycloak-angular';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

describe('ConsoleViewComponent', () => {
  let component: ConsoleViewComponent;
  let fixture: ComponentFixture<ConsoleViewComponent>;
  let missionStateServiceMock: jasmine.SpyObj<MissionStateService>;
  let authServiceMock: jasmine.SpyObj<AuthService>;
  let badgeServiceMock: jasmine.SpyObj<BadgeServiceService>;
  let coinServiceMock: jasmine.SpyObj<CoinService>;
  let keycloakServiceMock: jasmine.SpyObj<KeycloakService>;
  let routerMock: jasmine.SpyObj<Router>;
  let datePipeMock: jasmine.SpyObj<DatePipe>;

  const mockUserProfile: UserProfile = {
    project: 'Project X',
    department: 'Engineering',
    image: '/assets/profile_img.png',
    uid: '12345',
    uname: 'John Doe',
    email: 'john.doe@example.com',
    learningCoins: 1500,
    badgeProgress: []
  };

  const mockRoles = [
    { orid: 1, orlid: 21, orname: 'Solution Trainee' },
    { orid: 2, orlid: 22, orname: 'Solution Expert' },
    { orid: 3, orlid: 23, orname: 'Solution Master' }
  ];

  const mockBadges = [
    { orlid: 21, bstatus: 'completed', unlocked_at: '2025-05-01' },
    { orlid: 21, bstatus: 'inprogress' },
    { orlid: 22, bstatus: 'assigned' }
  ];

  beforeEach(async () => {
    missionStateServiceMock = jasmine.createSpyObj('MissionStateService', [
      'getCurrentMissionSelected',
      'getUpcomingMissionSelected',
      'getMyJourneySelected',
      'setCurrentMissionSelected',
      'setUpcomingMissionSelected',
      'setMyJourneySelected'
    ]);

    authServiceMock = jasmine.createSpyObj('AuthService', ['getUser']);
    badgeServiceMock = jasmine.createSpyObj('BadgeServiceService', ['getBadgesByUid', 'getUserProfile', 'getAllRoles']);
    coinServiceMock = jasmine.createSpyObj('CoinService', ['getUserCoins']);
    keycloakServiceMock = jasmine.createSpyObj('KeycloakService', ['logout']);
    routerMock = jasmine.createSpyObj('Router', ['navigate']);
    datePipeMock = jasmine.createSpyObj('DatePipe', ['transform']);

    await TestBed.configureTestingModule({
      declarations: [],
      imports: [
        CommonModule,
        MissionButtonGroupComponent,
        LearningBadgesComponent,
        ProfileViewComponent,
        CoinsDisplayComponent,
        SmileyMeterComponent,
        NotificationPopupComponent,
        BadegsComponentComponent
      ],
      providers: [
        { provide: MissionStateService, useValue: missionStateServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: BadgeServiceService, useValue: badgeServiceMock },
        { provide: CoinService, useValue: coinServiceMock },
        { provide: KeycloakService, useValue: keycloakServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: DatePipe, useValue: datePipeMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ConsoleViewComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should load user profile from localStorage if available', () => {
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(mockUserProfile));
      spyOn(component, 'fetchAllRoles').and.returnValue(Promise.resolve());
      component.ngOnInit();
      expect(localStorage.getItem).toHaveBeenCalledWith('userProfile');
      expect(component.userProfile).toEqual(mockUserProfile);
      expect(component.fetchAllRoles).toHaveBeenCalled();
    });

    it('should fetch coins and badges if userProfile.uid exists', fakeAsync(() => {
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(mockUserProfile));
      spyOn(component, 'fetchAllRoles').and.returnValue(Promise.resolve());
      spyOn(component, 'fetchUserCoins');
      spyOn(component, 'fetchUserBadgesAndRoles');
      component.ngOnInit();
      expect(component.fetchUserCoins).toHaveBeenCalledWith(mockUserProfile.uid);
      expect(component.fetchUserBadgesAndRoles).toHaveBeenCalledWith(mockUserProfile.uid);
    }));
  });

  describe('refreshBadges', () => {
    it('should fetch and process badges successfully', () => {
      component.userProfile = mockUserProfile;
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      datePipeMock.transform.and.returnValue('01 May 2025');
      component.refreshBadges();
      expect(badgeServiceMock.getBadgesByUid).toHaveBeenCalledWith(mockUserProfile.uid);
      expect(component.allBadges).toEqual(mockBadges);
      expect(component.completedBadges).toEqual([
        {
          ...mockBadges[0],
          completedAt: '01 May 2025',
          btype: 'learning'
        }
      ]);
    });

    it('should handle empty badge response', () => {
      component.userProfile = mockUserProfile;
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: [] }));
      component.refreshBadges();
      expect(component.allBadges).toEqual([]);
      expect(component.completedBadges).toEqual([]);
    });

    it('should log error if badge fetch fails', () => {
      component.userProfile = mockUserProfile;
      badgeServiceMock.getBadgesByUid.and.returnValue(throwError(() => new Error('Fetch error')));
      spyOn(console, 'error');
      component.refreshBadges();
      expect(console.error).toHaveBeenCalledWith('❌ Error fetching badges:', jasmine.any(Error));
      expect(component.allBadges).toEqual([]);
      expect(component.completedBadges).toEqual([]);
    });

    it('should log error if uid is missing', () => {
      component.userProfile = null;
      spyOn(console, 'error');
      component.refreshBadges();
      expect(console.error).toHaveBeenCalledWith('❌ UID is missing. Badges cannot be fetched.');
    });
  });

  describe('getBadgeTypeByStatus', () => {
    it('should return correct badge type based on status', () => {
      expect(component.getBadgeTypeByStatus('completed')).toBe('learning');
      expect(component.getBadgeTypeByStatus('assigned')).toBe('earning');
      expect(component.getBadgeTypeByStatus('inprogress')).toBe('contribution');
      expect(component.getBadgeTypeByStatus('unknown')).toBe('unknown');
      expect(component.getBadgeTypeByStatus('completed', 'custom')).toBe('custom');
    });
  });

  describe('fetchUserProfile', () => {

    it('should handle error in fetching user profile', fakeAsync(() => {
      authServiceMock.getUser.and.returnValue(Promise.resolve({ email: 'john.doe@example.com' }));
      badgeServiceMock.getUserProfile.and.returnValue(throwError(() => new Error('API error')));
      spyOn(console, 'error');
      component.fetchUserProfile().catch(() => {});
      tick();
      expect(console.error).toHaveBeenCalledWith('❌ API returned unexpected data format:', jasmine.any(Object));
    }));
  });

  describe('fetchAllRoles', () => {

    it('should handle error in fetching roles', fakeAsync(() => {
      badgeServiceMock.getAllRoles.and.returnValue(throwError(() => new Error('Fetch error')));
      spyOn(console, 'error');
      component.fetchAllRoles().catch(() => {});
      tick();
      expect(console.error).toHaveBeenCalledWith('Error fetching roles:', jasmine.any(Error));
      expect(component.missionSteps).toEqual([]);
    }));
  });

  describe('isGoldenStar', () => {
    beforeEach(() => {
      component.missionSteps = ['Solution Trainee', 'Solution Expert'];
      component.userBadges = mockBadges;
      component.roleIdNameMap = { '21': 'Solution Trainee', '22': 'Solution Expert' };
    });

    it('should return true for active step', () => {
      component.activeStep = 0;
      expect(component.isGoldenStar(0, 0)).toBeTrue();
    });

    it('should return true if all badges for a role are completed', () => {
      component.userBadges = [
        { orlid: 21, bstatus: 'completed' },
        { orlid: 21, bstatus: 'completed' }
      ];
      expect(component.isGoldenStar(0, 1)).toBeTrue();
    });

    it('should return false if not all badges are completed', () => {
      expect(component.isGoldenStar(0, 1)).toBeFalse();
    });

    it('should return false if no badges for role', () => {
      component.userBadges = [];
      expect(component.isGoldenStar(0, 1)).toBeFalse();
    });
  });

  describe('getProgressWidth', () => {
    beforeEach(() => {
      component.missionSteps = ['Solution Trainee', 'Solution Expert'];
      component.userBadges = mockBadges;
      component.roleIdNameMap = { '21': 'Solution Trainee', '22': 'Solution Expert' };
    });

    it('should calculate progress width correctly', () => {
      expect(component.getProgressWidth(0)).toBe('50%'); // 1 completed out of 2 badges
      expect(component.getProgressWidth(1)).toBe('0%'); // 0 completed out of 1 badge
    });

    it('should return 0% if no badges for role', () => {
      component.userBadges = [];
      expect(component.getProgressWidth(0)).toBe('0%');
    });
  });

  describe('fetchUserCoins', () => {

    it('should handle error in fetching coins', () => {
      badgeServiceMock.getUserCoins.and.returnValue(throwError(() => new Error('Fetch error')));
      spyOn(console, 'error');
      component.fetchUserCoins('12345');
      expect(console.error).toHaveBeenCalledWith('Error fetching user learning coins:', jasmine.any(Error));
    });
  });

  describe('fetchUserBadgesAndRoles', () => {
    it('should fetch and process user badges', () => {
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      component.roleIdNameMap = { '21': 'Solution Trainee', '22': 'Solution Expert' };
      spyOn(component, 'updateAstronautPosition');
      component.fetchUserBadgesAndRoles('12345');
      expect(component.userBadges).toEqual(mockBadges);
      expect(component.roleBadgeCounts).toEqual({
        'Solution Trainee': 2,
        'Solution Expert': 1
      });
      expect(component.updateAstronautPosition).toHaveBeenCalled();
    });

    it('should handle error in fetching badges', () => {
      badgeServiceMock.getBadgesByUid.and.returnValue(throwError(() => new Error('Fetch error')));
      spyOn(console, 'error');
      component.fetchUserBadgesAndRoles('12345');
      expect(console.error).toHaveBeenCalledWith('Error fetching user badges:', jasmine.any(Error));
    });
  });

  describe('updateAstronautPosition', () => {
    beforeEach(() => {
      component.missionSteps = ['Solution Trainee', 'Solution Expert'];
      component.userBadges = mockBadges;
      component.roleIdNameMap = { '21': 'Solution Trainee', '22': 'Solution Expert' };
    });

    it('should update astronaut position for in-progress role', () => {
      component.updateAstronautPosition();
      expect(component.activeStep).toBe(0);
      expect(component.astronautPosition).toBe('17%'); // 8 + (26-8) * (1/2)
      expect(component.progressPercentage).toBe(50); // (0 + 0.5) / 1 * 100
    });

    it('should move to next role if all badges completed', () => {
      component.userBadges = [
        { orlid: 21, bstatus: 'completed' },
        { orlid: 21, bstatus: 'completed' }
      ];
      component.updateAstronautPosition();
      expect(component.activeStep).toBe(1);
      expect(component.astronautPosition).toBe('26%');
      expect(component.progressPercentage).toBe(100);
    });

    it('should handle missing data gracefully', () => {
      component.userBadges = [];
      component.missionSteps = [];
      component.roleIdNameMap = {};
      spyOn(console, 'warn');
      component.updateAstronautPosition();
      expect(console.warn).toHaveBeenCalledWith('⛔ Missing required data (userBadges, missionSteps, or roleIdNameMap)');
    });
  });

  describe('getAstronautPosition', () => {
    it('should return astronaut position', () => {
      component.astronautPosition = '50%';
      expect(component.getAstronautPosition()).toBe('50%');
    });
  });

  describe('getBadgeCount', () => {
    it('should return count of badges with given status', () => {
      component.completedBadges = mockBadges.filter(b => b.bstatus === 'completed');
      expect(component.getBadgeCount('completed')).toBe(1);
      expect(component.getBadgeCount('inprogress')).toBe(0);
    });

    it('should return 0 if no completed badges', () => {
      component.completedBadges = [];
      expect(component.getBadgeCount('completed')).toBe(0);
    });
  });

  describe('getTotalBadgeCount', () => {
    it('should return total badge count', () => {
      component.allBadges = mockBadges;
      expect(component.getTotalBadgeCount()).toBe(3);
    });

    it('should return 0 if no badges', () => {
      component.allBadges = [];
      expect(component.getTotalBadgeCount()).toBe(0);
    });
  });
});