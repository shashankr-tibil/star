import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LearningBadgesComponent } from './learning-badges.component';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BadgeDetailsPopupComponent } from '../badge-details-popup/badge-details-popup.component';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { AuthService } from '../../../auth/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';

describe('LearningBadgesComponent', () => {
  let component: LearningBadgesComponent;
  let fixture: ComponentFixture<LearningBadgesComponent>;
  let mockBadgeService: jasmine.SpyObj<BadgeServiceService>;
  let mockMissionStateService: jasmine.SpyObj<MissionStateService>;
  let mockMissionProgressService: jasmine.SpyObj<MissionProgressService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockActivatedRoute: any;

  const mockBadges = [
    {
      bid: 1,
      bcode: 'BADGE001',
      bname: 'Learning Badge 1',
      bstatus: 'Completed',
      btype: 'learning',
      imageurl: '/assets/badge1.png',
      unlocked_at: '2025-06-01T00:00:00Z',
    },
    {
      bid: 2,
      bcode: 'BADGE002',
      bname: 'Learning Badge 2',
      bstatus: 'Completed',
      btype: 'learning',
      imageurl: '/assets/badge2.png',
      unlocked_at: '2025-06-02T00:00:00Z',
    },
  ];

  const mockQuests = [
    { qid: 1, qname: 'Quest 1', startDate: '2025-05-01', completedDate: '2025-05-10', reward: 100 },
    { qid: 2, qname: 'Quest 2', startDate: '2025-05-02', completedDate: '2025-05-12', reward: 150 },
  ];

  beforeEach(async () => {
    // Mock services
    mockBadgeService = jasmine.createSpyObj('BadgeServiceService', ['getBadgesByUid', 'getQuestsForBadge']);
    mockMissionStateService = jasmine.createSpyObj('MissionStateService', [
      'getCurrentMissionSelected',
      'setCurrentMissionSelected',
      'getUpcomingMissionSelected',
      'setUpcomingMissionSelected',
      'getMyJourneySelected',
      'setMyJourneySelected',
    ]);
    mockMissionProgressService = jasmine.createSpyObj('MissionProgressService', [
      'getQuestsForBadge',
      'setPuzzleState',
      'getPuzzleState',
      'updateCurrentMissionPuzzle',
    ]);
    mockAuthService = jasmine.createSpyObj('AuthService', ['getUser'], { uid: '12345' });
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    mockActivatedRoute = { snapshot: { params: {} } };

    // Mock sessionStorage
    spyOn(sessionStorage, 'getItem').and.returnValue('12345');
    spyOn(sessionStorage, 'setItem');

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, LearningBadgesComponent, BadgeDetailsPopupComponent],
      providers: [
        { provide: BadgeServiceService, useValue: mockBadgeService },
        { provide: MissionStateService, useValue: mockMissionStateService },
        { provide: MissionProgressService, useValue: mockMissionProgressService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        DatePipe,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LearningBadgesComponent);
    component = fixture.componentInstance;
  });

  describe('Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with UID from sessionStorage and fetch badge data', () => {
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      component.ngOnInit();
      expect(component.uid).toBe('12345');
      expect(component.latestUid).toBe('12345');
      expect(mockBadgeService.getBadgesByUid).toHaveBeenCalledWith('12345');
      expect(sessionStorage.setItem).not.toHaveBeenCalled();
    });

    it('should fetch user profile from AuthService if no UID in sessionStorage', fakeAsync(() => {
      (sessionStorage.getItem as jasmine.Spy).and.returnValue(null);
      mockAuthService.getUser.and.returnValue(Promise.resolve({ uid: '12345', uname: 'John Doe' }));
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));

      component.ngOnInit();
      tick();

      expect(mockAuthService.getUser).toHaveBeenCalled();
      expect(component.uid).toBe('12345');
      expect(sessionStorage.setItem).toHaveBeenCalledWith('uid', '12345');
      expect(mockBadgeService.getBadgesByUid).toHaveBeenCalledWith('12345');
    }));

    it('should log error if no UID is found', fakeAsync(() => {
      (sessionStorage.getItem as jasmine.Spy).and.returnValue(null);
      mockAuthService.getUser.and.returnValue(Promise.resolve(null));
      spyOn(console, 'error');

      component.ngOnInit();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ Failed to fetch user data from API.');
    }));
  });

  describe('Badge Data Handling', () => {
    it('should filter completed badges and update imageList', () => {
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      component.ngOnInit();
      expect(component.completedBadges.length).toBe(2);
      expect(component.imageList).toEqual(['/assets/badge1.png', '/assets/badge2.png']);
      expect(component.activeIndex).toBe(0);
    });

    it('should handle empty badge data', () => {
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: [] }));
      component.ngOnInit();
      expect(component.completedBadges).toEqual([]);
      expect(component.imageList).toEqual([]);
      expect(component.activeIndex).toBe(-1);
    });

    it('should display badge details when completed badges exist', () => {
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      component.ngOnInit();
      fixture.detectChanges();

      const badgeCode = fixture.debugElement.query(By.css('#badge-code')).nativeElement;
      const badgeName = fixture.debugElement.query(By.css('#badge-name')).nativeElement;
      const badgeDate = fixture.debugElement.query(By.css('#badge-date')).nativeElement;

      expect(badgeCode.textContent).toContain('BADGE001');
      expect(badgeName.textContent).toContain('Learning Badge 1');
      expect(badgeDate.textContent).toContain('01 Jun 2025');
    });

    it('should display no badges message when no completed badges exist', () => {
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: [] }));
      component.ngOnInit();
      fixture.detectChanges();

      const noBadgeMessage = fixture.debugElement.query(By.css('#no-badge-text')).nativeElement;
      expect(noBadgeMessage.textContent).toContain('No badges are available.');
    });
  });

  describe('Filter Functionality', () => {
    it('should show badge details for learning badges filter', () => {
      const event = { target: { value: 'learning badges' } } as any;
      component.applyFilter(event);
      expect(component.showBadgeDetails).toBeTrue();
    });

    it('should hide badge details for earning badges filter', () => {
      const event = { target: { value: 'earning badges' } } as any;
      component.applyFilter(event);
      expect(component.showBadgeDetails).toBeFalse();
    });

    it('should hide badge details for contribution badges filter', () => {
      const event = { target: { value: 'contribution badges' } } as any;
      component.applyFilter(event);
      expect(component.showBadgeDetails).toBeFalse();
    });
  });

  describe('Navigation', () => {
    beforeEach(() => {
      mockBadgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      component.ngOnInit();
      fixture.detectChanges();
    });

    it('should navigate to next badge on onNextClick', () => {
      component.onNextClick();
      expect(component.activeIndex).toBe(1);
      expect(component.activeImageIndex).toBe(1);
    });

    it('should loop to first badge when onNextClick is called at the last badge', () => {
      component.activeIndex = 1;
      component.activeImageIndex = 1;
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
    });

    it('should loop to last badge when onBackClick is called at the first badge', () => {
      component.onBackClick();
      expect(component.activeIndex).toBe(1);
      expect(component.activeImageIndex).toBe(1);
    });

    it('should not navigate if no badges exist', () => {
      component.completedBadges = [];
      component.activeIndex = -1;
      component.activeImageIndex = 0;

      component.onNextClick();
      expect(component.activeIndex).toBe(-1);
      expect(component.activeImageIndex).toBe(0);

      component.onBackClick();
      expect(component.activeIndex).toBe(-1);
      expect(component.activeImageIndex).toBe(0);
    });
  });

  describe('Puzzle Pieces', () => {
    // it('should split image into puzzle pieces for valid badge', fakeAsync(() => {
    //   mockBadgeService.getBadgesByUid-and.returnValue(of({ data: mockBadges }));
    //   mockBadgeService.getQuestsForBadge.and.returnValue(of({ data: mockQuests }));
    //   spyOn(console, 'log');

    //   component.ngOnInit();
    //   tick();

    //   expect(component.imagePuzzlePieces.length).toBeGreaterThan(0);
    //   expect(console.log).toHaveBeenCalledWith('🔹 Total Unique Quests for Badge 1: 2');
    // }));

    // it('should not split image if no quests are found', fakeAsync(() => {
    //   mockBadgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
    //   mockBadgeService.getQuestsForBadge.and.returnValue(of({ data: [] }));
    //   spyOn(console, 'log');

    //   component.ngOnInit();
    //   tick();

    //   expect(console.log).toHaveBeenCalledWith('No quests found for badge 1, skipping image split.');
    // }));

    it('should update puzzle pieces for active badge', () => {
      component.imagePuzzlePieces = [
        {
          imageSrc: '/assets/badge1.png',
          badgeId: 1,
          pieces: [
            { id: 0, src: 'piece1.png', position: '0px 0px', isPlaced: false, isTransparent: true },
            { id: 1, src: 'piece2.png', position: '-100px 0px', isPlaced: false, isTransparent: true },
          ],
        },
      ];
      component.imageList = ['/assets/badge1.png'];
      component.completedBadges = mockBadges;
      component.updatePuzzlePieces();

      expect(component.puzzlePieces.length).toBe(2);
      expect(component.gridStyles['gridTemplateColumns']).toBe('repeat(2, 1fr)');
    });
  });

  describe('Journey Popup', () => {
    it('should open journey popup on navigateToJourney', () => {
      component.navigateToJourney(1);
      expect(component.isPopupActive).toBeTrue();
    });

    it('should fetch quests for badge when navigating to journey', fakeAsync(() => {
      mockBadgeService.getQuestsForBadge.and.returnValue(of(mockQuests));
      component.fetchQuestDetails(1);
      tick();

      expect(component.medalQuests.length).toBe(2);
      expect(component.medalQuests[0].title).toBe('Quest 1');
      expect(component.showMedalPopupFlag).toBeTrue();
    }));

    it('should handle empty quest response', fakeAsync(() => {
      mockBadgeService.getQuestsForBadge.and.returnValue(of([]));
      spyOn(console, 'warn');

      component.fetchQuestDetails(1);
      tick();

      expect(component.medalQuests).toEqual([]);
      expect(console.warn).toHaveBeenCalledWith('❗ No quests found for badge ID: 1');
    }));

    it('should close popup when close event is emitted', () => {
      component.isPopupActive = true;
      component.onClosePopup();
      expect(component.showPopup).toBeFalse();
    });
  });

  describe('Utility Functions', () => {
    it('should calculate time taken between dates', () => {
      const timeTaken = component.calculateTimeTaken('2025-05-01', '2025-05-10');
      expect(timeTaken).toBe('9 days');
    });

    it('should return N/A for invalid dates', () => {
      const timeTaken = component.calculateTimeTaken('', '2025-05-10');
      expect(timeTaken).toBe('N/A');
    });

    it('should return badge image by badgeId', () => {
      component.completedBadges = mockBadges;
      const image = component.getBadgeImageByBadgeId(1);
      expect(image).toBe('/assets/badge1.png');
    });

    it('should return default image if badge not found', () => {
      component.completedBadges = mockBadges;
      const image = component.getBadgeImageByBadgeId(999);
      expect(image).toBe('/assets/default.png');
    });

    it('should return puzzle pieces for active image', () => {
      component.imagePuzzlePieces = [
        { imageSrc: '/assets/badge1.png', badgeId: 1, pieces: [{ id: 0, src: 'piece1.png' }] },
      ];
      component.imageList = ['/assets/badge1.png'];
      component.activeImageIndex = 0;

      const result = component.getPuzzlePiecesForActiveImage();
      expect(result.pieces.length).toBe(1);
      expect(result.badgeId).toBe(1);
    });
  });
});