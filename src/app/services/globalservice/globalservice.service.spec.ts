import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { GlobalserviceService } from './globalservice.service';
import { AuthService } from '../../../auth/auth.service';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';

describe('GlobalserviceService', () => {
  let service: GlobalserviceService;
  let httpMock: HttpTestingController;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    const authSpy = jasmine.createSpyObj('AuthService', ['getUser']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        GlobalserviceService,
        { provide: AuthService, useValue: authSpy }
      ]
    });

    service = TestBed.inject(GlobalserviceService);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    spyOn(console, 'log');
    spyOn(console, 'error');
    spyOn(localStorage, 'getItem');
    spyOn(localStorage, 'setItem');
  });

  afterEach(() => {
    httpMock.verify(); // Ensure no outstanding HTTP requests
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('loadUserProfileFromLocalStorage', () => {
    it('should return parsed user profile from localStorage', () => {
      const mockProfile = { id: '123', email: 'test@example.com' };
      (localStorage.getItem as jasmine.Spy).and.returnValue(JSON.stringify(mockProfile));

      const result = service.loadUserProfileFromLocalStorage();

      expect(localStorage.getItem).toHaveBeenCalledWith('userProfile');
      expect(result).toEqual(mockProfile);
    });

    it('should return null if no user profile in localStorage', () => {
      (localStorage.getItem as jasmine.Spy).and.returnValue(null);

      const result = service.loadUserProfileFromLocalStorage();

      expect(localStorage.getItem).toHaveBeenCalledWith('userProfile');
      expect(result).toBeNull();
    });
  });

  describe('updateUserCoins', () => {
    it('should update userCoinsSubject with provided data', () => {
      const mockCoins = { amount: 100 };
      let emittedValue: any;
      service.userCoins$.subscribe(value => emittedValue = value);

      service.updateUserCoins(mockCoins);

      expect(emittedValue).toEqual(mockCoins);
    });
  });

  describe('updateUserBadges', () => {
    it('should update userBadgesSubject with provided data', () => {
      const mockBadges = [{ id: 1, name: 'Badge1' }, { id: 2, name: 'Badge2' }];
      let emittedValue: any;
      service.userBadges$.subscribe(value => emittedValue = value);

      service.updateUserBadges(mockBadges);

      expect(emittedValue).toEqual(mockBadges);
    });
  });

  describe('fetchUserCoins', () => {
    it('should fetch coins and update userCoinsSubject', () => {
      const uid = '123';
      const mockResponse = { data: { amount: 100 } };
      let emittedValue: any;
      service.userCoins$.subscribe(value => emittedValue = value);

      service.fetchUserCoins(uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/coins/${uid}`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);

      expect(emittedValue).toEqual(mockResponse.data);
      expect(console.log).toHaveBeenCalledWith('User coins updated:', mockResponse.data);
    });

    it('should handle error when fetching coins fails', () => {
      const uid = '123';
      const mockError = new Error('Fetch failed');

      service.fetchUserCoins(uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/coins/${uid}`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });

      expect(console.error).toHaveBeenCalledWith('Error fetching coins:', jasmine.any(Error));
    });
  });

  describe('updateBadgeStatus', () => {
    it('should update badge status and return response', () => {
      const uid = '123';
      const badgeId = 1;
      const bstatus = 'completed';
      const mockResponse = { code: 2000, status: 'success' };

      let response: any;
      service.updateBadgeStatus(uid, badgeId, bstatus);
      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ uid, bid: badgeId, bstatus });
      expect(req.request.headers.get('Content-Type')).toBe('application/json');
      req.flush(mockResponse);

      expect(console.log).toHaveBeenCalledWith(mockResponse, mockResponse);
    });

    it('should handle error when updating badge status fails', () => {
      const uid = '123';
      const badgeId = 1;
      const bstatus = 'completed';

      service.updateBadgeStatus(uid, badgeId, bstatus);
      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });

      expect(console.error).toHaveBeenCalledWith(`Error fetching while updating the badges${badgeId}:`, jasmine.any(Error));
    });
  });

  describe('getBadgeSummaryByUid', () => {
    it('should fetch badges and update userBadgesSubject', () => {
      const uid = '123';
      const mockResponse = { data: [{ id: 1, name: 'Badge1' }, { id: 2, name: 'Badge2' }] };
      let emittedValue: any;
      service.userBadges$.subscribe(value => emittedValue = value);

      service.getBadgeSummaryByUid(uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badges/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid });
      expect(req.request.headers.get('Content-Type')).toBe('application/json');
      req.flush(mockResponse);

      expect(emittedValue).toEqual(mockResponse.data);
      expect(console.log).toHaveBeenCalledWith('Raw badge data fetched:', mockResponse.data);
    });

    it('should handle error when fetching badges fails', () => {
      const uid = '123';

      service.getBadgeSummaryByUid(uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badges/get`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });

      expect(console.error).toHaveBeenCalledWith('Error fetching badges:', jasmine.any(Error));
    });
  });

  describe('uuploadFileToBackend', () => {
    it('should upload file with FormData', () => {
      const uid = '123';
      const mockFile = new File([''], 'test.png');
      const mockResponse = { status: 'success' };

      service.uuploadFileToBackend(mockFile, uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/image`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body instanceof FormData).toBeTrue();
      expect(req.request.body.get('uid')).toBe(uid);
      expect(req.request.body.get('image')).toEqual(mockFile);
      req.flush(mockResponse);

      expect(console.log).toHaveBeenCalledWith('File uploaded!', mockResponse);
    });

    it('should handle error when file upload fails', () => {
      const uid = '123';
      const mockFile = new File([''], 'test.png');

      service.uuploadFileToBackend(mockFile, uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/image`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });

      expect(console.error).toHaveBeenCalledWith('Upload failed!', jasmine.any(Object));
    });
  });

  describe('updateFileToBackend', () => {
    it('should update file with FormData', () => {
      const uid = '123';
      const mockFile = new File([''], 'test.png');
      const mockResponse = { status: 'success' };

      service.updateFileToBackend(mockFile, uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/image/${uid}`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body instanceof FormData).toBeTrue();
      expect(req.request.body.get('image')).toEqual(mockFile);
      req.flush(mockResponse);

      expect(console.log).toHaveBeenCalledWith('File updated!', mockResponse);
    });

    it('should handle error when file update fails', () => {
      const uid = '123';
      const mockFile = new File([''], 'test.png');

      service.updateFileToBackend(mockFile, uid);

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/image/${uid}`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });

      expect(console.error).toHaveBeenCalledWith('Update failed!', jasmine.any(Object));
    });
  });

  describe('getImageByUid', () => {
    it('should resolve with base64 image string', async () => {
      const uid = '123';
      const mockResponse = { data: { image_base64: 'testBase64Data' } };
      const expectedImageSrc = 'data:image/png;base64,testBase64Data';

      const promise = service.getImageByUid(uid);
      const req = httpMock.expectOne(`${environment.backend_api_url}/user/image/${uid}`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);

      const result = await promise;
      expect(result).toBe(expectedImageSrc);
    });

    it('should reject with error when fetching image fails', async () => {
      const uid = '123';

      const promise = service.getImageByUid(uid);
      const req = httpMock.expectOne(`${environment.backend_api_url}/user/image/${uid}`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });

      await expectAsync(promise).toBeRejectedWith(jasmine.any(Object));
      expect(console.error).toHaveBeenCalledWith('Error fetching image:', jasmine.any(Object));
    });
  });
});