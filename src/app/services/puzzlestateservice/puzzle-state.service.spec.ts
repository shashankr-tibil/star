import { TestBed } from '@angular/core/testing';
import { PuzzleStateService } from './puzzle-state.service';

describe('PuzzleStateService', () => {
  let service: PuzzleStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PuzzleStateService);
    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    // Clear localStorage after each test
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // Test cases for savePuzzleState and getPuzzleState
  describe('savePuzzleState and getPuzzleState', () => {
    it('should return an empty array if no puzzle state is saved', () => {
      const retrievedQuests = service.getPuzzleState();
      expect(retrievedQuests).toEqual([]);
    });
  });

  // Test cases for saveQuestStatus and getQuestStatus
  describe('saveQuestStatus and getQuestStatus', () => {
    it('should save and retrieve the quest status correctly', () => {
      const questId = 1;
      const status = 'Completed';
      service.saveQuestStatus(questId, status);
      const retrievedStatus = service.getQuestStatus(questId);
      expect(retrievedStatus).toEqual(status);
    });

    it('should return "In Progress" if no status is saved for a quest', () => {
      const questId = 1;
      const retrievedStatus = service.getQuestStatus(questId);
      expect(retrievedStatus).toEqual('In Progress');
    });

    it('should update the status of a quest if it already exists', () => {
      const questId = 1;
      const initialStatus = 'In Progress';
      const updatedStatus = 'Completed';
      service.saveQuestStatus(questId, initialStatus);
      service.saveQuestStatus(questId, updatedStatus);
      const retrievedStatus = service.getQuestStatus(questId);
      expect(retrievedStatus).toEqual(updatedStatus);
    });

    it('should handle multiple quest statuses independently', () => {
      const quest1 = { id: 1, status: 'Completed' };
      const quest2 = { id: 2, status: 'In Progress' };
      service.saveQuestStatus(quest1.id, quest1.status);
      service.saveQuestStatus(quest2.id, quest2.status);
      const retrievedStatus1 = service.getQuestStatus(quest1.id);
      const retrievedStatus2 = service.getQuestStatus(quest2.id);
      expect(retrievedStatus1).toEqual(quest1.status);
      expect(retrievedStatus2).toEqual(quest2.status);
    });
  });

  // Test cases for edge cases
  describe('edge cases', () => {
    it('should handle saving an empty array as puzzle state', () => {
      const emptyQuests: number[] = [];
      service.savePuzzleState(emptyQuests);
      const retrievedQuests = service.getPuzzleState();
      expect(retrievedQuests).toEqual(emptyQuests);
    });

    it('should handle saving an empty status object', () => {
      const emptyStatuses = {};
      localStorage.setItem(service['questStatusesKey'], JSON.stringify(emptyStatuses));
      const retrievedStatus = service.getQuestStatus(1);
      expect(retrievedStatus).toEqual('In Progress');
    });
  });
});