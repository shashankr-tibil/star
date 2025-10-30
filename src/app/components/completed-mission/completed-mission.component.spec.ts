import { ComponentFixture, TestBed, fakeAsync, tick, waitForAsync } from '@angular/core/testing';
import { CompletedMissionComponent } from './completed-mission.component';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { ChangeDetectorRef } from '@angular/core';
import { of, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { LoaderComponent } from '../../loader/loader.component';
import { BadgeDetailsPopupComponent } from '../badge-details-popup/badge-details-popup.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('CompletedMissionComponent', () => {
  let component: CompletedMissionComponent;
  let fixture: ComponentFixture<CompletedMissionComponent>;
  let badgeServiceSpy: jasmine.SpyObj<BadgeServiceService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let cdrSpy: jasmine.SpyObj<ChangeDetectorRef>;

  // Define interfaces to match component data structures
  interface Quest {
    qid: number;
    qname: string;
    startDate: string;
    completedDate: string;
    reward: number;
  }

  const mockBadge = {
    bid: 1,
    bname: 'Test Badge',
    bstatus: 'Completed',
    imageurl: '/assets/test.png',
    unlocked_at: '2023-01-02'
  };

  const mockQuestData: Quest[] = [
    { qid: 1, qname: 'Quest 1', startDate: '2023-01-01', completedDate: '2023-01-02', reward: 10 },
    { qid: 2, qname: 'Quest 2', startDate: '2023-01-01', completedDate: '2023-01-02', reward: 15 },
    { qid: 3, qname: 'Quest 3', startDate: '2023-01-01', completedDate: '2023-01-02', reward: 20 },
    { qid: 4, qname: 'Quest 4', startDate: '2023-01-01', completedDate: '2023-01-02', reward: 25 }
  ];

  const mockTaskData = [
    { tid: 1, tname: 'Task 1', tstatus: 'Completed', ttype: 'Learning', tdetails: 'http://example.com', coins: 5, completed_date: '2023-01-02', image: 'base64image1' },
    { tid: 2, tname: 'Task 2', tstatus: 'Completed', ttype: 'Assessment', tdetails: 'http://example.com', coins: 10, completed_date: '2023-01-02', image: 'base64image2' }
  ];

  const mockBadgesResponse = { data: [mockBadge] };
  const mockQuestsResponse = [{ data: mockQuestData }];
  const mockTasksResponse = { data: mockTaskData };
  const mockEmptyQuestsResponse = [{ data: [] }];
  const mockEmptyBadgesResponse = { data: [] };
  const mockEmptyTasksResponse = { data: [] };

  beforeEach(waitForAsync(() => {
    const badgeServiceSpyObj = jasmine.createSpyObj('BadgeServiceService', [
      'getBadgesByUid',
      'getQuestsForBadge',
      'getTaskDetails'
    ]);

    const authServiceSpyObj = jasmine.createSpyObj('AuthService', ['getUser']);
    const routerSpyObj = jasmine.createSpyObj('Router', ['navigate']);
    const cdrSpyObj = jasmine.createSpyObj('ChangeDetectorRef', ['detectChanges']);

    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        MatIconModule,
        LoaderComponent,
        BadgeDetailsPopupComponent,
        CompletedMissionComponent,
        HttpClientTestingModule
      ],
      providers: [
        { provide: BadgeServiceService, useValue: badgeServiceSpyObj },
        { provide: AuthService, useValue: authServiceSpyObj },
        { provide: Router, useValue: routerSpyObj },
        { provide: ChangeDetectorRef, useValue: cdrSpyObj },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(convertToParamMap({ bid: '1' }))
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CompletedMissionComponent);
    component = fixture.componentInstance;
    component.badge = []; // Initialize to avoid template errors
    badgeServiceSpy = TestBed.inject(BadgeServiceService) as jasmine.SpyObj<BadgeServiceService>;
    authServiceSpy = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    cdrSpy = TestBed.inject(ChangeDetectorRef) as jasmine.SpyObj<ChangeDetectorRef>;
  }));

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with stored UID and fetch data', fakeAsync(() => {
      sessionStorage.setItem('uid', 'test-uid');
      badgeServiceSpy.getBadgesByUid.and.returnValue(of(mockBadgesResponse));
      badgeServiceSpy.getQuestsForBadge.and.returnValue(of(mockQuestsResponse));
      badgeServiceSpy.getTaskDetails.and.returnValue(of(mockTasksResponse));

      component.ngOnInit();
      tick();

      expect(component.uid).toBe('test-uid');
      expect(badgeServiceSpy.getBadgesByUid).toHaveBeenCalledWith('test-uid');
      expect(component.badge).toEqual([mockBadge]);
      expect(component.currentBadgeData).toEqual(mockBadge);
      expect(component.QuestcompletedDate).toBe('2023-01-02');
    }));

    it('should fetch UID from authService if not stored', fakeAsync(() => {
      sessionStorage.removeItem('uid');
      authServiceSpy.getUser.and.returnValue(Promise.resolve({ uid: 'auth-uid' }));
      badgeServiceSpy.getBadgesByUid.and.returnValue(of(mockBadgesResponse));
      badgeServiceSpy.getQuestsForBadge.and.returnValue(of(mockQuestsResponse));
      badgeServiceSpy.getTaskDetails.and.returnValue(of(mockTasksResponse));

      component.ngOnInit();
      tick();

      expect(authServiceSpy.getUser).toHaveBeenCalled();
      expect(component.uid).toBe('auth-uid');
      expect(sessionStorage.getItem('uid')).toBe('auth-uid');
      expect(badgeServiceSpy.getBadgesByUid).toHaveBeenCalledWith('auth-uid');
      expect(component.badge).toEqual([mockBadge]);
      expect(component.currentBadgeData).toEqual(mockBadge);
      expect(component.QuestcompletedDate).toBe('2023-01-02');
    }));

    it('should handle missing badgeId', fakeAsync(() => {
      sessionStorage.setItem('uid', 'test-uid');
      const route = TestBed.inject(ActivatedRoute);
      (route as any).queryParamMap = of(convertToParamMap({}));

      component.ngOnInit();
      tick();

      expect(component.badgeId).toBe('');
      expect(component.isLoading).toBeTrue();
    }));

    it('should handle no completed badge found', fakeAsync(() => {
      sessionStorage.setItem('uid', 'test-uid');
      badgeServiceSpy.getBadgesByUid.and.returnValue(of(mockEmptyBadgesResponse));

      component.ngOnInit();
      tick();

      expect(component.isLoading).toBeTrue();
      expect(component.badge).toEqual([]);
    }));
  });

  describe('Data Fetching', () => {
    beforeEach(() => {
      sessionStorage.setItem('uid', 'test-uid');
      component.badge = [mockBadge];
    });

    it('should fetch quests and tasks for badge successfully', fakeAsync(() => {
      badgeServiceSpy.getBadgesByUid.and.returnValue(of(mockBadgesResponse));
      badgeServiceSpy.getQuestsForBadge.and.returnValue(of(mockQuestsResponse));
      badgeServiceSpy.getTaskDetails.and.returnValue(of(mockTasksResponse));

      component.ngOnInit();
      tick();

      expect(badgeServiceSpy.getQuestsForBadge).toHaveBeenCalledWith('test-uid', 1);
      expect(badgeServiceSpy.getTaskDetails).toHaveBeenCalledTimes(mockQuestData.length);
      expect(component.questsMap[1]).toBe('Quest 1');
      expect(component.questsMap[2]).toBe('Quest 2');
      expect(component.isLoading).toBeFalse();
      expect(component.medalQuests).toEqual(mockQuestData.map(quest => ({
        title: quest.qname,
        startDate: quest.startDate,
        completedDate: quest.completedDate,
        reward: quest.reward
      })));
    }));

    it('should handle error fetching badges', fakeAsync(() => {
      badgeServiceSpy.getBadgesByUid.and.returnValue(throwError(() => new Error('Fetch error')));

      component.ngOnInit();
      tick();

      expect(component.isLoading).toBeTrue();
    }));

    it('should handle error fetching quests', fakeAsync(() => {
      badgeServiceSpy.getBadgesByUid.and.returnValue(of(mockBadgesResponse));
      badgeServiceSpy.getQuestsForBadge.and.returnValue(throwError(() => new Error('Quest error')));

      component.ngOnInit();
      tick();

      expect(component.isLoading).toBeTrue();
    }));

    it('should handle empty quests array', fakeAsync(() => {
      badgeServiceSpy.getBadgesByUid.and.returnValue(of(mockBadgesResponse));
      badgeServiceSpy.getQuestsForBadge.and.returnValue(of(mockEmptyQuestsResponse));

      component.ngOnInit();
      tick();

      expect(component.isLoading).toBeTrue();
      expect(component.medalQuests).toEqual([]);
    }));
  });

  describe('Puzzle Piece Logic', () => {
    beforeEach(() => {
      component.badge = [mockBadge];
    });

    it('should calculate optimal grid for different piece counts', () => {
      expect(component.calculateOptimalGrid(6)).toEqual({ rows: 2, cols: 3 });
      expect(component.calculateOptimalGrid(5)).toEqual({ rows: 1, cols: 5 });
      expect(component.calculateOptimalGrid(4)).toEqual({ rows: 2, cols: 2 });
      expect(component.calculateOptimalGrid(1)).toEqual({ rows: 1, cols: 1 });
      expect(component.calculateOptimalGrid(0)).toEqual({ rows: 1, cols: 1 });
    });

    it('should check prime numbers correctly', () => {
      expect(component.isPrimeNumber(2)).toBeTrue();
      expect(component.isPrimeNumber(3)).toBeTrue();
      expect(component.isPrimeNumber(5)).toBeTrue();
      expect(component.isPrimeNumber(7)).toBeTrue();
      expect(component.isPrimeNumber(4)).toBeFalse();
      expect(component.isPrimeNumber(6)).toBeFalse();
      expect(component.isPrimeNumber(1)).toBeFalse();
      expect(component.isPrimeNumber(0)).toBeFalse();
    });

    // it('should update grid styles correctly', () => {
    //   component.updateGridStylesForPuzzle(2, 3);

    //   expect(component.gridStyles).toEqual({
    //     display: 'grid',
    //     gridTemplateColumns: 'repeat(3, 1fr)',
    //     gridTemplateRows: 'repeat(2, 1fr)',
    //     placeItems: 'center',
    //     boxSizing: 'border-box'
    //   });

    //   expect(cdrSpy.detectChanges).toHaveBeenCalled();
    // });

    it('should split image into puzzle pieces for non-prime number of quests', fakeAsync(() => {
      const imageSrc = 'data:image/png;base64,test';
      const totalQuests = 4;
      const badgeId = 1;

      spyOn(component, 'createPuzzlePiece').and.returnValue({ toDataURL: () => 'data:test' } as any);

      const mockImage = {
        onload: null as any,
        onerror: () => {},
        width: 400,
        height: 400,
        src: ''
      } as any;

      spyOn(window, 'Image').and.returnValue(mockImage);
      spyOn(component, 'updateGridStylesForPuzzle');

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, mockQuestData);

      tick();

      mockImage.onload();
      tick(100);

      expect(window.Image).toHaveBeenCalled();
      expect(mockImage.src).toBe(imageSrc);
      expect(component.imagePuzzlePieces.length).toBe(1);
      expect(component.imagePuzzlePieces[0].imageSrc).toBe(imageSrc);
      expect(component.imagePuzzlePieces[0].badgeId).toBe(badgeId);
      expect(component.imagePuzzlePieces[0].pieces.length).toBe(totalQuests);

      const pieces = component.imagePuzzlePieces[0].pieces;
      expect(pieces[0]).toEqual(jasmine.objectContaining({
        id: 0,
        src: 'data:test',
        position: '-0px -0px',
        isPlaced: false,
        isTransparent: false,
        qid: mockQuestData[0].qid,
        qname: mockQuestData[0].qname,
        status: 'Completed'
      }));
      expect(pieces[1]).toEqual(jasmine.objectContaining({
        id: 1,
        src: 'data:test',
        position: '-200px -0px',
        isPlaced: false,
        isTransparent: false,
        qid: mockQuestData[1].qid,
        qname: mockQuestData[1].qname,
        status: 'Completed'
      }));
      expect(component.updateGridStylesForPuzzle).toHaveBeenCalledWith(2, 2);
    }));

    it('should split image into single-row puzzle pieces for prime number of quests > 3', fakeAsync(() => {
      const imageSrc = 'data:image/png;base64,test';
      const totalQuests = 5;
      const badgeId = 1;
      const quests = mockQuestData.slice(0, totalQuests);

      spyOn(component, 'createPuzzlePiece').and.returnValue({ toDataURL: () => 'data:test' } as any);

      const mockImage = {
        onload: null as any,
        onerror: () => {},
        width: 500,
        height: 100,
        src: ''
      } as any;

      spyOn(window, 'Image').and.returnValue(mockImage);
      spyOn(component, 'updateGridStylesForPuzzle');

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, quests);

      tick();

      mockImage.onload();
      tick(100);

      expect(window.Image).toHaveBeenCalled();
      expect(mockImage.src).toBe(imageSrc);
      expect(component.imagePuzzlePieces.length).toBe(1);
      expect(component.imagePuzzlePieces[0].imageSrc).toBe(imageSrc);
      expect(component.imagePuzzlePieces[0].badgeId).toBe(badgeId);
      expect(component.imagePuzzlePieces[0].pieces.length).toBe(totalQuests);

      const pieces = component.imagePuzzlePieces[0].pieces;
      expect(pieces[0]).toEqual(jasmine.objectContaining({
        id: 0,
        src: 'data:test',
        position: '-0px -0px',
        isPlaced: false,
        isTransparent: false,
        qid: quests[0].qid,
        qname: quests[0].qname,
        status: 'Completed'
      }));
      expect(pieces[1]).toEqual(jasmine.objectContaining({
        id: 1,
        src: 'data:test',
        position: '-100px -0px',
        isPlaced: false,
        isTransparent: false,
        qid: quests[1].qid,
        qname: quests[1].qname,
        status: 'Completed'
      }));
      expect(component.updateGridStylesForPuzzle).toHaveBeenCalledWith(1, 5);
    }));

    it('should not create puzzle pieces if totalQuests is 0', fakeAsync(() => {
      const imageSrc = 'data:image/png;base64,test';
      const totalQuests = 0;
      const badgeId = 1;

      spyOn(component, 'createPuzzlePiece');
      spyOn(window, 'Image');

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, []);

      tick();

      expect(window.Image).not.toHaveBeenCalled();
      expect(component.imagePuzzlePieces.length).toBe(0);
      expect(component.createPuzzlePiece).not.toHaveBeenCalled();
    }));

    it('should not create duplicate puzzles for same image and badge', fakeAsync(() => {
      const imageSrc = 'data:image/png;base64,test';
      const totalQuests = 4;
      const badgeId = 1;

      spyOn(component, 'createPuzzlePiece').and.returnValue({ toDataURL: () => 'data:test' } as any);

      const mockImage = {
        onload: null as any,
        onerror: () => {},
        width: 400,
        height: 400,
        src: ''
      } as any;

      spyOn(window, 'Image').and.returnValue(mockImage);

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, mockQuestData);

      tick();

      mockImage.onload();
      tick(100);

      const initialLength = component.imagePuzzlePieces.length;

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, mockQuestData);

      tick();

      expect(component.imagePuzzlePieces.length).toBe(initialLength);
    }));

    it('should handle image load error', fakeAsync(() => {
      const imageSrc = 'data:image/png;base64,test';
      const totalQuests = 4;
      const badgeId = 1;

      const mockImage = {
        onload: null as any,
        onerror: null as any,
        width: 400,
        height: 400,
        src: ''
      } as any;

      spyOn(window, 'Image').and.returnValue(mockImage);
      spyOn(console, 'error');

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, mockQuestData);

      tick();

      mockImage.onerror('Image load failed');
      tick(100);

      expect(console.error).toHaveBeenCalledWith('Error loading image:', 'Image load failed');
      expect(component.imagePuzzlePieces.length).toBe(0);
    }));

    it('should stop creating pieces when totalQuests is reached', fakeAsync(() => {
      const imageSrc = 'data:image/png;base64,test';
      const totalQuests = 2;
      const badgeId = 1;
      const quests = mockQuestData.slice(0, totalQuests);

      spyOn(component, 'createPuzzlePiece').and.returnValue({ toDataURL: () => 'data:test' } as any);

      const mockImage = {
        onload: null as any,
        onerror: () => {},
        width: 400,
        height: 400,
        src: ''
      } as any;

      spyOn(window, 'Image').and.returnValue(mockImage);

      component.splitImageIntoPieces(imageSrc, totalQuests, badgeId, quests);

      tick();

      mockImage.onload();
      tick(100);

      expect(component.imagePuzzlePieces[0].pieces.length).toBe(totalQuests);
    }));
  });

  describe('UI Interactions', () => {
    beforeEach(() => {
      component.questsMap = { 1: 'Quest 1', 2: 'Quest 2', 3: 'Quest 3', 4: 'Quest 4' };
      component.tasks = { 1: mockTaskData, 2: mockTaskData, 3: mockTaskData, 4: mockTaskData };
      component.badge = [mockBadge];
    });

    it('should handle puzzle piece click', () => {
      const piece = {
        qid: 1,
        qname: 'Quest 1',
        status: 'Completed',
        id: 0,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      };

      component.onPuzzlePieceClick(piece);

      expect(component.selectedQuestName).toBe('Quest 1');
      expect(component.showPopup1).toBeTrue();
      expect(component.tasksToShow.length).toBe(2);
      expect(component.totalNumberOfTasks).toBe(2);
    });

    it('should not open popup for piece without qid', () => {
      const piece = {
        qid: 0,
        qname: '',
        status: 'Completed',
        id: 0,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      };

      component.onPuzzlePieceClick(piece);

      expect(component.showPopup1).toBeFalse();
    });

    it('should close task popup', () => {
      component.showPopup1 = true;
      component.close();
      expect(component.showPopup1).toBeFalse();
    });

    it('should navigate to learning badges', () => {
      component.navigateBack();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['home/learning-badges']);
    });

    it('should show info popup and fetch quest details', () => {
      component.uid = 'test-uid';
      component.currentBadgeData = mockBadge;
      badgeServiceSpy.getQuestsForBadge.and.returnValue(of(mockQuestsResponse));

      component.infoPopUp();

      expect(component.isPopupActive).toBeTrue();
      expect(badgeServiceSpy.getQuestsForBadge).toHaveBeenCalledWith('test-uid', mockBadge.bid);
      expect(component.medalQuests).toEqual(mockQuestData.map(quest => ({
        title: quest.qname,
        startDate: quest.startDate,
        completedDate: quest.completedDate,
        reward: quest.reward
      })));
    });

    it('should handle certificate popup', () => {
      const task = { image: 'base64image1', tname: 'Task 1' };
      component.setStatus(task.image, task.tname);

      expect(component.base64Data).toBe('data:image/png;base64,base64image1');
      expect(component.showCertificatePopUp).toBeTrue();
      expect(component.title).toBe('Task 1');
    });

    it('should close certificate popup', () => {
      component.base64Data = 'data:image/png;base64,test';
      component.showCertificatePopUp = true;
      component.title = 'Test Title';

      component.closeCertificatePopup();

      expect(component.base64Data).toBe('');
      expect(component.showCertificatePopUp).toBeFalse();
      expect(component.title).toBe('');
    });
  });

  describe('Utility Methods', () => {
    it('should calculate total coins', () => {
      component.topics = [
        { tname: 'Task 1', tstatus: 'Completed', coins: 10 },
        { tname: 'Task 2', tstatus: 'Completed', coins: 20 }
      ];
      expect(component.getTotalCoins()).toBe(30);

      component.topics = [];
      expect(component.getTotalCoins()).toBe(0);
    });

    it('should get quest completion status', () => {
      component.tasks = { 1: mockTaskData, 2: mockTaskData };
      expect(component.getQuestCompletionStatus()).toEqual({ completed: 2, total: 2 });

      component.tasks = {};
      expect(component.getQuestCompletionStatus()).toEqual({ completed: 0, total: 0 });
    });

    it('should display tasks for quest sorted by type', () => {
      const mixedTasks = [
        { tid: 1, tname: 'Assessment Task', tstatus: 'Completed', ttype: 'Assessment', tdetails: 'http://example.com', coins: 10, completed_date: '2023-01-02', image: 'base64image1' },
        { tid: 2, tname: 'Learning Task', tstatus: 'Completed', ttype: 'Learning', tdetails: 'http://example.com', coins: 5, completed_date: '2023-01-02', image: 'base64image2' }
      ];

      component.tasks = { 1: mixedTasks };
      component.displayTasksForQuest(1);

      expect(component.tasksToShow[0].ttype).toBe('Learning');
      expect(component.tasksToShow[1].ttype).toBe('Assessment');
    });
  });

  describe('Mouse Events', () => {
    beforeEach(() => {
      component.badge = [mockBadge];
    });

    it('should handle mouse enter and leave events', () => {
      const mockEvent = {
        target: {
          getBoundingClientRect: () => ({ left: 100, top: 100, width: 50, height: 50 }),
          parentElement: {
            getBoundingClientRect: () => ({ left: 90, top: 90, width: 100, height: 100 })
          }
        }
      } as unknown as MouseEvent;

      component.questsMap = { 1: 'Quest 1' };
      const piece = { qid: 1 };

      component.onMouseEnter(mockEvent, piece, 0);
      expect(component.hoveredItem).toBe('Quest 1');
      expect(component.popupX).toBeDefined();
      expect(component.popupY).toBeDefined();

      component.onMouseLeave();
      expect(component.hoveredItem).toBeNull();
      expect(component.popupX).toBe(0);
      expect(component.popupY).toBe(0);
    });

    it('should handle mouse enter for odd index', () => {
      const mockEvent = {
        target: {
          getBoundingClientRect: () => ({ left: 100, top: 100, width: 50, height: 50 }),
          parentElement: {
            getBoundingClientRect: () => ({ left: 90, top: 90, width: 100, height: 100 })
          }
        }
      } as unknown as MouseEvent;

      component.questsMap = { 1: 'Quest 1' };
      const piece = { qid: 1 };

      component.onMouseEnter(mockEvent, piece, 1);
      expect(component.hoveredItem).toBe('Quest 1');
    });
  });

  describe('Update Puzzle Pieces', () => {
    beforeEach(() => {
      component.badge = [mockBadge];
    });

    it('should update puzzle pieces when found', () => {
      const mockPieces = [
        { id: 1, src: 'test1', position: '0px 0px', isPlaced: false, isTransparent: false, qid: 1, qname: 'Q1', status: 'Completed' },
        { id: 2, src: 'test2', position: '100px 0px', isPlaced: false, isTransparent: false, qid: 2, qname: 'Q2', status: 'Completed' }
      ];

      component.imagePuzzlePieces = [
        { imageSrc: 'test.png', badgeId: 1, pieces: mockPieces }
      ];

      spyOn(component, 'calculateOptimalGrid').and.returnValue({ rows: 1, cols: 2 });
      spyOn(component, 'updateGridStylesForPuzzle');

      component.updatePuzzlePieces(1, 'test.png');

      expect(component.puzzlePieces).toEqual(mockPieces);
      expect(component.calculateOptimalGrid).toHaveBeenCalledWith(mockPieces.length);
      expect(component.updateGridStylesForPuzzle).toHaveBeenCalledWith(1, 2);
    });

    it('should not update puzzle pieces when not found', () => {
      component.imagePuzzlePieces = [
        { imageSrc: 'test.png', badgeId: 1, pieces: [] }
      ];

      const initialPieces = component.puzzlePieces;
      component.updatePuzzlePieces(2, 'different.png');

      expect(component.puzzlePieces).toBe(initialPieces);
    });
  });

  describe('Edge Cases', () => {
    beforeEach(() => {
      component.badge = [mockBadge];
    });

    it('should handle empty tasks array', () => {
      component.tasks = { 1: [] };
      component.displayTasksForQuest(1);

      expect(component.tasksToShow).toEqual([]);
      expect(component.totalNumberOfTasks).toBe(0);
    });

    it('should handle undefined tasks', () => {
      component.tasks = {};
      component.displayTasksForQuest(999);

      expect(component.tasksToShow).toEqual([]);
      expect(component.totalNumberOfTasks).toBe(0);
    });

    it('should handle quest name not found in map', () => {
      const piece = {
        qid: 999,
        qname: '',
        status: 'Completed',
        id: 0,
        src: '',
        position: '',
        isPlaced: false,
        isTransparent: false
      };

      component.onPuzzlePieceClick(piece);

      expect(component.selectedQuestName).toBe('Quest Name Not Found');
    });
  });
});