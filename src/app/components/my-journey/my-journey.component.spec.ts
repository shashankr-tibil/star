import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MyJourneyComponent } from './my-journey.component';
import { CommonModule, DatePipe } from '@angular/common';
import { MissionButtonGroupComponent } from '../mission-button-group/mission-button-group.component';
import { LearningBadgesComponent } from '../learning-badges/learning-badges.component';
import { ProfileViewComponent } from '../profile-view/profile-view.component';
import { CoinsDisplayComponent } from '../coins-display/coins-display.component';
import { SmileyMeterComponent } from '../smiley-meter/smiley-meter.component';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { BadgeDetailsPopupComponent } from '../badge-details-popup/badge-details-popup.component';
import { BadegsComponentComponent } from '../badegs-component/badegs-component.component';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { KeycloakService } from 'keycloak-angular';
import { Router } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';
import { of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

describe('MyJourneyComponent', () => {
  let component: MyJourneyComponent;
  let fixture: ComponentFixture<MyJourneyComponent>;
  let missionStateServiceMock: jasmine.SpyObj<MissionStateService>;
  let badgeServiceMock: jasmine.SpyObj<BadgeServiceService>;
  let authServiceMock: jasmine.SpyObj<AuthService>;
  let keycloakServiceMock: jasmine.SpyObj<KeycloakService>;
  let routerMock: jasmine.SpyObj<Router>;
  let cdrMock: jasmine.SpyObj<ChangeDetectorRef>;
  let datePipeMock: jasmine.SpyObj<DatePipe>;

  const mockUserProfile = {
    uid: '12345',
    uname: 'John Doe',
    email: 'john.doe@example.com',
    project: 'Project X',
    department: 'Engineering',
    image: '/assets/profile_img.png',
    learningCoins: 1500,
    badgeProgress: [],
    progress: 0,
    func_role: 'Developer',
    org_role: 'Trainee'
  };

  const mockRoles = [
    { orid: 1, orlid: 21, orname: 'Solution Trainee' },
    { orid: 2, orlid: 22, orname: 'Solution Expert' }
  ];

  const mockBadges = [
    { bid: 1, orlid: 21, bstatus: 'completed', unlocked_at: '2025-05-01', imageurl: '/assets/badge1.png', bname: 'Badge 1', bcode: 'B001' },
    { bid: 2, orlid: 21, bstatus: 'in progress', imageurl: '/assets/badge2.png', bname: 'Badge 2', bcode: 'B002' },
    { bid: 3, orlid: 22, bstatus: 'assigned', imageurl: '/assets/badge3.png', bname: 'Badge 3', bcode: 'B003' }
  ];

  const mockQuests = [
    { qid: 1, qname: 'Quest 1', startDate: '2025-05-01', completedDate: '2025-05-02', reward: 100 },
    { qid: 2, qname: 'Quest 2', startDate: '2025-05-03', completedDate: '2025-05-04', reward: 200 }
  ];

  const mockUserCoins = {
    assessmentCoins: null,
    learningCoins: 0,
    contributionCoins: 0,
    earningCoins: 0,
    total_learning_coins: 2000,
    total_earning_coins: 0,
    total_contribution_coins: 0
  };

  beforeEach(async () => {
    missionStateServiceMock = jasmine.createSpyObj('MissionStateService', [
      'getCurrentMissionSelected',
      'getUpcomingMissionSelected',
      'getMyJourneySelected',
      'setCurrentMissionSelected',
      'setUpcomingMissionSelected',
      'setMyJourneySelected'
    ]);
    badgeServiceMock = jasmine.createSpyObj('BadgeServiceService', [
      'getUserProfile',
      'getAllRoles',
      'getOroles',
      'getBadgesByUid',
      'getQuestsForBadge',
      'getUserCoins'
    ]);
    authServiceMock = jasmine.createSpyObj('AuthService', ['getUser']);
    keycloakServiceMock = jasmine.createSpyObj('KeycloakService', ['logout']);
    routerMock = jasmine.createSpyObj('Router', ['navigate']);
    cdrMock = jasmine.createSpyObj('ChangeDetectorRef', ['detectChanges']);
    datePipeMock = jasmine.createSpyObj('DatePipe', ['transform']);

    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        MissionButtonGroupComponent,
        LearningBadgesComponent,
        ProfileViewComponent,
        CoinsDisplayComponent,
        SmileyMeterComponent,
        NotificationPopupComponent,
        BadgeDetailsPopupComponent,
        BadegsComponentComponent,
        MyJourneyComponent
      ],
      providers: [
        { provide: MissionStateService, useValue: missionStateServiceMock },
        { provide: BadgeServiceService, useValue: badgeServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: KeycloakService, useValue: keycloakServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: ChangeDetectorRef, useValue: cdrMock },
        { provide: DatePipe, useValue: datePipeMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MyJourneyComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should load user profile from localStorage if available and initialize data', fakeAsync(() => {
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(mockUserProfile));
      spyOn(sessionStorage, 'getItem').and.returnValue(mockUserProfile.uid);
      badgeServiceMock.getAllRoles.and.returnValue(of({ code: 200, data: mockRoles }));
      badgeServiceMock.getOroles.and.returnValue(of(mockRoles.map(role => role.orname)));
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      badgeServiceMock.getUserCoins.and.returnValue(of(mockUserCoins));

      component.ngOnInit();
      tick();

      expect(localStorage.getItem).toHaveBeenCalledWith('userProfile');
      expect(component.userProfile).toEqual(mockUserProfile);
      expect(component.uid).toBe(mockUserProfile.uid);
      expect(component.profileData).toEqual({
        name: mockUserProfile.uname,
        email: mockUserProfile.email,
        image: mockUserProfile.image,
        department: mockUserProfile.department,
        project: mockUserProfile.project
      });
      expect(badgeServiceMock.getAllRoles).toHaveBeenCalled();
      expect(badgeServiceMock.getBadgesByUid).toHaveBeenCalledWith(mockUserProfile.uid);
      expect(badgeServiceMock.getUserCoins).toHaveBeenCalledWith(mockUserProfile.uid);
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    }));

    it('should fetch user profile if not in localStorage and initialize data', fakeAsync(() => {
      spyOn(localStorage, 'getItem').and.returnValue(null);
      spyOn(sessionStorage, 'getItem').and.returnValue(null);
      authServiceMock.getUser.and.returnValue(Promise.resolve({ email: 'john.doe@example.com' }));
      badgeServiceMock.getUserProfile.and.returnValue(of({ status: 'success', data: { user: mockUserProfile } }));
      badgeServiceMock.getAllRoles.and.returnValue(of({ code: 200, data: mockRoles }));
      badgeServiceMock.getOroles.and.returnValue(of(mockRoles.map(role => role.orname)));
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      badgeServiceMock.getUserCoins.and.returnValue(of(mockUserCoins));
      spyOn(sessionStorage, 'setItem');

      component.ngOnInit();
      tick();

      expect(authServiceMock.getUser).toHaveBeenCalled();
      expect(badgeServiceMock.getUserProfile).toHaveBeenCalledWith({ email: 'john.doe@example.com' });
      expect(component.userProfile).toEqual(mockUserProfile);
      expect(sessionStorage.setItem).toHaveBeenCalledWith('uid', mockUserProfile.uid);
      expect(badgeServiceMock.getAllRoles).toHaveBeenCalled();
      expect(badgeServiceMock.getBadgesByUid).toHaveBeenCalledWith(mockUserProfile.uid);
      expect(badgeServiceMock.getUserCoins).toHaveBeenCalledWith(mockUserProfile.uid);
    }));

    it('should handle error when fetching user profile', fakeAsync(() => {
      spyOn(localStorage, 'getItem').and.returnValue(null);
      spyOn(sessionStorage, 'getItem').and.returnValue(null);
      authServiceMock.getUser.and.returnValue(Promise.reject(new Error('Auth error')));
      spyOn(console, 'error');

      component.ngOnInit();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ Error in getUser():', jasmine.any(Error));
    }));
  });

  describe('loadUserProfile', () => {
    it('should load user profile from localStorage', () => {
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(mockUserProfile));
      component.loadUserProfile();
      expect(component.userProfile).toEqual(mockUserProfile);
    });
  });

  describe('initializeData', () => {
    it('should initialize badge details and mission steps', fakeAsync(() => {
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      component.missionSteps = ['Solution Trainee', 'Solution Expert'];
      spyOn(component, 'getBadgeDots').and.returnValue(mockBadges.slice(0, 2));
      spyOn(component, 'refreshBadges');

      component.initializeData();
      tick();

      expect(badgeServiceMock.getBadgesByUid).toHaveBeenCalledWith(component.uid);
      expect(component.badgeDetails).toEqual(mockBadges.map(b => ({ ...b, imageurl: b.imageurl })));
      expect(component.badgeDetailsByStep[0]).toEqual(mockBadges.slice(0, 2));
      expect(component.badgeDetailsByStep[1]).toEqual(mockBadges.slice(0, 2));
      expect(component.refreshBadges).toHaveBeenCalled();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    }));

    it('should handle empty badge response', fakeAsync(() => {
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: [] }));
      component.missionSteps = ['Solution Trainee'];

      component.initializeData();
      tick();

      expect(component.badgeDetails).toEqual([]);
      expect(component.badgeDetailsByStep[0]).toEqual([]);
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    }));

    it('should handle error in fetching badges', fakeAsync(() => {
      badgeServiceMock.getBadgesByUid.and.returnValue(throwError(() => new Error('Fetch error')));
      component.missionSteps = ['Solution Trainee'];
      spyOn(console, 'error');

      component.initializeData();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ Error fetching badge details:', jasmine.any(Error));
      expect(component.badgeDetails).toEqual([]);
      expect(component.badgeDetailsByStep[0]).toEqual([]);
    }));
  });

  describe('fetchAllRoles', () => {
    it('should fetch roles and oroles successfully', fakeAsync(() => {
      badgeServiceMock.getAllRoles.and.returnValue(of({ code: 200, data: mockRoles }));
      badgeServiceMock.getOroles.and.returnValue(of(mockRoles.map(role => role.orname)));

      component.fetchAllRoles();
      tick();

      expect(component.missionSteps).toEqual(['Solution Trainee', 'Solution Expert']);
      expect(component.roleData).toEqual(mockRoles.map(role => ({ ...role, orlid: role.orlid })));
    }));

    it('should handle error in fetching roles', fakeAsync(() => {
      badgeServiceMock.getAllRoles.and.returnValue(throwError(() => new Error('Roles error')));
      spyOn(console, 'error');

      component.fetchAllRoles().catch(() => {});
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ Error fetching roles:', jasmine.any(Error));
      expect(component.missionSteps).toEqual([]);
    }));

    it('should handle error in fetching oroles', fakeAsync(() => {
      badgeServiceMock.getAllRoles.and.returnValue(of({ code: 200, data: mockRoles }));
      badgeServiceMock.getOroles.and.returnValue(throwError(() => new Error('Oroles error')));
      spyOn(console, 'error');

      component.fetchAllRoles().catch(() => {});
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ Error fetching oroles:', jasmine.any(Error));
      expect(component.missionSteps).toEqual([]);
    }));
  });

  describe('refreshBadges', () => {
    it('should fetch and process badges', () => {
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      datePipeMock.transform.and.returnValue('01 May 2025');
      component.missionSteps = ['Solution Trainee'];
      spyOn(component, 'getBadgeDots').and.returnValue(mockBadges.slice(0, 1));

      component.refreshBadges();

      expect(badgeServiceMock.getBadgesByUid).toHaveBeenCalledWith(component.uid);
      expect(component.allBadges).toEqual(mockBadges);
      expect(component.completedBadges).toEqual([
        {
          ...mockBadges[0],
          completedAt: '01 May 2025',
          btype: 'learning'
        }
      ]);
      expect(component.badgeDetailsByStep[0]).toEqual(mockBadges.slice(0, 1));
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });

    it('should handle invalid badge response', () => {
      badgeServiceMock.getBadgesByUid.and.returnValue(of({ data: null }));
      spyOn(console, 'error');

      component.refreshBadges();

      expect(console.error).toHaveBeenCalledWith('❌ Data is not an array or is missing.');
      expect(component.completedBadges).toEqual([]);
    });
  });

  describe('getBadgeTypeByStatus', () => {
    it('should return correct badge type based on status', () => {
      expect(component.getBadgeTypeByStatus('completed')).toBe('learning');
      expect(component.getBadgeTypeByStatus('assigned')).toBe('earning');
      expect(component.getBadgeTypeByStatus('in progress')).toBe('contribution');
      expect(component.getBadgeTypeByStatus('unknown')).toBe('unknown');
      expect(component.getBadgeTypeByStatus('completed', 'custom')).toBe('custom');
    });
  });

  describe('isGoldenStar', () => {
    beforeEach(() => {
      component.missionSteps = ['Solution Trainee', 'Solution Expert'];
      component.badgeDetails = mockBadges;
      component.roleData = mockRoles;
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify({}));
      spyOn(localStorage, 'setItem');
    });

    it('should return true for index 0', () => {
      expect(component.isGoldenStar(0)).toBeTrue();
    });

    it('should return true if role is in stored golden stars', () => {
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify({ 'Solution Expert': true }));
      expect(component.isGoldenStar(1)).toBeTrue();
    });

    it('should return true if all badges for role are completed or in progress', () => {
      component.badgeDetails = [
        { orlid: 22, bstatus: 'completed' },
        { orlid: 22, bstatus: 'in progress' }
      ];
      expect(component.isGoldenStar(1)).toBeTrue();
      expect(localStorage.setItem).toHaveBeenCalledWith('goldenStars', JSON.stringify({ 'Solution Expert': true }));
    });

    it('should return false if not all badges are completed or in progress', () => {
      component.badgeDetails = [
        { orlid: 22, bstatus: 'completed' },
        { orlid: 22, bstatus: 'assigned' }
      ];
      expect(component.isGoldenStar(1)).toBeFalse();
    });

    it('should return false if no role ID found', () => {
      component.roleData = [];
      expect(component.isGoldenStar(1)).toBeFalse();
    });
  });

  describe('getBadgeDots', () => {
    it('should return badges for a given role', () => {
      component.badgeDetails = mockBadges;
      component.roleData = mockRoles;
      component.missionSteps = ['Solution Trainee'];

      const dots = component.getBadgeDots(0);
      expect(dots).toEqual(mockBadges.slice(0, 2));
    });

    it('should return empty array if no role ID found', () => {
      component.badgeDetails = mockBadges;
      component.roleData = [];
      component.missionSteps = ['Solution Trainee'];
      spyOn(console, 'warn');

      const dots = component.getBadgeDots(0);
      expect(dots).toEqual([]);
      expect(console.warn).toHaveBeenCalledWith('No role ID found for role: Solution Trainee');
    });
  });

  describe('getDotPosition', () => {
    it('should calculate dot position correctly', () => {
      expect(component.getDotPosition(0, 3)).toBe('25%');
      expect(component.getDotPosition(1, 3)).toBe('50%');
      expect(component.getDotPosition(2, 3)).toBe('75%');
      expect(component.getDotPosition(0, 1)).toBe('50%');
    });
  });

  describe('getBadgeCount', () => {
    it('should return count of badges with given status', () => {
      component.completedBadges = mockBadges.filter(b => b.bstatus === 'completed');
      expect(component.getBadgeCount('completed')).toBe(1);
    });

    it('should return 0 if no badges', () => {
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

  describe('getProgressWidth', () => {
    it('should calculate progress width correctly', () => {
      spyOn(component, 'getCompletedBadgesCount').and.returnValue(2);
      expect(component.getProgressWidth(0)).toBe('40%'); // 2/5 * 100
    });
  });

  describe('getCompletedBadgesCount', () => {
    it('should return count of completed badges for index', () => {
      component.completedBadges = [{ rindex: 0, bstatus: 'completed' }];
      expect(component.getCompletedBadgesCount(0)).toBe(1);
      expect(component.getCompletedBadgesCount(1)).toBe(0);
    });
  });

  describe('getDotPositionForAllBadges', () => {
    it('should calculate dot position for all badges', () => {
      component.allBadges = mockBadges;
      expect(component.getDotPositionForAllBadges(0)).toBe(0);
      expect(component.getDotPositionForAllBadges(1)).toBe(50);
      expect(component.getDotPositionForAllBadges(2)).toBe(100);
    });
  });

  describe('getOverallProgressWidth', () => {
    it('should calculate overall progress width', () => {
      component.missionSteps = ['Solution Trainee', 'Solution Expert'];
      spyOn(component, 'isGoldenStar').and.returnValues(true, false);
      expect(component.getOverallProgressWidth()).toBe('50%'); // (1+1)/2 * 100
    });
  });

  describe('showBadgeDetails', () => {
    it('should show badge details for index', () => {
      component.badgeDetailsByStep = { 0: mockBadges };
      component.showBadgeDetails(0);
      expect(component.hoveredIndex).toBe(0);
      expect(component.hoveredCompleted).toBeTrue();
      expect(component.badgeDetails).toEqual(mockBadges);
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });

    it('should not show details if popup is active', () => {
      component.isPopupActive = true;
      component.showBadgeDetails(0);
      expect(component.hoveredIndex).toBeNull();
      expect(component.hoveredCompleted).toBeFalse();
    });
  });

  describe('hideBadgeDetails', () => {
    it('should hide badge details', () => {
      component.hoveredIndex = 0;
      component.hoveredCompleted = true;
      component.hideBadgeDetails();
      expect(component.hoveredIndex).toBeNull();
      expect(component.hoveredCompleted).toBeFalse();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });

    it('should not hide details if popup is active', () => {
      component.isPopupActive = true;
      component.hoveredIndex = 0;
      component.hideBadgeDetails();
      expect(component.hoveredIndex).toBe(0);
    });
  });

  describe('resumeMission', () => {
    it('should log resume mission', () => {
      spyOn(console, 'log');
      component.resumeMission({ name: 'Badge 1' });
      expect(console.log).toHaveBeenCalledWith('Resuming mission for badge: Badge 1');
    });
  });

  describe('filteredBadges', () => {
    it('should return badges filtered by selected status', () => {
      component.badgeDetails = mockBadges;
      component.selectedStatus = 'completed';
      expect(component.filteredBadges).toEqual([mockBadges[0]]);
    });
  });

  describe('showMedalPopup', () => {
    it('should show medal popup and fetch quests', () => {
      component.uid = '12345';
      badgeServiceMock.getQuestsForBadge.and.returnValue(of(mockQuests));
      spyOn(component, 'fetchQuestDetails');

      component.showMedalPopup(mockBadges[0]);

      expect(component.selectedBadge).toBe(mockBadges[0]);
      expect(component.isPopupActive).toBeTrue();
      expect(component.fetchQuestDetails).toHaveBeenCalledWith(mockBadges[0].bid);
    });

    it('should log error if uid is missing', () => {
      component.uid = '';
      spyOn(console, 'error');

      component.showMedalPopup(mockBadges[0]);

      expect(console.error).toHaveBeenCalledWith('❌ User ID not found!');
      expect(component.isPopupActive).toBeFalse();
    });

    it('should log warning if badge is invalid', () => {
      component.uid = '12345';
      spyOn(console, 'warn');

      component.showMedalPopup({});

      expect(console.warn).toHaveBeenCalledWith('⚠️ Invalid badge data!');
      expect(component.isPopupActive).toBeFalse();
    });
  });

  describe('onBadgeHover', () => {
    it('should set hover state and badge details', () => {
      component.badgeDetailsByStep = { 0: mockBadges };
      component.onBadgeHover(mockBadges[0], 0);
      expect(component.hoveredIndex).toBe(0);
      expect(component.hoveredCompleted).toBeTrue();
      expect(component.badgeDetails).toEqual(mockBadges);
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });
  });

  describe('onBadgeLeave', () => {
    it('should clear hover state after delay', fakeAsync(() => {
      component.hoveredIndex = 0;
      component.hoveredCompleted = true;
      component.onBadgeLeave();
      tick(0);
      expect(component.hoveredIndex).toBeNull();
      expect(component.hoveredCompleted).toBeFalse();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    }));

    it('should not clear hover state if popup is active', fakeAsync(() => {
      component.isPopupActive = true;
      component.hoveredIndex = 0;
      component.onBadgeLeave();
      tick(0);
      expect(component.hoveredIndex).toBe(0);
    }));
  });

  describe('onBadgeClick', () => {
    it('should activate popup and fetch quests for completed badge', () => {
      spyOn(component, 'fetchQuestDetails');
      component.onBadgeClick(mockBadges[0]);
      expect(component.selectedBadge).toBe(mockBadges[0]);
      expect(component.isPopupActive).toBeTrue();
      expect(component.fetchQuestDetails).toHaveBeenCalledWith(mockBadges[0].bid);
    });

    it('should activate popup without quests for non-completed badge', () => {
      component.onBadgeClick(mockBadges[1]);
      expect(component.selectedBadge).toBe(mockBadges[1]);
      expect(component.isPopupActive).toBeTrue();
      expect(component.medalQuests).toEqual([]);
    });

    it('should do nothing if badge is invalid', () => {
      component.onBadgeClick({});
      expect(component.isPopupActive).toBeFalse();
    });
  });

  describe('closeMedalPopup', () => {
    it('should close medal popup', () => {
      component.isPopupActive = true;
      component.showMedalPopupFlag = true;
      component.closeMedalPopup();
      expect(component.isPopupActive).toBeFalse();
      expect(component.showMedalPopupFlag).toBeFalse();
      expect(component.selectedBadge).toBeNull();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });
  });

  describe('keepHovering', () => {
    it('should maintain hover state', () => {
      component.badgeDetailsByStep = { 0: mockBadges };
      component.keepHovering(0);
      expect(component.hoveredIndex).toBe(0);
      expect(component.hoveredCompleted).toBeTrue();
      expect(component.badgeDetails).toEqual(mockBadges);
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });
  });

  describe('stopHovering', () => {
    it('should clear hover state after delay', fakeAsync(() => {
      component.hoveredIndex = 0;
      component.hoveredCompleted = true;
      component.stopHovering();
      tick(0);
      expect(component.hoveredIndex).toBeNull();
      expect(component.hoveredCompleted).toBeFalse();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    }));

    it('should not clear hover state if popup is active', fakeAsync(() => {
      component.isPopupActive = true;
      component.hoveredIndex = 0;
      component.stopHovering();
      tick(0);
      expect(component.hoveredIndex).toBe(0);
    }));
  });

  describe('onDocumentClick', () => {
    it('should clear hover state if clicked outside relevant elements', () => {
      component.hoveredIndex = 0;
      component.hoveredCompleted = true;
      const event = { target: document.createElement('div') } as any;
      component.onDocumentClick(event);
      expect(component.hoveredIndex).toBeNull();
      expect(component.hoveredCompleted).toBeFalse();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });

    it('should not clear hover state if clicked inside relevant elements', () => {
      component.hoveredIndex = 0;
      component.hoveredCompleted = true;
      const div = document.createElement('div');
      div.classList.add('mission-step');
      const event = { target: div } as any;
      component.onDocumentClick(event);
      expect(component.hoveredIndex).toBe(0);
      expect(component.hoveredCompleted).toBeTrue();
    });

    it('should not clear hover state if popup is active', () => {
      component.isPopupActive = true;
      component.hoveredIndex = 0;
      component.hoveredCompleted = true;
      const event = { target: document.createElement('div') } as any;
      component.onDocumentClick(event);
      expect(component.hoveredIndex).toBe(0);
    });
  });

  describe('fetchQuestDetails', () => {
    it('should fetch and process quest details', () => {
      badgeServiceMock.getQuestsForBadge.and.returnValue(of(mockQuests));
      component.fetchQuestDetails(1);
      expect(component.medalQuests).toEqual(mockQuests.map(q => ({
        title: q.qname,
        startDate: q.startDate,
        completedDate: q.completedDate,
        timeTaken: jasmine.any(String),
        reward: q.reward
      })));
      expect(component.showMedalPopupFlag).toBeTrue();
      expect(cdrMock.detectChanges).toHaveBeenCalled();
    });

    it('should handle empty quest response', () => {
      badgeServiceMock.getQuestsForBadge.and.returnValue(of([]));
      component.fetchQuestDetails(1);
      expect(component.medalQuests).toEqual([]);
      expect(component.showMedalPopupFlag).toBeTrue();
    });

    it('should handle error in fetching quests', () => {
      badgeServiceMock.getQuestsForBadge.and.returnValue(throwError(() => new Error('Fetch error')));
      spyOn(console, 'error');
      component.fetchQuestDetails(1);
      expect(console.error).toHaveBeenCalledWith('❌ Error fetching quests:', jasmine.any(Error));
    });
  });

  describe('calculateTimeTaken', () => {
    it('should calculate time taken correctly', () => {
      const startDate = '2025-05-01';
      const completedDate = '2025-05-03';
      expect(component.calculateTimeTaken(startDate, completedDate)).toBe('2 days');
    });

    it('should return less than a day for same day', () => {
      const startDate = '2025-05-01';
      const completedDate = '2025-05-01';
      expect(component.calculateTimeTaken(startDate, completedDate)).toBe('Less than a day');
    });

    it('should return N/A for invalid dates', () => {
      expect(component.calculateTimeTaken('', '2025-05-01')).toBe('N/A');
      expect(component.calculateTimeTaken('2025-05-01', '')).toBe('N/A');
    });
  });
});