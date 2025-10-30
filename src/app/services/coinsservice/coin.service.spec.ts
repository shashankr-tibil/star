import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CoinService, UserCoins } from './coin.service';
import { BadgeServiceService } from '../badgesservice/badge-service.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { of, throwError } from 'rxjs';

describe('CoinService', () => {
  let service: CoinService;
  let httpMock: HttpTestingController;
  let badgeServiceMock: jasmine.SpyObj<BadgeServiceService>;
  let httpClient: HttpClient;

  const mockUserCoins: UserCoins = {
    assessmentCoins: null,
    learningCoins: 1000,
    contributionCoins: 500,
    earningCoins: 200,
    total_learning_coins: 1000,
    total_earning_coins: 200,
    total_contribution_coins: 500
  };

  beforeEach(() => {
    badgeServiceMock = jasmine.createSpyObj('BadgeServiceService', ['updateUserCoins']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        CoinService,
        { provide: BadgeServiceService, useValue: badgeServiceMock }
      ]
    });

    service = TestBed.inject(CoinService);
    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpMock.verify(); // Ensure no outstanding HTTP requests
    sessionStorage.clear(); // Clear sessionStorage after each test
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('constructor', () => {
    it('should initialize coin values on construction', () => {
      spyOn(service, 'initCoinValues');
      const newService = TestBed.inject(CoinService);
      expect(newService.initCoinValues).toHaveBeenCalled();
    });
  });

  describe('initCoinValues', () => {
    it('should initialize coin values from sessionStorage', () => {
      sessionStorage.setItem('learningCoins', '1000');
      sessionStorage.setItem('earningCoins', '200');
      sessionStorage.setItem('contributionCoins', '500');

      service.initCoinValues();

      service.learningCoins$.subscribe(value => expect(value).toBe(1000));
      service.earningCoins$.subscribe(value => expect(value).toBe(200));
      service.contributionCoins$.subscribe(value => expect(value).toBe(500));
    });

    it('should initialize with 0 if sessionStorage is empty', () => {
      service.initCoinValues();

      service.learningCoins$.subscribe(value => expect(value).toBe(0));
      service.earningCoins$.subscribe(value => expect(value).toBe(0));
      service.contributionCoins$.subscribe(value => expect(value).toBe(0));
    });
  });

  describe('updateCoins', () => {
    it('should update learning coins and persist to sessionStorage', () => {
      const uid = '12345';
      badgeServiceMock.updateUserCoins.and.returnValue(of({}));
      spyOn(service, 'fetchUserCoins');

      service.updateCoins(uid, 'Learning', 100);

      service.learningCoins$.subscribe(value => expect(value).toBe(100));
      expect(sessionStorage.getItem('learningCoins')).toBe('100');
      expect(badgeServiceMock.updateUserCoins).toHaveBeenCalledWith(uid, 'Learning', 100);
      expect(service.fetchUserCoins).toHaveBeenCalledWith(uid);
    });

    it('should map Assessment to Learning coins and update', () => {
      const uid = '12345';
      badgeServiceMock.updateUserCoins.and.returnValue(of({}));
      spyOn(service, 'fetchUserCoins');

      service.updateCoins(uid, 'Assessment', 150);

      service.learningCoins$.subscribe(value => expect(value).toBe(150));
      expect(sessionStorage.getItem('learningCoins')).toBe('150');
      expect(badgeServiceMock.updateUserCoins).toHaveBeenCalledWith(uid, 'Learning', 150);
      expect(service.fetchUserCoins).toHaveBeenCalledWith(uid);
    });

    it('should update earning coins and persist to sessionStorage', () => {
      const uid = '12345';
      badgeServiceMock.updateUserCoins.and.returnValue(of({}));
      spyOn(service, 'fetchUserCoins');

      service.updateCoins(uid, 'Earning', 50);

      service.earningCoins$.subscribe(value => expect(value).toBe(50));
      expect(sessionStorage.getItem('earningCoins')).toBe('50');
      expect(badgeServiceMock.updateUserCoins).toHaveBeenCalledWith(uid, 'Earning', 50);
      expect(service.fetchUserCoins).toHaveBeenCalledWith(uid);
    });

    it('should update contribution coins and persist to sessionStorage', () => {
      const uid = '12345';
      badgeServiceMock.updateUserCoins.and.returnValue(of({}));
      spyOn(service, 'fetchUserCoins');

      service.updateCoins(uid, 'Contribution', 75);

      service.contributionCoins$.subscribe(value => expect(value).toBe(75));
      expect(sessionStorage.getItem('contributionCoins')).toBe('75');
      expect(badgeServiceMock.updateUserCoins).toHaveBeenCalledWith(uid, 'Contribution', 75);
      expect(service.fetchUserCoins).toHaveBeenCalledWith(uid);
    });

    it('should not update coins if uid is empty', () => {
      service.updateCoins('', 'Learning', 100);

      service.learningCoins$.subscribe(value => expect(value).toBe(0));
      expect(sessionStorage.getItem('learningCoins')).toBeNull();
      expect(badgeServiceMock.updateUserCoins).not.toHaveBeenCalled();
    });

    it('should handle error when updating coins', () => {
      const uid = '12345';
      badgeServiceMock.updateUserCoins.and.returnValue(throwError(() => new Error('Update error')));
      spyOn(console, 'error');
      spyOn(service, 'fetchUserCoins');

      service.updateCoins(uid, 'Learning', 100);

      service.learningCoins$.subscribe(value => expect(value).toBe(100));
      expect(sessionStorage.getItem('learningCoins')).toBe('100');
      expect(console.error).toHaveBeenCalledWith('❌ Error updating coins:', jasmine.any(Error));
      expect(service.fetchUserCoins).not.toHaveBeenCalled();
    });
  });

  describe('static getLearningCoins$', () => {
    it('should throw an error as it is not implemented', () => {
      expect(() => CoinService.getLearningCoins$()).toThrowError('Method not implemented.');
    });
  });

  describe('observables', () => {
    it('should emit initial coin values', (done) => {
      service.learningCoins$.subscribe(value => {
        expect(value).toBe(0);
      });
      service.earningCoins$.subscribe(value => {
        expect(value).toBe(0);
      });
      service.contributionCoins$.subscribe(value => {
        expect(value).toBe(0);
        done();
      });
    });

    it('should emit updated coin values', (done) => {
      service.learningCoinsSubject.next(1000);

      service.learningCoins$.subscribe(value => {
        expect(value).toBe(1000);
      });
      service.earningCoins$.subscribe(value => {
        expect(value).toBe(200);
      });
      service.contributionCoins$.subscribe(value => {
        expect(value).toBe(500);
        done();
      });
    });
  });
});