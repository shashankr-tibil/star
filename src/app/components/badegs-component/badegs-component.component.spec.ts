import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { BadegsComponentComponent } from './badegs-component.component';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../../auth/auth.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { Router } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';
import { Observable, of, Subject, throwError, Subscription } from 'rxjs';
import { Component, NgModule } from '@angular/core';

// Mock LearningBadgesComponent
@Component({ selector: 'app-learning-badges', template: '' })
class LearningBadgesStubComponent {}

// Testing module to declare the stub component
@NgModule({
  declarations: [LearningBadgesStubComponent],
  exports: [LearningBadgesStubComponent]
})
class TestingModule {}

describe('BadegsComponentComponent', () => {
  let component: BadegsComponentComponent;
  let fixture: ComponentFixture<BadegsComponentComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let badgeService: jasmine.SpyObj<BadgeServiceService>;
  let globalService: jasmine.SpyObj<GlobalserviceService>;
  let router: Router;
  let datePipe: DatePipe;
  let userBadgesSubject: Subject<any[]>;

  const mockUserProfile: any = {
    uid: 'user123',
    uname: 'John Doe',
    email: 'john.doe@example.com',
    image: '/assets/default-avatar.png',
    department: 'N/A',
    project: 'N/A',
    learningCoins: 0,
    badgeProgress: []
  };

  const mockBadges = [
    { bid: '1', bstatus: 'Completed', unlocked_at: '2025-05-01', btype: 'learning' },
    { bid: '2', bstatus: 'InProgress', unlocked_at: null, btype: 'contribution' },
    { bid: '3', bstatus: 'Assigned', unlocked_at: null, btype: 'earning' }
  ];

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getUser']);
    const badgeServiceSpy = jasmine.createSpyObj('BadgeServiceService', ['getUserProfile', 'getBadgesByUid']);
    const globalServiceSpy = jasmine.createSpyObj('GlobalserviceService', ['getBadgeSummaryByUid'], {
      userBadges$: new Subject<any[]>()
    });

    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        RouterTestingModule.withRoutes([]),
        BadegsComponentComponent,
        TestingModule
      ],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: BadgeServiceService, useValue: badgeServiceSpy },
        { provide: GlobalserviceService, useValue: globalServiceSpy },
        DatePipe,
        ChangeDetectorRef
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BadegsComponentComponent);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    badgeService = TestBed.inject(BadgeServiceService) as jasmine.SpyObj<BadgeServiceService>;
    globalService = TestBed.inject(GlobalserviceService) as jasmine.SpyObj<GlobalserviceService>;
    router = TestBed.inject(Router);
    datePipe = TestBed.inject(DatePipe);
    userBadgesSubject = globalService.userBadges$ as Subject<any[]>;
  });

  beforeEach(() => {
    // Mock localStorage
    spyOn(localStorage, 'getItem').and.callFake((key: string) => {
      if (key === 'userProfile') {
        return JSON.stringify(mockUserProfile);
      }
      return null;
    });
    spyOn(localStorage, 'setItem').and.callFake(() => {});
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    // it('should load user profile from localStorage and initialize badge counts', fakeAsync(() => {
    //   authService.getUser.and.returnValue(Promise.resolve({ data: { email: 'john.doe@example.com' } }));
    //   badgeService.getUserProfile.and.returnValue(of({ status: 'success', data: mockUserProfile }));
    //   globalService.getBadgeSummaryByUid.and.callThrough();
    //   spyOn(component, 'loadUserProfile').and.callThrough();

    //   component.ngOnInit();
    //   tick();
    //   fixture.detectChanges();

    //   expect(component.loadUserProfile).toHaveBeenCalled();
    //   expect(component.userProfile).toEqual(mockUserProfile);
    //   expect(component.profileData).toEqual({
    //     name: mockUserProfile.uname,
    //     email: mockUserProfile.email,
    //     image: mockUserProfile.image,
    //     department: mockUserProfile.department,
    //     project: mockUserProfile.project
    //   });
    //   expect(component.uid).toBe(mockUserProfile.uid);
    //   expect(globalService.getBadgeSummaryByUid).toHaveBeenCalledWith(mockUserProfile.uid);

    //   userBadgesSubject.next(mockBadges);
    //   fixture.detectChanges();
    //   expect(component.totalBadgesCount).toBe(mockBadges.length);
    //   expect(component.completedBadgeCount).toBe(1);
    // }));

    it('should log warning if user profile is not found', fakeAsync(() => {
      (localStorage.getItem as jasmine.Spy).and.returnValue(null);
      authService.getUser.and.returnValue(Promise.resolve(null));
      spyOn(console, 'warn');

      component.ngOnInit();
      tick();

      expect(console.warn).toHaveBeenCalledWith('❗ User profile not found. Badges cannot be fetched.');
      expect(component.userProfile).toBeNull();
      expect(component.profileData).toBeNull();
      expect(component.uid).toBe('');
    }));
  });

  describe('ngOnDestroy', () => {
    it('should unsubscribe from userBadges$ observable', fakeAsync(() => {
      const subscriptionSpy = jasmine.createSpyObj<Subscription>('Subscription', ['unsubscribe']);
      spyOn(component.userBadges$, 'pipe').and.returnValue({
        subscribe: () => subscriptionSpy
      } as any);

      component.ngOnInit();
      tick();
      component.ngOnDestroy();

      expect(subscriptionSpy.unsubscribe).toHaveBeenCalled();
    }));
  });

  describe('refreshBadges', () => {
    it('should fetch and process badges successfully', () => {
      component.userProfile = mockUserProfile;
      badgeService.getBadgesByUid.and.returnValue(of({ data: mockBadges }));
      spyOn(datePipe, 'transform').and.returnValue('01 May 2025');

      component.refreshBadges();

      expect(badgeService.getBadgesByUid).toHaveBeenCalledWith(mockUserProfile.uid);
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
      badgeService.getBadgesByUid.and.returnValue(of({ data: [] }));
      spyOn(console, 'warn');

      component.refreshBadges();

      expect(component.allBadges).toEqual([]);
      expect(component.completedBadges).toEqual([]);
      expect(console.warn).toHaveBeenCalledWith('⚠️ No badges found.');
    });

    it('should handle error when fetching badges', () => {
      component.userProfile = mockUserProfile;
      badgeService.getBadgesByUid.and.returnValue(throwError(() => new Error('API Error')));
      spyOn(console, 'error');

      component.refreshBadges();

      expect(component.allBadges).toEqual([]);
      expect(component.completedBadges).toEqual([]);
      expect(console.error).toHaveBeenCalledWith('❌ Error fetching badges:', jasmine.any(Error));
    });

    it('should log error if UID is missing', () => {
      component.userProfile = null;
      spyOn(console, 'error');

      component.refreshBadges();

      expect(console.error).toHaveBeenCalledWith('❌ UID is missing. Badges cannot be fetched.');
    });
  });

  describe('loadUserProfile', () => {
    
  });

  describe('getBadgeTypeByStatus', () => {
    it('should return btype if provided', () => {
      const result = component.getBadgeTypeByStatus('Completed', 'custom');
      expect(result).toBe('custom');
    });

    it('should return mapped badge type for known status', () => {
      const result = component.getBadgeTypeByStatus('Completed');
      expect(result).toBe('learning');
    });

    it('should return unknown for unmapped status', () => {
      const result = component.getBadgeTypeByStatus('Unknown');
      expect(result).toBe('unknown');
    });
  });

  describe('getBadgeCount', () => {
    it('should return count of badges with given status', () => {
      component.completedBadges = mockBadges;
      const count = component.getBadgeCount('Completed');
      expect(count).toBe(1);
    });

    it('should return 0 if no completed badges', () => {
      component.completedBadges = [];
      spyOn(console, 'warn');
      const count = component.getBadgeCount('Completed');
      expect(count).toBe(0);
      expect(console.warn).toHaveBeenCalledWith('⚠️ No completed badges found for status: Completed');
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

  describe('showLearningBadge', () => {
    it('should navigate to learning-badges route', () => {
      spyOn(router, 'navigate');
      component.showLearningBadge();
      expect(router.navigate).toHaveBeenCalledWith(['/home/learning-badges']);
    });
  });

  describe('template interactions', () => {
    it('should display badge counts correctly', () => {
      component.completedBadgeCount = 2;
      component.totalBadgesCount = 5;
      fixture.detectChanges();

      const rewardText = fixture.nativeElement.querySelector('.reward-text').textContent;
      expect(rewardText).toContain('2 / 5');
    });

    it('should call showLearningBadge on reward image click', () => {
      spyOn(component, 'showLearningBadge');
      fixture.detectChanges();

      const rewardImg = fixture.nativeElement.querySelector('.reward');
      rewardImg.click();

      expect(component.showLearningBadge).toHaveBeenCalled();
    });
  });
});