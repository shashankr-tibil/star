import { ComponentFixture, TestBed, fakeAsync, tick, waitForAsync } from '@angular/core/testing';
import { CoinsDisplayComponent } from './coins-display.component';
import { CoinService } from '../../services/coinsservice/coin.service';
import { AuthService } from '../../../auth/auth.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { ChangeDetectorRef } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

describe('CoinsDisplayComponent', () => {
  let component: CoinsDisplayComponent;
  let fixture: ComponentFixture<CoinsDisplayComponent>;
  let mockCoinService: any;
  let mockAuthService: any;
  let mockBadgeService: any;
  let mockGlobalService: any;
  let mockCdRef: any;
  let userCoinsSubject: Subject<any>;
  let userBadgesSubject: Subject<any[]>;

  beforeEach(waitForAsync(() => {
    userCoinsSubject = new Subject<any>();
    userBadgesSubject = new Subject<any[]>();

    mockCoinService = {
      earningCoins$: of(0),
      contributionCoins$: of(0),
      fetchUserCoins: jasmine.createSpy('fetchUserCoins')
    };

    mockGlobalService = {
      userCoins$: userCoinsSubject.asObservable(),
      userBadges$: userBadgesSubject.asObservable(),
      fetchUserCoins: jasmine.createSpy('fetchUserCoins'),
      fetchUserBadges: jasmine.createSpy('fetchUserBadges')
    };

    mockCdRef = {
      detectChanges: jasmine.createSpy('detectChanges')
    };

    TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [],
      providers: [
        { provide: CoinService, useValue: mockCoinService },
        { provide: AuthService, useValue: {} },
        { provide: BadgeServiceService, useValue: {} },
        { provide: GlobalserviceService, useValue: mockGlobalService },
        { provide: ChangeDetectorRef, useValue: mockCdRef }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CoinsDisplayComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.learningCoins).toBe(0);
    expect(component.earningCoins).toBe(0);
    expect(component.contributionCoins).toBe(0);
    expect(component.completedBadgeCount).toBe(0);
  });

  it('should get uid from sessionStorage on init', () => {
    spyOn(sessionStorage, 'getItem').withArgs('uid').and.returnValue('test-uid');
    component.ngOnInit();
    expect(component.uid).toBe('test-uid');
  });

  it('should not fetch data if uid is not present', () => {
    spyOn(sessionStorage, 'getItem').withArgs('uid').and.returnValue(null);
    component.ngOnInit();
    expect(mockGlobalService.fetchUserCoins).not.toHaveBeenCalled();
    expect(mockGlobalService.fetchUserBadges).not.toHaveBeenCalled();
  });

  it('should fetch user coins and badges when uid is present', () => {
    spyOn(sessionStorage, 'getItem').withArgs('uid').and.returnValue('test-uid');
    component.ngOnInit();
    expect(mockGlobalService.fetchUserCoins).toHaveBeenCalledWith('test-uid');
    expect(mockGlobalService.fetchUserBadges).toHaveBeenCalledWith('test-uid');
  });

  it('should update coins when userCoins$ emits', fakeAsync(() => {
    const mockCoins = {
      total_learning_coins: 100,
      total_earning_coins: 200,
      total_contribution_coins: 300
    };
    
    component.ngOnInit();
    userCoinsSubject.next(mockCoins);
    tick();
    
    expect(component.learningCoins).toBe(100);
    expect(component.earningCoins).toBe(200);
    expect(component.contributionCoins).toBe(300);
    expect(mockCdRef.detectChanges).toHaveBeenCalled();
  }));

  it('should update badge count when userBadges$ emits', fakeAsync(() => {
    const mockBadges = [
      { bid: 1, bstatus: 'Completed' },
      { bid: 2, bstatus: 'In Progress' },
      { bid: 3, bstatus: 'Completed' }
    ];
    
    component.ngOnInit();
    userBadgesSubject.next(mockBadges);
    tick();
    
    expect(component.completedBadgeCount).toBe(2);
    expect(mockCdRef.detectChanges).toHaveBeenCalled();
  }));

  it('should handle empty badges array', fakeAsync(() => {
    component.ngOnInit();
    userBadgesSubject.next([]);
    tick();
    
    expect(component.completedBadgeCount).toBe(0);
  }));

  it('should handle coins response without expected properties', fakeAsync(() => {
    component.ngOnInit();
    userCoinsSubject.next({});
    tick();
    
    expect(component.learningCoins).toBe(0);
    expect(component.earningCoins).toBe(0);
    expect(component.contributionCoins).toBe(0);
  }));

  // it('should unsubscribe on destroy', () => {
  //   component.ngOnInit();
  //   spyOn(component.unsubscribe$, 'next');
  //   spyOn(component.unsubscribe$, 'complete');
    
  //   component.ngOnDestroy();
    
  //   expect(component.unsubscribe$.next).toHaveBeenCalled();
  //   expect(component.unsubscribe$.complete).toHaveBeenCalled();
  // });

  it('should handle errors in userCoins$ subscription', fakeAsync(() => {
    const consoleSpy = spyOn(console, 'error');
    const errorObservable = throwError(() => new Error('Test error'));
    mockGlobalService.userCoins$ = errorObservable;
    
    component.ngOnInit();
    tick();
    
    expect(consoleSpy).toHaveBeenCalled();
    expect(component.learningCoins).toBe(0);
  }));

  it('should handle errors in userBadges$ subscription', fakeAsync(() => {
    const consoleSpy = spyOn(console, 'error');
    const errorObservable = throwError(() => new Error('Test error'));
    mockGlobalService.userBadges$ = errorObservable;
    
    component.ngOnInit();
    tick();
    
    expect(consoleSpy).toHaveBeenCalled();
    expect(component.completedBadgeCount).toBe(0);
  }));

  it('should update coins when @Input changes', () => {
    component.updatedlearningCoins = 50;
    component.ngOnChanges({
      updatedlearningCoins: {
        currentValue: 50,
        previousValue: undefined,
        firstChange: true,
        isFirstChange: () => true
      }
    } as any);
    
    expect(component.learningCoins).toBe(50);
    expect(mockCdRef.detectChanges).toHaveBeenCalled();
  });
});