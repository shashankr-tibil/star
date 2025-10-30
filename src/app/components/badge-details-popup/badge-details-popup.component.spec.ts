import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';
import { of, throwError } from 'rxjs';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { BadgeDetailsPopupComponent } from './badge-details-popup.component';

describe('BadgeDetailsPopupComponent', () => {
  let component: BadgeDetailsPopupComponent;
  let fixture: ComponentFixture<BadgeDetailsPopupComponent>;
  let mockBadgeService: jasmine.SpyObj<BadgeServiceService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockCdr: jasmine.SpyObj<ChangeDetectorRef>;

  const mockQuests = [
    {
      qname: 'Quest 1',
      startDate: '2023-10-01T10:00:00',
      completedDate: '2023-10-01T12:00:00',
      reward: 100,
      status: 'Completed'
    },
    {
      qname: 'Quest 2',
      startDate: '2023-10-02T10:00:00',
      reward: 100,
      status: 'In Progress'
    }
  ];

  beforeEach(async () => {
    mockBadgeService = jasmine.createSpyObj<BadgeServiceService>('BadgeServiceService', ['getQuestsForBadge']);
    mockRouter = jasmine.createSpyObj<Router>('Router', ['navigate']);
    mockCdr = jasmine.createSpyObj<ChangeDetectorRef>('ChangeDetectorRef', ['detectChanges']);

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterLink, BadgeDetailsPopupComponent],
      providers: [
        { provide: BadgeServiceService, useValue: mockBadgeService },
        { provide: Router, useValue: mockRouter },
        { provide: ChangeDetectorRef, useValue: mockCdr }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BadgeDetailsPopupComponent);
    component = fixture.componentInstance;
    spyOn(console, 'log');
    spyOn(console, 'warn');
    spyOn(console, 'error');
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('Inputs and DOM Rendering', () => {
    it('should display badge title from badge.bname', () => {
      component.badge = { bname: 'Test Badge', bid: 1, bstatus: 'Completed' };
      fixture.detectChanges();
      const titleElement = fixture.debugElement.query(By.css('.badge-title')).nativeElement;
      expect(titleElement.textContent).toContain('Test Badge');
    });

    it('should display default badge name if badge.bname is missing', () => {
      component.badge = { bid: 1, bstatus: 'Completed' };
      fixture.detectChanges();
      const titleElement = fixture.debugElement.query(By.css('.badge-title')).nativeElement;
      expect(titleElement.textContent).toContain('Badge Name');
    });

    it('should display completed and total quests', () => {
      component.completedQuests = 3;
      component.totalQuests = 5;
      fixture.detectChanges();
      const questButton = fixture.debugElement.query(By.css('.quest-btn')).nativeElement;
      expect(questButton.textContent).toContain('Quests - 3/5');
    });

    it('should display earned and total quest coins', () => {
      component.earnedCoins = 300;
      component.totalQuestCoins = 500;
      fixture.detectChanges();
      const coinButton = fixture.debugElement.query(By.css('.coin-btn')).nativeElement;
      expect(coinButton.textContent).toContain('300/500');
    });

    it('should render quest details for completed quest', () => {
      component.quests = [
        {
          title: 'Quest 1',
          startdate: '2023-10-01T10:00:00',
          timeTaken: '_less than a day',
          completeddate: '2023-10-01T12:00:00',
          reward: 100,
          status: 'Completed'
        }
      ];
      fixture.detectChanges();
      const questTitle = fixture.debugElement.query(By.css('.quest-section h3')).nativeElement;
      expect(questTitle.textContent).toContain('Quest 1');

      const timelineItems = fixture.debugElement.queryAll(By.css('.timeline-item span'));
      expect(timelineItems.length).toBe(3);
      expect(timelineItems[0].nativeElement.textContent).toContain('Started on 01 Oct 2023, 10:00 AM');
      expect(timelineItems[1].nativeElement.textContent).toContain('Time taken • _less than a day');
      expect(timelineItems[2].nativeElement.textContent).toContain('Completed on 01 Oct 2023, 12:00 PM');

      const reward = fixture.debugElement.query(By.css('.quest-reward span')).nativeElement;
      expect(reward.textContent).toContain('100');

      const questSection = fixture.debugElement.query(By.css('.quest-section'));
      expect(questSection.classes['Completed']).toBeTrue();
      expect(questSection.classes['not-started']).toBeFalsy();
    });

    it('should render quest status for non-completed quest', () => {
      component.quests = [
        {
          title: 'Quest 2',
          startdate: '2023-10-02T10:00:00',
          reward: 100,
          status: 'In Progress'
        }
      ];
      fixture.detectChanges();
      const questTitle = fixture.debugElement.query(By.css('.quest-section h3')).nativeElement;
      expect(questTitle.textContent).toContain('Quest 2');

      const questStatus = fixture.debugElement.query(By.css('.quest-status')).nativeElement;
      expect(questStatus.textContent).toContain('Complete the quest to view the timeline');

      const timeline = fixture.debugElement.query(By.css('.quest-timeline'));
      expect(timeline).toBeNull();

      const questSection = fixture.debugElement.query(By.css('.quest-section'));
      expect(questSection.classes['Completed']).toBeFalsy();
      expect(questSection.classes['not-started']).toBeTrue();

      const reward = fixture.debugElement.query(By.css('.quest-reward span')).nativeElement;
      expect(reward.textContent).toContain('100');
    });

    it('should render unlock section for assigned badge', () => {
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Assigned' };
      fixture.detectChanges();
      const unlockSection = fixture.debugElement.query(By.css('.unlock-section'));
      expect(unlockSection).toBeTruthy();
      const unlockButton = fixture.debugElement.query(By.css('.unlock-btn')).nativeElement;
      expect(unlockButton.textContent).toContain('Unlock Mission');
    });

    it('should not render unlock section for non-assigned badge', () => {
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      fixture.detectChanges();
      const unlockSection = fixture.debugElement.query(By.css('.unlock-section'));
      expect(unlockSection).toBeNull();
    });

    it('should handle badgeTitle input (though unused in template)', () => {
      component.badgeTitle = 'Unused Title';
      fixture.detectChanges();
      expect(component.badgeTitle).toBe('Unused Title');
    });
  });

  describe('Output Events', () => {
    it('should emit close event when close button is clicked', () => {
      spyOn(component.close, 'emit');
      const closeButton = fixture.debugElement.query(By.css('.close-btn'));
      closeButton.triggerEventHandler('click', null);
      expect(component.close.emit).toHaveBeenCalled();
    });

    it('should emit close event when overlay is clicked', () => {
      spyOn(component.close, 'emit');
      const overlay = fixture.debugElement.query(By.css('.popup-overlay'));
      overlay.triggerEventHandler('click', null);
      expect(component.close.emit).toHaveBeenCalled();
    });

    it('should not emit close event when popup content is clicked', () => {
      spyOn(component.close, 'emit');
      const popupContent = fixture.debugElement.query(By.css('.popup-content'));
      popupContent.triggerEventHandler('click', null);
      expect(component.close.emit).not.toHaveBeenCalled();
    });
  });

  describe('ngOnInit', () => {
    it('should call fetchQuestDetails when badge and bid are provided', () => {
      spyOn(component, 'fetchQuestDetails');
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.ngOnInit();
      expect(component.fetchQuestDetails).toHaveBeenCalledWith(1);
    });

    it('should not call fetchQuestDetails when badge is missing', () => {
      spyOn(component, 'fetchQuestDetails');
      component.badge = null;
      component.ngOnInit();
      expect(component.fetchQuestDetails).not.toHaveBeenCalled();
    });

    it('should not call fetchQuestDetails when bid is missing', () => {
      spyOn(component, 'fetchQuestDetails');
      component.badge = { bname: 'Test Badge', bstatus: 'Completed' };
      component.ngOnInit();
      expect(component.fetchQuestDetails).not.toHaveBeenCalled();
    });
  });

  describe('ngOnChanges', () => {
    it('should call fetchQuestDetails when badge changes', () => {
      spyOn(component, 'fetchQuestDetails');
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.ngOnChanges({
        badge: {
          currentValue: { bid: 1, bname: 'Test Badge', bstatus: 'Completed' },
          previousValue: null,
          firstChange: true,
          isFirstChange: () => true
        }
      });
      expect(component.fetchQuestDetails).toHaveBeenCalledWith(1);
    });

    it('should not call fetchQuestDetails when badge is unchanged', () => {
      spyOn(component, 'fetchQuestDetails');
      component.ngOnChanges({});
      expect(component.fetchQuestDetails).not.toHaveBeenCalled();
    });

    it('should log quests when quests input changes', () => {
      const testQuests = [{ title: 'Test Quest' }];
      component.quests = testQuests;
      component.ngOnChanges({
        quests: {
          currentValue: testQuests,
          previousValue: [],
          firstChange: true,
          isFirstChange: () => true
        }
      });
      expect(console.log).toHaveBeenCalledWith('🔍 Popup Received Quests:', testQuests);
    });

    it('should not log quests when quests input is unchanged', () => {
      component.ngOnChanges({});
      expect(console.log).not.toHaveBeenCalled();
    });
  });

  describe('fetchQuestDetails', () => {
    beforeEach(() => {
      mockBadgeService.getQuestsForBadge.and.returnValue(of(mockQuests));
      mockCdr.detectChanges.calls.reset(); // Reset spy to avoid interference
    });

    it('should fetch and map quests successfully', () => {
      component.uid = '123';
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.fetchQuestDetails(1);
      fixture.detectChanges(); // Ensure subscription is processed
      expect(mockBadgeService.getQuestsForBadge).toHaveBeenCalledWith('123', 1);
      expect(component.medalQuests).toEqual([
        {
          title: 'Quest 1',
          startdate: '2023-10-01T10:00:00',
          completeddate: '2023-10-01T12:00:00',
          timeTaken: '_less than a day',
          reward: 100,
          status: 'Completed'
        },
        {
          title: 'Quest 2',
          startdate: '2023-10-02T10:00:00',
          completeddate: null,
          timeTaken: 'N/A',
          reward: 100,
          status: 'In Progress'
        }
      ]);
      expect(component.quests).toEqual(component.medalQuests);
      expect(component.totalQuests).toBe(2);
      expect(component.completedQuests).toBe(1);
      expect(component.totalQuestCoins).toBe(200);
      expect(component.earnedCoins).toBe(100);
      expect(mockCdr.detectChanges).toHaveBeenCalled();
    });

    it('should handle missing uid', () => {
      component.uid = '';
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.fetchQuestDetails(1);
      fixture.detectChanges();
      expect(mockBadgeService.getQuestsForBadge).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('❌ UID or Badge ID is missing.');
      expect(component.medalQuests).toEqual([]);
      expect(component.quests).toEqual([]);
    });

    it('should handle missing bid', () => {
      component.uid = '123';
      component.badge = { bname: 'Test Badge', bstatus: 'Completed' };
      component.fetchQuestDetails(0);
      fixture.detectChanges();
      expect(mockBadgeService.getQuestsForBadge).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('❌ UID or Badge ID is missing.');
      expect(component.medalQuests).toEqual([]);
      expect(component.quests).toEqual([]);
    });

    it('should handle empty quest response', () => {
      mockBadgeService.getQuestsForBadge.and.returnValue(of([]));
      component.uid = '123';
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.fetchQuestDetails(1);
      fixture.detectChanges();
      expect(mockBadgeService.getQuestsForBadge).toHaveBeenCalledWith('123', 1);
      expect(component.medalQuests).toEqual([]);
      expect(component.quests).toEqual([]);
      expect(component.totalQuests).toBe(0);
      expect(component.completedQuests).toBe(0);
      expect(component.totalQuestCoins).toBe(0);
      expect(component.earnedCoins).toBe(0);
      expect(mockCdr.detectChanges).toHaveBeenCalled();
    });

    it('should handle null quest response data', () => {
      mockBadgeService.getQuestsForBadge.and.returnValue(of([]));
      component.uid = '123';
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.fetchQuestDetails(1);
      fixture.detectChanges();
      expect(mockBadgeService.getQuestsForBadge).toHaveBeenCalledWith('123', 1);
      expect(component.medalQuests).toEqual([]);
      expect(component.quests).toEqual([]);
      expect(component.totalQuests).toBe(0);
      expect(component.completedQuests).toBe(0);
      expect(component.totalQuestCoins).toBe(0);
      expect(component.earnedCoins).toBe(0);
      expect(mockCdr.detectChanges).toHaveBeenCalled();
    });

    it('should handle API error', () => {
      mockBadgeService.getQuestsForBadge.and.returnValue(throwError(() => new Error('API Error')));
      component.uid = '123';
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.fetchQuestDetails(1);
      fixture.detectChanges();
      expect(mockBadgeService.getQuestsForBadge).toHaveBeenCalledWith('123', 1);
      expect(console.error).toHaveBeenCalledWith('❌ Error fetching quests:', jasmine.any(Error));
      expect(component.medalQuests).toEqual([]);
      expect(component.quests).toEqual([]);
      expect(component.totalQuests).toBe(0);
      expect(component.completedQuests).toBe(0);
      expect(component.totalQuestCoins).toBe(0);
      expect(component.earnedCoins).toBe(0);
      expect(mockCdr.detectChanges).toHaveBeenCalled();
    });
  });

  describe('calculateTimeTaken', () => {
    it('should calculate time taken in days', () => {
      const start = '2023-10-01T10:00:00';
      const end = '2023-10-03T10:00:00';
      expect(component.calculateTimeTaken(start, end)).toBe('2 days');
    });

    it('should return less than a day for same-day completion', () => {
      const start = '2023-10-01T10:00:00';
      const end = '2023-10-01T12:00:00';
      expect(component.calculateTimeTaken(start, end)).toBe('_less than a day');
    });

    it('should return N/A for missing startDate', () => {
      expect(component.calculateTimeTaken('', '2023-10-01T12:00:00')).toBe('N/A');
    });

    it('should return N/A for missing completedDate', () => {
      expect(component.calculateTimeTaken('2023-10-01T10:00:00', '')).toBe('N/A');
    });

    it('should return N/A for invalid startDate', () => {
      expect(component.calculateTimeTaken('invalid', '2023-10-01T12:00:00')).toBe('N/A');
    });

    it('should return N/A for invalid completedDate', () => {
      expect(component.calculateTimeTaken('2023-10-01T10:00:00', 'invalid')).toBe('N/A');
    });
  });

  describe('unlockMission', () => {
    it('should emit close and navigate to upcoming mission', () => {
      spyOn(component.close, 'emit');
      component.unlockMission();
      expect(component.close.emit).toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['home/upcoming-mission']);
    });

    it('should trigger unlockMission when unlock button is clicked', () => {
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Assigned' };
      spyOn(component, 'unlockMission');
      fixture.detectChanges();
      const unlockButton = fixture.debugElement.query(By.css('.unlock-btn'));
      unlockButton.triggerEventHandler('click', null);
      expect(component.unlockMission).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle null badge input', () => {
      component.badge = null;
      fixture.detectChanges();
      const titleElement = fixture.debugElement.query(By.css('.badge-title')).nativeElement;
      expect(titleElement.textContent).toContain('Badge Name');
      const unlockSection = fixture.debugElement.query(By.css('.unlock-section'));
      expect(unlockSection).toBeNull();
    });

    it('should handle quests with missing fields', () => {
      component.quests = [
        {
          title: 'Quest 1',
          status: 'Completed',
          startdate: null,
          completeddate: null,
          timeTaken: 'N/A',
          reward: 0
        }
      ];
      fixture.detectChanges();
      const questTitle = fixture.debugElement.query(By.css('.quest-section h3')).nativeElement;
      expect(questTitle.textContent).toContain('Quest 1');

      const timelineItems = fixture.debugElement.queryAll(By.css('.timeline-item span'));
      expect(timelineItems.length).toBe(3);
      expect(timelineItems[0].nativeElement.textContent).toContain('Started on Date not available');
      expect(timelineItems[1].nativeElement.textContent).toContain('Time taken • N/A');
      expect(timelineItems[2].nativeElement.textContent).toContain('Completed on Date not available');

      const reward = fixture.debugElement.query(By.css('.quest-reward span')).nativeElement;
      expect(reward.textContent).toContain('0');
    });

    it('should handle case-insensitive bstatus', () => {
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'ASSIGNED' };
      fixture.detectChanges();
      const unlockSection = fixture.debugElement.query(By.css('.unlock-section'));
      expect(unlockSection).toBeTruthy();
      const unlockButton = fixture.debugElement.query(By.css('.unlock-btn')).nativeElement;
      expect(unlockButton.textContent).toContain('Unlock Mission');
    });

    it('should handle empty quests array', () => {
      component.quests = [];
      fixture.detectChanges();
      const questSections = fixture.debugElement.queryAll(By.css('.quest-section'));
      expect(questSections.length).toBe(0);
    });

    it('should handle undefined quests input', () => {
      component.quests = undefined as any;
      fixture.detectChanges();
      const questSections = fixture.debugElement.queryAll(By.css('.quest-section'));
      expect(questSections.length).toBe(0);
    });

    it('should handle null quests input', () => {
      component.quests = null as any;
      fixture.detectChanges();
      const questSections = fixture.debugElement.queryAll(By.css('.quest-section'));
      expect(questSections.length).toBe(0);
    });

    it('should handle missing uid input', () => {
      component.uid = '';
      component.badge = { bid: 1, bname: 'Test Badge', bstatus: 'Completed' };
      component.ngOnInit();
      expect(mockBadgeService.getQuestsForBadge).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('❌ UID or Badge ID is missing.');
    });
  });
});