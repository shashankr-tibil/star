import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { By } from '@angular/platform-browser';
import { MissionButtonGroupComponent } from './mission-button-group.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd } from '@angular/router';
import { Subject, Subscription } from 'rxjs';

describe('MissionButtonGroupComponent', () => {
  let component: MissionButtonGroupComponent;
  let fixture: ComponentFixture<MissionButtonGroupComponent>;
  let router: Router;
  let routerEventsSubject: Subject<any>;
  let mockRouter: any;

  beforeEach(async () => {
    routerEventsSubject = new Subject<any>(); // Mock router events
    mockRouter = {
      navigate: jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true)),
      events: routerEventsSubject.asObservable(),
      url: '/home/console-view', // Configurable URL
    };

    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        FormsModule,
        RouterTestingModule.withRoutes([]),
        MissionButtonGroupComponent,
      ],
      providers: [
        {
          provide: Router,
          useValue: mockRouter,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MissionButtonGroupComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    routerEventsSubject.complete(); // Clean up the subject
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render all navigation buttons', () => {
    const buttons = fixture.debugElement.queryAll(By.css('.mission-btn'));
    expect(buttons.length).toBe(4);

    const buttonNames = buttons.map(btn => btn.query(By.css('.name')).nativeElement.textContent.trim());
    expect(buttonNames).toEqual(['Home', 'Current Mission', 'Upcoming Mission', 'My Journey']);
  });

  it('should initialize button selection based on current route', () => {
    expect(component.isHomeClickSelected).toBeTrue();
    expect(component.isCurrentMissionSelected).toBeFalse();
    expect(component.isUpcomingMissionSelected).toBeFalse();
    expect(component.isMyJourneySelected).toBeFalse();
  });

  describe('onHomeClick', () => {
    it('should set isHomeClickSelected, emit HomeClick event, and navigate to home/console-view', fakeAsync(() => {
      const homeClickSpy = spyOn(component.HomeClick, 'emit');
      component.isCurrentMissionSelected = true; // Set another button as selected

      const homeButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(1)'));
      homeButton.triggerEventHandler('click', null);
      tick();

      expect(component.isHomeClickSelected).toBeTrue();
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
      expect(homeClickSpy).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['home/console-view']);
    }));
  });

  describe('onCurrentMissionClick', () => {
    it('should set isCurrentMissionSelected, emit currentMissionClick event, and navigate to home/current-mission', fakeAsync(() => {
      const currentMissionClickSpy = spyOn(component.currentMissionClick, 'emit');
      component.isHomeClickSelected = true; // Set another button as selected

      const currentMissionButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(2)'));
      currentMissionButton.triggerEventHandler('click', null);
      tick();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeTrue();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
      expect(currentMissionClickSpy).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['home/current-mission']);
    }));
  });

  describe('onCompletedMissionClick', () => {
    it('should set isMyJourneySelected, emit completedMissionClick event, and navigate to home/my-journey', fakeAsync(() => {
      const completedMissionClickSpy = spyOn(component.completedMissionClick, 'emit');
      component.isHomeClickSelected = true; // Set another button as selected

      const myJourneyButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(4)'));
      myJourneyButton.triggerEventHandler('click', null);
      tick();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeTrue();
      expect(completedMissionClickSpy).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['home/my-journey']);
    }));
  });

  describe('route-based selection', () => {
    it('should update selection to Current Mission when route is home/current-mission', fakeAsync(() => {
      mockRouter.url = '/home/current-mission';
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeTrue();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
    }));

    it('should update selection to Upcoming Mission when route is home/upcoming-mission', fakeAsync(() => {
      mockRouter.url = '/home/upcoming-mission';
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeTrue();
      expect(component.isMyJourneySelected).toBeFalse();
    }));

    it('should update selection to My Journey when route is home/my-journey', fakeAsync(() => {
      mockRouter.url = '/home/my-journey';
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeTrue();
    }));

    it('should reset all selections for an unrecognized route', fakeAsync(() => {
      mockRouter.url = '/some/other/route';
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
    }));

    it('should update selection on NavigationEnd event', fakeAsync(() => {
      component.isHomeClickSelected = true; // Initial state
      routerEventsSubject.next(new NavigationEnd(1, '/home/current-mission', '/home/current-mission'));
      tick();

      expect(component.isHomeClickSelected).toBeFalse();
      expect(component.isCurrentMissionSelected).toBeTrue();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
    }));

    it('should ignore non-NavigationEnd events', fakeAsync(() => {
      component.isHomeClickSelected = true; // Initial state
      routerEventsSubject.next({ type: 'SomeOtherEvent' }); // Non-NavigationEnd event
      tick();

      expect(component.isHomeClickSelected).toBeTrue(); // State unchanged
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
    }));
  });

  describe('ngOnDestroy', () => {
    it('should unsubscribe from router events', () => {
      const unsubscribeSpy = spyOn(component['routerSubscription'] as Subscription, 'unsubscribe');
      component.ngOnDestroy();

      expect(unsubscribeSpy).toHaveBeenCalled();
    });

    it('should not throw if routerSubscription is undefined', () => {
      (component as any)['routerSubscription'] = undefined;
      expect(() => component.ngOnDestroy()).not.toThrow();
    });
  });

  describe('button styles', () => {
    it('should apply selected class to Home button when isHomeClickSelected is true', () => {
      component.isHomeClickSelected = true;
      fixture.detectChanges();

      const homeButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(1)'));
      expect(homeButton.classes['selected']).toBeTrue();
    });

    it('should apply selected class to Current Mission button when isCurrentMissionSelected is true', () => {
      component.isCurrentMissionSelected = true;
      fixture.detectChanges();

      const currentMissionButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(2)'));
      expect(currentMissionButton.classes['selected']).toBeTrue();
    });

    it('should apply selected class to Upcoming Mission button when isUpcomingMissionSelected is true', () => {
      component.isUpcomingMissionSelected = true;
      fixture.detectChanges();

      const upcomingMissionButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(3)'));
      expect(upcomingMissionButton.classes['selected']).toBeTrue();
    });

    it('should apply selected class to My Journey button when isMyJourneySelected is true', () => {
      component.isMyJourneySelected = true;
      fixture.detectChanges();

      const myJourneyButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(4)'));
      expect(myJourneyButton.classes['selected']).toBeTrue();
    });
  });

  describe('edge cases', () => {
    it('should handle navigation failure gracefully', fakeAsync(() => {
      const homeClickSpy = spyOn(component.HomeClick, 'emit');
      (router.navigate as jasmine.Spy).and.returnValue(Promise.reject('Navigation failed'));

      const homeButton = fixture.debugElement.query(By.css('.mission-btn:nth-child(1)'));
      homeButton.triggerEventHandler('click', null);
      tick();

      expect(component.isHomeClickSelected).toBeTrue();
      expect(homeClickSpy).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['home/console-view']);
    }));

    it('should normalize routes with leading slashes', fakeAsync(() => {
      mockRouter.url = '///home/console-view';
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.isHomeClickSelected).toBeTrue();
      expect(component.isCurrentMissionSelected).toBeFalse();
      expect(component.isUpcomingMissionSelected).toBeFalse();
      expect(component.isMyJourneySelected).toBeFalse();
    }));
  });
});