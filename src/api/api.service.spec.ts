import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;
  const apiUrl = 'http://localhost:3001';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ApiService]
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch user profile data', () => {
    const dummyResponse = {
      status: 'success',
      data: {
        user: {
          badgeProgress: [],
          learningCoins: 100,
          progress: 50,
          uid: '123',
          uname: 'Test User',
          email: 'test@example.com',
          func_role: 'Developer',
          org_role: 'Solution Trainee',
          id: 'TIBIL1'  // Added missing id field
        }
      }
    };

    service.getUserProfile({ uid: '123' }).subscribe(response => {
      expect(response).toEqual(dummyResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/user_entity/get`);
    expect(req.request.method).toBe('POST');
    req.flush(dummyResponse);
  });

  it('should fetch user badges', () => {
    const dummyBadges = [
      { bid: 1, name: 'Badge 1' },
      { bid: 2, name: 'Badge 2' }
    ];

    service.getUserBadges({ uid: '123' }).subscribe(badges => {
      expect(badges.length).toBe(2);
      expect(badges).toEqual(dummyBadges);
    });

    const req = httpMock.expectOne(`${apiUrl}/user_entity/badges/get`);
    expect(req.request.method).toBe('POST');
    req.flush(dummyBadges);
  });

  it('should update badge status', () => {
    const updateResponse = { message: 'Badge updated successfully' };
    const badgeData = { bid: 1, bstatus: 'assigned' };

    service.updateBadgeStatus(1, 'assigned', badgeData).subscribe(response => {
      expect(response).toEqual(updateResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/user_entity/badge`);
    expect(req.request.method).toBe('PATCH');
    req.flush(updateResponse);
  });

});