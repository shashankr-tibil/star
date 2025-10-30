import { ComponentFixture, TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { MissionComponent } from './mission.component';
import { ActivatedRoute, Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { CoinService } from '../../services/coinsservice/coin.service';
import { PuzzleStateService } from '../../services/puzzlestateservice/puzzle-state.service';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { PopupService } from '../../popup.service';
import { of, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';

describe('MissionComponent', () => {
  let component: MissionComponent;
  let fixture: ComponentFixture<MissionComponent>;
  let mockActivatedRoute: any;
  let mockRouter: any;
  let mockKeycloakService: any;
  let mockMissionStateService: any;
  let mockBadgeService: any;
  let mockAuthService: any;
  let mockCoinService: any;
  let mockPuzzleStateService: any;
  let mockMissionProgressService: any;
  let mockGlobalService: any;
  let mockPopupService: any;

  const mockTasks = [
    {
      tid: 1,
      tname: 'Test Task 1',
      tstatus: 'In Progress',
      ttype: 'Learning',
      coins: 100,
      qid: 1,
      tdetails: 'http://test.com'
    },
    {
      tid: 2,
      tname: 'Test Task 2',
      tstatus: 'Completed',
      ttype: 'Assessment',
      coins: 200,
      qid: 1,
      tdetails: 'http://assessment.com'
    }
  ];

  const mockBadge = [
    {
      bid: 1,
      bname: 'Test Badge',
      bstatus: 'In Progress',
      imageurl: 'assets/test.png'
    }
  ];

  const mockQuests = [
    { qid: 1, qname: 'Test Quest 1' },
    { qid: 2, qname: 'Test Quest 2' }
  ];

  const mockPuzzlePiece = {
    status: 'In Progress',
    qname: 'Test Quest',
    qid: 1,
    id: 1,
    src: 'assets/piece1.png',
    position: '0px 0px',
    isPlaced: false,
    isTransparent: true
  };

  beforeEach(async () => {
    mockActivatedRoute = {
      queryParamMap: of({
        get: (key: string) => key === 'bid' ? '1' : null
      })
    };

    mockRouter = {
      navigate: jasmine.createSpy('navigate')
    };

    mockKeycloakService = {};

    mockMissionStateService = {
      getPuzzleState: jasmine.createSpy('getPuzzleState').and.returnValue([1])
    };

    mockBadgeService = {
      getBadgesByUid: jasmine.createSpy('getBadgesByUid').and.returnValue(of({
        data: mockBadge
      })),
      getQuestsForBadge: jasmine.createSpy('getQuestsForBadge').and.returnValue(of({
        data: mockQuests
      })),
      getTaskDetails: jasmine.createSpy('getTaskDetails').and.returnValue(of({
        data: mockTasks
      })),
      updateTaskStatus: jasmine.createSpy('updateTaskStatus').and.returnValue(of({
        code: 2000,
        message: 'Success'
      })),
      updateBadgeStatus: jasmine.createSpy('updateBadgeStatus').and.returnValue(of({
        code: 2000
      })),
      getUserProfile: jasmine.createSpy('getUserProfile').and.returnValue(of({
        code: 2000,
        data: {
          user: {
            uname: 'Test User',
            email: 'test@example.com',
            func_role: 'Developer'
          }
        }
      }))
    };

    mockAuthService = {
      getUser: jasmine.createSpy('getUser').and.returnValue(Promise.resolve({
        uid: '123',
        email: 'test@example.com',
        sub: '123'
      }))
    };

    mockCoinService = {
      updateCoins: jasmine.createSpy('updateCoins'),
      fetchUserCoins: jasmine.createSpy('fetchUserCoins')
    };

    mockPuzzleStateService = {
      getPuzzleState: jasmine.createSpy('getPuzzleState').and.returnValue([1]),
      saveQuestStatus: jasmine.createSpy('saveQuestStatus')
    };

    mockMissionProgressService = {
      setPuzzleState: jasmine.createSpy('setPuzzleState'),
      updateCurrentMissionPuzzle: jasmine.createSpy('updateCurrentMissionPuzzle')
    };

    mockGlobalService = {
      fetchUserCoins: jasmine.createSpy('fetchUserCoins'),
      updateBadgeStatus: jasmine.createSpy('updateBadgeStatus'),
      getBadgeSummaryByUid: jasmine.createSpy('getBadgeSummaryByUid').and.returnValue(of({}))
    };

    mockPopupService = {
      show: jasmine.createSpy('show').and.returnValue(Promise.resolve()) // Add this return value
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, MissionComponent],
      providers: [
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: Router, useValue: mockRouter },
        { provide: KeycloakService, useValue: mockKeycloakService },
        { provide: MissionStateService, useValue: mockMissionStateService },
        { provide: BadgeServiceService, useValue: mockBadgeService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: CoinService, useValue: mockCoinService },
        { provide: PuzzleStateService, useValue: mockPuzzleStateService },
        { provide: MissionProgressService, useValue: mockMissionProgressService },
        { provide: GlobalserviceService, useValue: mockGlobalService },
        { provide: PopupService, useValue: mockPopupService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MissionComponent);
    component = fixture.componentInstance;
    
    sessionStorage.setItem('uid', '123');
  });

  afterEach(() => {
    sessionStorage.removeItem('uid');
  });

  describe('Component Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default values', () => {
      expect(component.showMissionPopup).toBeFalse();
      expect(component.showPopup1).toBeFalse();
      expect(component.showQuizPopup).toBeFalse();
      expect(component.showCongratsPopup).toBeFalse();
      expect(component.showSubmitPopup).toBeFalse();
      expect(component.submitDisabled).toBeTrue();
      expect(component.isLoading).toBeTrue();
      expect(component.progress).toBe(0);
    });

    it('should call ngOnInit and initialize data', fakeAsync(() => {
      component.ngOnInit();
      tick(1000);
      discardPeriodicTasks();
      
      expect(mockAuthService.getUser).toHaveBeenCalled();
      expect(mockBadgeService.getBadgesByUid).toHaveBeenCalledWith('123');
      expect(mockBadgeService.getQuestsForBadge).toHaveBeenCalledWith('123', 1);
    }));

    it('should handle missing UID by fetching from auth service', fakeAsync(() => {
      sessionStorage.removeItem('uid');
      component.ngOnInit();
      tick(1000);
      discardPeriodicTasks();
      
      expect(mockAuthService.getUser).toHaveBeenCalled();
    }));
  });

  describe('File Upload Functionality', () => {


    it('should handle file size exceeding limit', fakeAsync(() => {
      const mockFile = new File(['content'], 'large-file.pdf', { type: 'application/pdf' });
      Object.defineProperty(mockFile, 'size', { value: 150 * 1024 });
      
      const mockEvent = {
        target: {
          files: [mockFile]
        }
      };

      component.onFileSelected(mockEvent);
      tick();

      expect(component.uploadedFile).toBe(mockFile);
      expect(component.filename).toBe('');
      expect(component.fileError).toBe('File must be less than 100 KB');
      expect(component.submitDisabled).toBeTrue();
    }));

    it('should handle file selection error', fakeAsync(() => {
      const mockEvent = {
        target: {
          files: null
        }
      };

      component.onFileSelected(mockEvent);
      tick();

      expect(component.submitDisabled).toBeTrue();
      expect(component.uploadedFile).toBeNull();
    }));
  });

  describe('Popup Management', () => {
    it('should open mission popup for assessment tasks', () => {
      const assessmentTask = { ttype: 'Assessment', tstatus: 'In Progress' };
      
      component.promptToggleStatus(assessmentTask);

      expect(component.taskToToggle).toBe(assessmentTask);
      expect(component.showMissionPopup).toBeTrue();
      expect(component.showPopup1).toBeFalse();
    });

    it('should open regular popup for learning tasks', () => {
      const learningTask = { ttype: 'Learning', tstatus: 'In Progress' };
      
      component.promptToggleStatus(learningTask);

      expect(component.taskToToggle).toBe(learningTask);
      expect(component.showPopup).toBeTrue();
    });

    it('should close mission popup and reset file state', () => {
      component.showMissionPopup = true;
      component.uploadedFile = new File(['content'], 'test.pdf');
      component.filename = 'test.pdf';
      component.fileError = 'Error';
      component.submitDisabled = false;

      component.closeMissionPopup();

      expect(component.showMissionPopup).toBeFalse();
      expect(component.taskToToggle).toBeNull();
      expect(component.uploadedFile).toBeNull();
      expect(component.filename).toBe('');
      expect(component.fileError).toBe('');
      expect(component.submitDisabled).toBeTrue();
      expect(component.showPopup1).toBeTrue();
    });

    it('should close regular popup', () => {
      component.showPopup = true;
      component.taskToToggle = mockTasks[0];

      component.closePopup();

      expect(component.showPopup).toBeFalse();
      expect(component.taskToToggle).toBeNull();
    });
  });

  describe('Task Status Management', () => {
    beforeEach(fakeAsync(() => {
      component.ngOnInit();
      tick(1000);
      discardPeriodicTasks();
      component.tasks = { 1: mockTasks };
    }));

    it('should confirm toggle and complete task', fakeAsync(() => {
      component.taskToToggle = { ...mockTasks[0], tstatus: 'In Progress' };
      component.showMissionPopup = true;
      component.filename = 'test.pdf';
      
      component.confirmToggle();
      tick(1000);
      discardPeriodicTasks();

      expect(component.showMissionPopup).toBeFalse();
      expect(component.filename).toBe('');
      expect(component.submitDisabled).toBeTrue();
    }));

    it('should calculate progress correctly', fakeAsync(() => {
      component.tasks = {
        1: [
          { tname: 'Task 1', tstatus: 'Completed', coins: 100 },
          { tname: 'Task 2', tstatus: 'In Progress', coins: 200 },
          { tname: 'Task 3', tstatus: 'Completed', coins: 150 }
        ]
      };

      component.calculateProgress();
      tick(1000);
      discardPeriodicTasks();

      expect(component.totalTasks).toBe(3);
      expect(component.completedTasks).toBe(2);
      expect(component.progress).toBeCloseTo(66.67, 1);
    }));
  });

  describe('Puzzle Piece Interactions', () => {
    beforeEach(() => {
      component.questsMap = { 1: 'Test Quest Name' };
      component.tasks = { 1: mockTasks };
      component.puzzlePieces = [mockPuzzlePiece];
    });

    it('should handle puzzle piece click', () => {
      component.onPuzzlePieceClick(mockPuzzlePiece, 0);

      expect(component.selectedQuestName).toBe('Test Quest Name');
      expect(component.showPopup1).toBeTrue();
    });

    it('should handle mouse enter on puzzle piece', () => {
      const mockEvent = {
        target: {
          getBoundingClientRect: () => ({ left: 100, top: 100, width: 50, height: 50 }),
          parentElement: {
            getBoundingClientRect: () => ({ left: 100, top: 100, width: 50, height: 50 })
          }
        }
      } as unknown as MouseEvent;

      component.onMouseEnter(mockEvent, mockPuzzlePiece, 0);

      expect(component.hoveredItem).toBe('Test Quest Name');
      expect(component.popupX).toBeDefined();
      expect(component.popupY).toBeDefined();
    });

    it('should handle mouse leave from puzzle piece', () => {
      component.hoveredItem = 'Test Quest';
      component.popupX = 100;
      component.popupY = 100;

      component.onMouseLeave();

      expect(component.hoveredItem).toBeNull();
      expect(component.popupX).toBe(0);
      expect(component.popupY).toBe(0);
    });
  });

  describe('Navigation and UI Actions', () => {
    it('should navigate to current mission', () => {
      component.navigateToCurrentMission();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['home/current-mission']);
    });

    it('should close quiz popup', () => {
      component.showQuizPopup = true;
      component.currentAssessmentLink = 'http://test.com';

      component.closeQuizPopup();

      expect(component.showQuizPopup).toBeFalse();
      expect(component.currentAssessmentLink).toBe('');
    });

    it('should close submit popup without errors', () => {
      component.showSubmitPopup = true;
      component.selectedPiece = null;

      expect(() => {
        component.closeSubmitPopup();
      }).not.toThrow();

      expect(component.showSubmitPopup).toBeFalse();
      expect(component.showPopup1).toBeFalse();
    });

    it('should trigger file input click', () => {
      const mockElement = document.createElement('input');
      mockElement.id = 'fileinput';
      spyOn(mockElement, 'click');
      spyOn(document, 'getElementById').and.returnValue(mockElement);

      component.trigerFileInput();

      expect(mockElement.click).toHaveBeenCalled();
    });
  });

  describe('Progress Management', () => {
    it('should update progress', fakeAsync(() => {
      component.updateProgress(75);
      tick(1000);
      discardPeriodicTasks();

      expect(component.progress).toBe(75);
      expect(component.progressText).toBe('75.0%');
    }));

    it('should restore progress from localStorage', () => {
      spyOn(localStorage, 'getItem').and.returnValue('50');
      
      component.restoreProgress();

      expect(localStorage.getItem).toHaveBeenCalledWith('progress');
    });
  });

  describe('Assessment Flow', () => {
    it('should start assessment', () => {
      const assessmentLink = 'http://assessment.com';
      
      component.startAssessment(assessmentLink);

      expect(component.currentAssessmentLink).toBe(assessmentLink);
      expect(component.showQuizPopup).toBeTrue();
    });

    it('should submit assessment', () => {
      component.showQuizPopup = true;
      
      component.onSubmitClick();

      expect(component.showQuizPopup).toBeFalse();
      expect(component.showSubmitPopup).toBeTrue();
    });
  });

  describe('Error Handling', () => {
    it('should handle badge service error', fakeAsync(() => {
      mockBadgeService.getBadgesByUid.and.returnValue(throwError('API Error'));
      
      component.ngOnInit();
      tick(1000);
      discardPeriodicTasks();
      
      expect(component.isLoading).toBeTrue();
    }));

    it('should handle task fetch error', fakeAsync(() => {
      mockBadgeService.getTaskDetails.and.returnValue(throwError('Task fetch error'));
      
      component.fetchTasksForQuests(mockQuests);
      tick(1000);
      discardPeriodicTasks();
      
      expect(mockBadgeService.getTaskDetails).toHaveBeenCalled();
    }));
  });

  describe('Utility Methods', () => {
    it('should get total coins', () => {
      component.topics = [
        { tname: 'Topic 1', tstatus: 'In Progress', coins: 100 },
        { tname: 'Topic 2', tstatus: 'Completed', coins: 200 },
        { tname: 'Topic 3', tstatus: 'In Progress', coins: 50 }
      ];

      const totalCoins = component.getTotalCoins();

      expect(totalCoins).toBe(350);
    });

    it('should update grid styles', () => {
      component.puzzlePieces = [
        { 
          status: 'In Progress', 
          qname: 'Quest 1', 
          qid: 1, 
          id: 1, 
          src: 'assets/piece1.png', 
          position: '0px 0px', 
          isPlaced: false, 
          isTransparent: true 
        }
      ];

      component.updateGridStyles();

      expect(component.gridStyles).toBeDefined();
      expect(component.gridStyles['display']).toBe('grid');
    });
  });

  describe('Quest Completion Status', () => {
    it('should calculate quest completion status correctly', () => {
      const quests = {
        1: [{ tname: 'Task 1', tstatus: 'Completed', coins: 100 }, { tname: 'Task 2', tstatus: 'Completed', coins: 200 }],
        2: [{ tname: 'Task 3', tstatus: 'Completed', coins: 150 }, { tname: 'Task 4', tstatus: 'In Progress', coins: 250 }],
        3: [{ tname: 'Task 5', tstatus: 'In Progress', coins: 300 }, { tname: 'Task 6', tstatus: 'In Progress', coins: 350 }]
      };

      const result = component.getQuestCompletionStatus(quests);

      expect(result.completed).toBe(1);
      expect(result.total).toBe(3);
    });

    it('should handle empty quests in completion status', () => {
      const result = component.getQuestCompletionStatus({});

      expect(result.completed).toBe(0);
      expect(result.total).toBe(0);
    });
  });

  describe('Task Operations', () => {
    beforeEach(fakeAsync(() => {
      component.ngOnInit();
      tick(1000);
      discardPeriodicTasks();
      component.tasks = { 1: mockTasks };
    }));

    it('should display tasks for quest', fakeAsync(() => {
      component.displayTasksForQuest(1);
      tick(1000);
      discardPeriodicTasks();

      expect(component.tasksToShow).toBeDefined();
    }));

    it('should check if all tasks are completed for quest', fakeAsync(() => {
      const result = component.areAllTasksCompleted(1);
      tick(1000);
      discardPeriodicTasks();
      expect(result).toBeFalse();
    }));
  });

  describe('Badge Operations', () => {
    it('should get total badge count', () => {
      component.allBadges = mockBadge;
      
      const count = component.getTotalBadgeCount();
      
      expect(count).toBe(1);
    });

    it('should get badge count by status', () => {
      component.completedBadges = mockBadge;
      
      const count = component.getBadgeCount('In Progress');
      
      expect(count).toBe(1);
    });
  });
});