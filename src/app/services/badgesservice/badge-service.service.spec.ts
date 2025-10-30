import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { BadgeServiceService } from './badge-service.service';
import { environment } from '../../../environments/environment';
import { Badge } from '../../badge';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';

describe('BadgeServiceService', () => {
  let service: BadgeServiceService;
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;

  const mockBadge: Badge = { id: '1', name: 'Badge 1', image: '/assets/badge1.png', status: 'locked' };
  const mockUserProfileResponse = {
    status: 'success',
    data: {
      user: {
        badgeProgress: [],
        learningCoins: 1000,
        progress: 50,
        uid: '12345',
        uname: 'John Doe',
        email: 'john.doe@example.com',
        func_role: 'Developer',
        org_role: 'Solution Trainee'
      }
    }
  };
  const mockRolesResponse = {
    code: 200,
    data: [
      { orid: 1, orlid: 21, orname: 'Solution Trainee' },
      { orid: 2, orlid: 22, orname: 'Solution Expert' }
    ]
  };
  const mockBadgesResponse = {
    data: [
      { orlid: 21, bstatus: 'completed', bid: 1 },
      { orlid: 22, bstatus: 'inprogress', bid: 2 }
    ]
  };
  const mockQuestsResponse = [{ qid: 1, qstatus: 'inprogress' }];
  const mockTaskResponse = { tid: 1, tstatus: 'completed' };
  const mockCoinsResponse = { total_learning_coins: 1500 };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [BadgeServiceService]
    });

    service = TestBed.inject(BadgeServiceService);
    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpMock.verify(); // Ensure no outstanding HTTP requests
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getUserProfile', () => {
    it('should fetch user profile with given filter', () => {
      const filter = { email: 'john.doe@example.com' };
      service.getUserProfile(filter).subscribe(response => {
        expect(response).toEqual(mockUserProfileResponse);
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ filter });
      req.flush(mockUserProfileResponse);
    });

    it('should handle error when fetching user profile', () => {
      const filter = { email: 'john.doe@example.com' };
      spyOn(console, 'error');
      service.getUserProfile(filter).subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/get`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });
    });
  });

  describe('getOroles', () => {
    it('should fetch organization roles for a given uid', () => {
      const uid = '12345';
      const mockRoles = ['Solution Trainee', 'Solution Expert'];
      service.getOroles(uid).subscribe(roles => {
        expect(roles).toEqual(mockRoles);
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/org/role/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid });
      req.flush(mockRoles);
    });
  });

  describe('getAllRoles', () => {
    it('should fetch all roles', () => {
      service.getAllRoles().subscribe(response => {
        expect(response).toEqual(mockRolesResponse);
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/org/roles/getAll`);
      expect(req.request.method).toBe('GET');
      req.flush(mockRolesResponse);
    });

    it('should handle error when fetching all roles', () => {
      spyOn(console, 'error');
      service.getAllRoles().subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/org/roles/getAll`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });
    });
  });

  describe('getBadgesByUid', () => {
    it('should fetch badges for a given uid', () => {
      const uid = '12345';
      service.getBadgesByUid(uid).subscribe(response => {
        expect(response).toEqual(mockBadgesResponse);
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badges/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid });
      expect(req.request.headers.get('Content-Type')).toBe('application/json');
      req.flush(mockBadgesResponse);
    });
  });

  describe('getQuestsForBadge', () => {
    it('should fetch quests for a given badge and uid', () => {
      const uid = '12345';
      const bid = 1;
      service.getQuestsForBadge(uid, bid).subscribe(quests => {
        expect(quests).toEqual(mockQuestsResponse);
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge/quests/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid, bid });
      req.flush(mockQuestsResponse);
    });
  });

  describe('updateBadgeImage', () => {
    it('should update badge image', () => {
      const uid = '12345';
      const bid = 1;
      const imageurl = '/assets/new-badge.png';
      service.updateBadgeImage(uid, bid, imageurl).subscribe(response => {
        expect(response).toBeTruthy();
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badges/${bid}/image`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ imageurl });
      req.flush({});
    });
  });

  describe('updateBadgeStatus', () => {
    it('should update badge status', () => {
      const uid = '12345';
      const badgeId = 1;
      const bstatus = 'completed';
      service.updateBadgeStatus(uid, badgeId, bstatus).subscribe(response => {
        expect(response).toBeTruthy();
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ uid, bid: badgeId, bstatus });
      req.flush({});
    });
  });

  describe('getTaskDetails', () => {
    it('should fetch task details for a given badge and quest', () => {
      const uid = '12345';
      const badgeId = 1;
      const questId = 1;
      service.getTaskDetails(uid, badgeId, questId).subscribe(task => {
        expect(task).toEqual(mockTaskResponse);
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge/quest/tasks/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid, bid: badgeId, qid: questId });
      req.flush(mockTaskResponse);
    });
  });

  describe('updateQuestStatus', () => {
    it('should update quest status', () => {
      const uid = '12345';
      const questId = 1;
      const qstatus = 'completed';
      service.updateQuestStatus(uid, questId, qstatus).subscribe(response => {
        expect(response).toBeTruthy();
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge/quest`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ uid, qid: questId, qstatus });
      req.flush({});
    });
  });

  describe('updateTaskStatus', () => {
    it('should update task status', () => {
      const uid = '12345';
      const badgeId = 1;
      const questId = 1;
      const tid = 1;
      const tstatus = 'completed';
      service.updateTaskStatus(uid, badgeId, questId, tid, tstatus).subscribe(response => {
        expect(response).toBeTruthy();
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/badge/quest/task`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ uid, bid: badgeId, qid: questId, tid, tstatus });
      req.flush({});
    });
  });

  describe('updateUserCoins', () => {
    it('should update user coins', () => {
      const uid = '12345';
      const ttype = 'learning';
      const coins = 100;
      service.updateUserCoins(uid, ttype, coins).subscribe(response => {
        expect(response).toBeTruthy();
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/coins`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ uid, ttype, coins });
      req.flush({});
    });
  });

  describe('getUserCoins', () => {

    it('should handle error when fetching user coins', () => {
      const uid = '12345';
      spyOn(console, 'error');
      service.getUserCoins(uid).subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.backend_api_url}/user/coins/${uid}`);
      req.flush('Error', { status: 500, statusText: 'Server Error' });
    });
  });

  describe('getLockedBadges', () => {
    it('should return locked badges', () => {
      service['badges'] = [
        { id: '1', name: 'Badge 1', image: '/assets/badge1.png', status: 'locked' },
        { id: '2', name: 'Badge 2', image: '/assets/badge2.png', status: 'unlocked' }
      ];
      const lockedBadges = service.getLockedBadges();
      expect(lockedBadges).toEqual([{ id: '1', name: 'Badge 1', image: '/assets/badge1.png', status: 'locked' }]);
    });

    it('should return empty array if no locked badges', () => {
      service['badges'] = [
        { id: '2', name: 'Badge 2', image: '/assets/badge2.png', status: 'unlocked' }
      ];
      const lockedBadges = service.getLockedBadges();
      expect(lockedBadges).toEqual([]);
    });
  });

  describe('getUnlockedBadges', () => {
    it('should return unlocked badges', () => {
      service['badges'] = [
        { id: '1', name: 'Badge 1', image: '/assets/badge1.png', status: 'locked' },
        { id: '2', name: 'Badge 2', image: '/assets/badge2.png', status: 'unlocked' }
      ];
      const unlockedBadges = service.getUnlockedBadges();
      expect(unlockedBadges).toEqual([{ id: '2', name: 'Badge 2', image: '/assets/badge2.png', status: 'unlocked' }]);
    });

    it('should return empty array if no unlocked badges', () => {
      service['badges'] = [
        { id: '1', name: 'Badge 1', image: '/assets/badge1.png', status: 'locked' }
      ];
      const unlockedBadges = service.getUnlockedBadges();
      expect(unlockedBadges).toEqual([]);
    });
  });

  describe('unlockBadge', () => {
    it('should unlock a badge by id', () => {
      service['badges'] = [mockBadge];
      service.unlockBadge('1');
      expect(service['badges'][0].status).toBe('unlocked');
    });

    it('should do nothing if badge id not found', () => {
      service['badges'] = [mockBadge];
      service.unlockBadge('999');
      expect(service['badges'][0].status).toBe('locked');
    });
  });

  describe('selectedBadge', () => {
    it('should allow setting and getting selectedBadge', () => {
      service.selectedBadge = mockBadge;
      expect(service.selectedBadge).toEqual(mockBadge);
    });

    it('should allow setting selectedBadge to null', () => {
      service.selectedBadge = null;
      expect(service.selectedBadge).toBeNull();
    });
  });
});