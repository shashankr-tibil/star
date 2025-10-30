import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { MissionProgressService } from './missionprogress.service';

describe('MissionProgressService', () => {
  let service: MissionProgressService;
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;

  const mockQuestsResponse = [
    { qid: 1, qstatus: 'inprogress', bid: 101 },
    { qid: 2, qstatus: 'completed', bid: 101 }
  ];

  const baseUrl = environment.backend_api_url;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [MissionProgressService]
    });

    service = TestBed.inject(MissionProgressService);
    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpMock.verify(); // Ensure no outstanding HTTP requests
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getQuestsForBadge', () => {
    it('should fetch quests for a given badge and uid', () => {
      const uid = '12345';
      const badgeId = 101;

      service.getQuestsForBadge(uid, badgeId).subscribe(response => {
        expect(response).toEqual(mockQuestsResponse);
        expect(response.length).toBe(2);
        expect(response[0].qid).toBe(1);
        expect(response[1].qid).toBe(2);
      });

      const req = httpMock.expectOne(`${baseUrl}/user/badge/quests/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid, bid: badgeId });
      req.flush(mockQuestsResponse);
    });

    it('should handle null badgeId in request', () => {
      const uid = '12345';
      const badgeId = null;

      service.getQuestsForBadge(uid, badgeId).subscribe(response => {
        expect(response).toEqual(mockQuestsResponse);
      });

      const req = httpMock.expectOne(`${baseUrl}/user/badge/quests/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid, bid: null });
      req.flush(mockQuestsResponse);
    });

    it('should return empty array if API returns no data', () => {
      const uid = '12345';
      const badgeId = 101;

      service.getQuestsForBadge(uid, badgeId).subscribe(response => {
        expect(response).toEqual([]);
        expect(response.length).toBe(0);
      });

      const req = httpMock.expectOne(`${baseUrl}/user/badge/quests/get`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ uid, bid: badgeId });
      req.flush([]);
    });

    it('should handle HTTP error gracefully', () => {
      const uid = '12345';
      const badgeId = 101;

      spyOn(console, 'error'); // Spy on console.error to suppress logs in tests
      service.getQuestsForBadge(uid, badgeId).subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
          expect(err.status).toBe(500);
          expect(err.statusText).toBe('Server Error');
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/user/badge/quests/get`);
      expect(req.request.method).toBe('POST');
      req.flush('Error fetching quests', { status: 500, statusText: 'Server Error' });
      expect(console.error).not.toHaveBeenCalled(); // Ensure console.error was spied but not called
    });

    it('should handle network error', () => {
      const uid = '12345';
      const badgeId = 101;

      spyOn(console, 'error');
      service.getQuestsForBadge(uid, badgeId).subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
          expect(err.message).toContain('Http failure response');
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/user/badge/quests/get`);
      expect(req.request.method).toBe('POST');
      req.error(new ErrorEvent('Network error', { message: 'Network failure' }));
    });
  });

  describe('setPuzzleState', () => {
    it('should set puzzle state for a new image path and piece index', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;
      const isCompleted = true;

      service.setPuzzleState(imagePath, pieceIndex, isCompleted);

      expect(service['puzzleCompletionState'][imagePath]).toBeDefined();
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(true);
    });

    it('should update puzzle state for an existing image path', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      // Set initial state
      service.setPuzzleState(imagePath, pieceIndex, false);
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(false);

      // Update state
      service.setPuzzleState(imagePath, pieceIndex, true);
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(true);
    });

    it('should handle multiple piece indices for the same image path', () => {
      const imagePath = '/assets/puzzle1.png';
      service.setPuzzleState(imagePath, 1, true);
      service.setPuzzleState(imagePath, 2, false);

      expect(service['puzzleCompletionState'][imagePath][1]).toBe(true);
      expect(service['puzzleCompletionState'][imagePath][2]).toBe(false);
    });

    it('should handle multiple image paths', () => {
      const imagePath1 = '/assets/puzzle1.png';
      const imagePath2 = '/assets/puzzle2.png';

      service.setPuzzleState(imagePath1, 1, true);
      service.setPuzzleState(imagePath2, 1, false);

      expect(service['puzzleCompletionState'][imagePath1][1]).toBe(true);
      expect(service['puzzleCompletionState'][imagePath2][1]).toBe(false);
    });
  });

  describe('getPuzzleState', () => {
    it('should return puzzle state for a given image path and piece index', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      service.setPuzzleState(imagePath, pieceIndex, true);
      const state = service.getPuzzleState(imagePath, pieceIndex);
      expect(state).toBe(true);
    });

    it('should return false for non-existent image path', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      const state = service.getPuzzleState(imagePath, pieceIndex);
      expect(state).toBe(false);
    });

    it('should return false for non-existent piece index', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      service.setPuzzleState(imagePath, 2, true);
      const state = service.getPuzzleState(imagePath, pieceIndex);
      expect(state).toBe(false);
    });
  });

  describe('updateCurrentMissionPuzzle', () => {
    it('should set puzzle state to true if isTransparent is false', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      service.updateCurrentMissionPuzzle(imagePath, pieceIndex, false);
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(true);
    });

    it('should set puzzle state to false if isTransparent is true', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      service.updateCurrentMissionPuzzle(imagePath, pieceIndex, true);
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(false);
    });

    it('should update existing puzzle state correctly', () => {
      const imagePath = '/assets/puzzle1.png';
      const pieceIndex = 1;

      service.setPuzzleState(imagePath, pieceIndex, true);
      service.updateCurrentMissionPuzzle(imagePath, pieceIndex, true);
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(false);

      service.updateCurrentMissionPuzzle(imagePath, pieceIndex, false);
      expect(service['puzzleCompletionState'][imagePath][pieceIndex]).toBe(true);
    });
  });
});