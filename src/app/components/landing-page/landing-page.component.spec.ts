import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LandingPageComponent, UserProfile, ProfileData } from './landing-page.component';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CommonModule, DatePipe } from '@angular/common';
import { MissionButtonGroupComponent } from '../mission-button-group/mission-button-group.component';
import { ProfileViewComponent } from '../profile-view/profile-view.component';
import { CoinsDisplayComponent } from '../coins-display/coins-display.component';
import { SmileyMeterComponent } from '../smiley-meter/smiley-meter.component';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { BadegsComponentComponent } from '../badegs-component/badegs-component.component';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { AuthService } from '../../../auth/auth.service';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { BadgeServiceService, ApiResponse } from '../../services/badgesservice/badge-service.service';
import { CoinService, UserCoins } from '../../services/coinsservice/coin.service';
import { KeycloakService } from 'keycloak-angular';
import { of, throwError } from 'rxjs';
import { ElementRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

describe('LandingPageComponent', () => {
  let component: LandingPageComponent;
  let fixture: ComponentFixture<LandingPageComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let globalServiceSpy: jasmine.SpyObj<GlobalserviceService>;
  let badgeServiceSpy: jasmine.SpyObj<BadgeServiceService>;
  let coinServiceSpy: jasmine.SpyObj<CoinService>;
  let keycloakServiceSpy: jasmine.SpyObj<KeycloakService>;
  let httpClientSpy: jasmine.SpyObj<HttpClient>;
  let routerSpy: jasmine.SpyObj<Router>;
  let httpTestingController: HttpTestingController;



  const mockApiResponse: ApiResponse = {
    status: 'success',
    data: {
      user: {
        badgeProgress: [],
        learningCoins: 1000,
        progress: 50,
        uid: '123',
        uname: 'Test User',
        email: 'test@example.com',
        func_role: 'Developer',
        org_role: 'Engineer',
      },
    },
  };


  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUser']);
    globalServiceSpy = jasmine.createSpyObj('GlobalserviceService', [
      'uuploadFileToBackend',
      'getImageByUid',
      'fetchUserProfile',
    ]);
    badgeServiceSpy = jasmine.createSpyObj('BadgeServiceService', ['getUserProfile']);
    coinServiceSpy = jasmine.createSpyObj('CoinService', ['getUserCoins']); // Added method
    keycloakServiceSpy = jasmine.createSpyObj('KeycloakService', ['logout']);
    httpClientSpy = jasmine.createSpyObj('HttpClient', ['get', 'post']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [
        LandingPageComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        CommonModule,
        MissionButtonGroupComponent,
        ProfileViewComponent,
        CoinsDisplayComponent,
        SmileyMeterComponent,
        NotificationPopupComponent,
        BadegsComponentComponent,
      ],
      providers: [
        DatePipe,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: GlobalserviceService, useValue: globalServiceSpy },
        { provide: BadgeServiceService, useValue: badgeServiceSpy },
        { provide: CoinService, useValue: coinServiceSpy },
        { provide: KeycloakService, useValue: keycloakServiceSpy },
        { provide: HttpClient, useValue: httpClientSpy },
        { provide: Router, useValue: routerSpy },
        MissionStateService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LandingPageComponent);
    component = fixture.componentInstance;
    httpTestingController = TestBed.inject(HttpTestingController);
    globalServiceSpy.userID$ = of([]);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
  //   it('should load user profile from localStorage if available', () => {
  //     spyOn(localStorage, 'YT3: 4 - error TS2345: Argument of type 'Observable<null>' is not assignable to parameter of type 'Observable<ApiResponse>'.



  // spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(mockUserProfile));
  //     spyOn(component, 'fetchUserId');
  //     spyOn(component, 'refreshBadges');
  //     spyOn(component, 'getImage');
  //     spyOn(component, 'uploadImage');

  //     component.ngOnInit();

  //     expect(localStorage.getItem).toHaveBeenCalledWith('userProfile');
  //     expect(component.userProfile).toEqual(mockUserProfile);
  //     expect(component.profileData).toEqual({
  //       name: mockUserProfile.uname,
  //       email: mockUserProfile.email,
  //       image: mockUserProfile.image,
  //       department: mockUserProfile.department,
  //       project: mockUserProfile.project,
  //     });
  //     expect(component.getImage).toHaveBeenCalledWith(mockUserProfile.uid);
  //     expect(component.uploadImage).toHaveBeenCalledWith(mockUserProfile.uid);
  //     expect(component.refreshBadges).toHaveBeenCalled();
  //     expect(component.fetchUserId).toHaveBeenCalled();
  //   });

    it('should call fetchUserProfile if no profile in localStorage', () => {
      spyOn(localStorage, 'getItem').and.returnValue(null);
      spyOn(component, 'fetchUserProfile').and.returnValue(Promise.resolve('123'));
      spyOn(component, 'fetchUserId');

      component.ngOnInit();

      expect(localStorage.getItem).toHaveBeenCalledWith('userProfile');
      expect(component.fetchUserProfile).toHaveBeenCalled();
      expect(component.fetchUserId).toHaveBeenCalled();
    });
  });

  describe('fetchUserProfile', () => {
    it('should fetch user profile and set userProfile and profileData', fakeAsync(() => {
      const mockAuthUser = { email: 'test@example.com' };
      authServiceSpy.getUser.and.returnValue(Promise.resolve(mockAuthUser));
      badgeServiceSpy.getUserProfile.and.returnValue(of(mockApiResponse));
      spyOn(localStorage, 'setItem');

      component.fetchUserProfile();
      tick();

      expect(authServiceSpy.getUser).toHaveBeenCalled();
      expect(badgeServiceSpy.getUserProfile).toHaveBeenCalledWith({ email: mockAuthUser.email });
      expect(component.userProfile).toEqual({
        uid: mockApiResponse.data.user.uid,
        uname: mockApiResponse.data.user.uname,
        email: mockApiResponse.data.user.email,
        image: '/assets/default-avatar.png',
        department: 'N/A',
        project: 'N/A',
        learningCoins: 0,
        badgeProgress: [],
      });
      expect(localStorage.setItem).toHaveBeenCalledWith('userProfile', JSON.stringify(component.userProfile));
    }));

    it('should handle error when auth user is missing', fakeAsync(() => {
      authServiceSpy.getUser.and.returnValue(Promise.resolve(null));
      spyOn(console, 'error');

      component.fetchUserProfile();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ Auth user missing');
    }));

    it('should handle error when API returns undefined response', fakeAsync(() => {
      const mockAuthUser = { email: 'test@example.com' };
      authServiceSpy.getUser.and.returnValue(Promise.resolve(mockAuthUser));
      // badgeServiceSpy.getUserProfile.and.returnValue(of({ status: 'error', data: null } as ApiResponse));
      spyOn(console, 'error');

      component.fetchUserProfile();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ API returned undefined response.');
    }));

    it('should handle unexpected API response format', fakeAsync(() => {
      const mockAuthUser = { email: 'test@example.com' };
      authServiceSpy.getUser.and.returnValue(Promise.resolve(mockAuthUser));
      badgeServiceSpy.getUserProfile.and.returnValue(of({ status: 'error', data: {} } as ApiResponse));
      spyOn(console, 'error');

      component.fetchUserProfile();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ API returned unexpected data format:', { status: 'error', data: {} });
    }));

    it('should handle fetchUserProfile error', fakeAsync(() => {
      authServiceSpy.getUser.and.returnValue(Promise.reject(new Error('Auth error')));
      spyOn(console, 'error');

      component.fetchUserProfile();
      tick();

      expect(console.error).toHaveBeenCalledWith('❌ fetchUserProfile error:', jasmine.any(Error));
    }));
  });

  describe('uploadImage', () => {
    it('should upload image successfully', fakeAsync(() => {
      const mockBlob = new Blob([''], { type: 'image/png' });
      httpClientSpy.get.and.returnValue(of(mockBlob));
      spyOn(globalServiceSpy, 'uuploadFileToBackend');

      component.uploadImage('123');
      tick();

      // expect(httpClientSpy.get).toHaveBeenCalledWith('assets/profile_img.png', { responseType: 'blob' });
      expect(globalServiceSpy.uuploadFileToBackend).toHaveBeenCalledWith(jasmine.any(File), '123');
    }));

    it('should handle error during image upload', fakeAsync(() => {
      httpClientSpy.get.and.returnValue(throwError(() => new Error('Image fetch error')));
      spyOn(console, 'error');

      component.uploadImage('123');
      tick();

      expect(console.error).toHaveBeenCalledWith('🚨 Error during image blob fetch or conversion:', jasmine.any(Error));
    }));
  });

  describe('toggleProfileDropdown', () => {
    it('should toggle isProfileDropdownVisible', () => {
      component.isProfileDropdownVisible = false;
      component.toggleProfileDropdown();
      expect(component.isProfileDropdownVisible).toBe(true);

      component.toggleProfileDropdown();
      expect(component.isProfileDropdownVisible).toBe(false);
    });
  });

  describe('onClickOutside', () => {
    it('should hide dropdown if clicked outside', () => {
      component.isProfileDropdownVisible = true;
      component.dropdownRef = { nativeElement: { contains: () => false } } as ElementRef;
      component.onClickOutside({} as MouseEvent);
      expect(component.isProfileDropdownVisible).toBe(false);
    });

    it('should not hide dropdown if clicked inside', () => {
      component.isProfileDropdownVisible = true;
      component.dropdownRef = { nativeElement: { contains: () => true } } as ElementRef;
      component.onClickOutside({} as MouseEvent);
      expect(component.isProfileDropdownVisible).toBe(true);
    });
  });

  describe('showProfilePopup', () => {
    it('should set isProfilePopupVisible to true', () => {
      component.isProfilePopupVisible = false;
      component.showProfilePopup();
      expect(component.isProfilePopupVisible).toBe(true);
    });
  });

  describe('hideProfilePopup', () => {
    it('should set isProfilePopupVisible to false', () => {
      component.isProfilePopupVisible = true;
      component.hideProfilePopup();
      expect(component.isProfilePopupVisible).toBe(false);
    });
  });

  describe('toggleNotifications', () => {
    it('should toggle isNotificationVisible', () => {
      component.isNotificationVisible = false;
      component.toggleNotifications();
      expect(component.isNotificationVisible).toBe(true);

      component.toggleNotifications();
      expect(component.isNotificationVisible).toBe(false);
    });
  });

  describe('logout', () => {
    it('should call keycloakService.logout with redirect URL', () => {
      component.logout();
      expect(keycloakServiceSpy.logout).toHaveBeenCalledWith(environment.logoutRedirectUrl);
    });
  });

  describe('getImage', () => {
    it('should fetch image successfully', fakeAsync(() => {
      const mockImage = 'data:image/png;base64,abc123';
      globalServiceSpy.getImageByUid.and.returnValue(Promise.resolve(mockImage));

      component.getImage('123');
      tick();

      expect(globalServiceSpy.getImageByUid).toHaveBeenCalledWith('123');
      expect(component.profileImage).toBe(mockImage);
    }));

    it('should handle error when fetching image', fakeAsync(() => {
      globalServiceSpy.getImageByUid.and.returnValue(Promise.reject(new Error('Image fetch error')));
      spyOn(console, 'log');

      component.getImage('123');
      tick();

      expect(console.log).toHaveBeenCalledWith('something went wrong', jasmine.any(Error));
    }));
  });

  describe('refreshBadges', () => {
    it('should log error if uid is missing', () => {
      component.userProfile = null;
      spyOn(console, 'error');

      component.refreshBadges();

      expect(console.error).toHaveBeenCalledWith('❌ UID is missing. Badges cannot be fetched.');
    });
  });

  describe('fetchUserId', () => {
    it('should subscribe to userID$ observable', () => {
      spyOn(component, 'fetchUserId').and.callThrough();
      component.ngOnInit();
      expect(component.fetchUserId).toHaveBeenCalled();
    });
  });
});