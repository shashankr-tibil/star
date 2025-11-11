import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { MatIconModule } from '@angular/material/icon';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { CoinService } from '../../services/coinsservice/coin.service';
import { PuzzleStateService } from '../../services/puzzlestateservice/puzzle-state.service';
import { forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { LoaderComponent } from "../../loader/loader.component";
import { PopupService } from '../../popup.service';
import { TaskDetailsComponent } from '../task-details/task-details.component';

interface PuzzlePiece {
  status: string;
  qname: string;
  qid: number;
  id: number;
  src: string;
  position: string;
  isPlaced: boolean;
  isTransparent: boolean;
  style?: {
    'width': string;
    'height': string;
    'grid-column': string;
  };
}

interface UserProfile {
  uid: string;
  uname: string;
  email: string;
  func_role: string;
  org_role: string;
  learningCoins: number;
  badgeProgress: {
    badgeName: string;
    progress: string;
  }[];
}

interface GridCell {
  piece: PuzzlePiece | null;
}

interface Task {
  tname: string;
  tstatus: string;
  coins: number;
}

@Component({
  selector: 'app-mission',
  standalone: true,
  imports: [CommonModule, MatIconModule, LoaderComponent,TaskDetailsComponent],
  templateUrl: './mission.component.html',
  styleUrls: ['./mission.component.css'],
})
export class MissionComponent implements OnInit {
  timeLeft = '1 Month';
  public totalTasks = 0;
  public completedTasks = 0;
  progress: number = 0;
  progressText: string = '0%';

  tabs: string[] = ['Learning Badges', 'Earning Badges', 'Contribution Badges'];
  subTabs: string[] = ['In Progress', 'Assigned', 'Completed'];
  activeTab = 'learning';
  activeSubTab = 'inProgress';
  currentPage = 1;
  totalPages = 2;

  selectedTab: string = 'learning';
  selectedStatus: string = 'inProgress';
  currentImageIndex: number = 0;

  selectedMission: string = '';

  totalLearningTasks: number = 0;
  completedLearningTasks: number = 0;
  allLearningTasksCompleted: boolean = false;
  isFileUploaded:boolean=false;
  assesmentCompleted:boolean=false
  
  taskToToggle: any = null;
  showPopup: boolean = false;
  showPopup1: boolean = false;
  selectedPopupType: string | null = null;
  showQuizPopup: boolean = false;
  showCongratsPopup: boolean = false;
  showSubmitPopup: boolean = false;
  selectedPiece: any = null;
  puzzlePieces: PuzzlePiece[] = [];
  puzzleGrid: GridCell[] = [];

  pieceWidth = 100;
  pieceHeight = 100;
  Math: any;
  gridSize: number = 400;
  gridStyles: { [key: string]: string } = {};
  hoveredPiece: any = null;
  tooltipStyles: any = {};
  selectedImagePath: string = '';
  puzzleCompletion: number = 0;
  isRewardDetailsVisible = false;
  totalPieces: number = 0;
  completedPieces: number = 0;
  uid: string = '';
  badgeId: string = '';
  rows: number = 0;
  cols: number = 0;
  profileData: {
    name: string;
    email: string;
    department: string;
    project: string;
    image: string;
  } | null = null;

  user: {
    name: string;
    coins: number;
    badges: number;
    totalBadges: number;
    notificationCount: number;
  } | null = null;

  userProfile: UserProfile | null = null;
  activeImageIndex = 0;
  imageList: any[] = [];
  badge: any = null;
  imagePuzzlePieces: any[] = [];
  activeIndex: number = 0;
  currentBadgeId: number | null = null;
  currentImage: string | null = null;
  tasks: { [key: number]: any[] } = {};
  tasksToShow: any;
  topics: Task[] = [];
  isProfilePopupVisible: boolean = false;
  isProfileDropdownVisible: boolean = false;
  selectedQuestName: string = '';
  questsMap: any;
  currentAssessmentLink: string = '';
  Object: any;
  learningCoins: number = 0;
  earningCoins: number = 0;
  contributionCoins: number = 0;
  earnedCoins: number = 0;
  pendingCoinUpdate: { ttype: string; coins: number } | null = null;
  totalCoins: number = 0;
  assessmentCoins: number = 0;
  quests: any[] = [];
  totalQuests: number = 0;
  completedQuests: number[] = [];
  badgeStatus: string = '';
  allBadges: any[] = [];
  completedBadges: any[] = [];

  showMissionPopup: boolean = false;

  imagePreview: string | null = null; 

  submitDisabled: boolean = true; 

  assesmentsubmitDisabled:boolean=false

  uploadedFile:any;
  filename:string = '';
  fileError: string = '';

  hoveredItem:any | null = null;
  hoveredItemTitle:any | null = null;
  popupX:number = 0;
  popupY:number = 0;

  showConfirmation = false;
  confirmationMessage = '';
  showConfirmPopup: boolean = false;
  taskToComplete: any = null;

  isCompleted: boolean = true;
  isLoading: boolean = true;

  component: string = 'mission';
  constructor(
    private route: ActivatedRoute,
    private keycloakService: KeycloakService,
    private router: Router,
    private missionStateService: MissionStateService,
    private missionProgressService: MissionProgressService,
    private badgeService: BadgeServiceService,
    private authService: AuthService,
    private coinservice: CoinService,
    private puzzleStateService: PuzzleStateService,
    private globalService: GlobalserviceService,
    private popupService:PopupService,
    
  ) {
    this.updateGridStyles();
  }

  ngOnInit(): void {
    this.tasks = {};
    this.questsMap = {};

    this.restoreProgress();

    this.uid = sessionStorage.getItem('uid') || '';

    if (!this.uid) {
      this.authService.getUser().then((userData) => {
        if (userData?.uid) {
          this.uid = userData.uid;
          sessionStorage.setItem('uid', this.uid);
          this.initDataFetch();
        } else {
          console.error('❌ UID is missing. Unable to fetch user data.');
        }
      });
    } else {
      this.initDataFetch();
      this.completedBadges = [];
      this.allBadges = [];
    }
  }

 dummyData: any[] = [
  {
    qid: 11,
    qname: "Probability",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.045Z",
    completeddate: "2025-10-23T04:11:47.424Z",
    reward: "300"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 10,
    qname: "Statistics",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.028Z",
    completeddate: "2025-10-23T04:12:17.433Z",
    reward: "300"
  },
  {
    qid: 12,
    qname: "Operations Research",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.058Z",
    completeddate: null,
    reward: "0"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 9,
    qname: "Linear Algebra",
    status: "Completed",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  }
];



  initDataFetch(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.badgeId = params.get('bid') || '';
      if (!this.badgeId) {
        console.error('❌ No badgeId found in query parameters.');
        return;
      }
    });

    const storedImage = localStorage.getItem('unlockedBadgeImage');
    if (storedImage) {
      this.currentImage = JSON.parse(storedImage);
    }

    this.completedQuests = this.puzzleStateService.getPuzzleState();
    this.badgeService.getBadgesByUid(this.uid).subscribe(
      (response: any) => {
        this.allBadges = response.data || [];
        this.completedBadges = this.allBadges.filter(
          (badge: any) => badge.bstatus === 'Completed'
        );
        const unlockedBadge = response.data?.find(
          (b: any) => b.bid === Number(this.badgeId)
        );
        if (!unlockedBadge) {
          console.error('❌ Unlocked badge not found.');
          return;
        }
        this.badge = [unlockedBadge];
        const badgeImage = this.getBadgeImageByBadgeId(unlockedBadge.bid);
        const splitImages = new Set<number>();

        this.badgeService
          .getQuestsForBadge(this.uid, unlockedBadge.bid)
          .subscribe(
            (questsResponse: any) => {
              this.isLoading = false;
              const quests = questsResponse?.data || [];
              const uniqueQuestMap = new Map<number, any>();
              quests.forEach((quest: { qid: number }) =>
                uniqueQuestMap.set(quest.qid, quest)
              );
            
              console.log(quests);
              
              const uniqueQuests = Array.from(uniqueQuestMap.values());
              console.log(uniqueQuests);
              

              uniqueQuests.forEach(
                (quest) => (this.questsMap[quest.qid] = quest.qname)
              );

              if (
                uniqueQuests.length > 0 &&
                !splitImages.has(unlockedBadge.bid)
              ) {
                
                this.splitImageIntoPieces(
                  badgeImage,
                  uniqueQuests.length,
                  unlockedBadge.bid,
                  uniqueQuests
                );
                splitImages.add(unlockedBadge.bid);
              }
              console.log('uniqueQuests : ', uniqueQuests);
              this.fetchTasksForQuests(uniqueQuests);

              setTimeout(() => {
                this.completedQuests.forEach((qid) =>
                  this.updatePuzzleColor(qid)
                );
              }, 500);
            },
            (error) =>
              console.error('❌ Error fetching quests for badge:', error)
          );
      },
      (error) => console.error('❌ Error fetching badges by UID:', error)
    );
  }

  logTotalTasksForQuests(): void {
    let totalTasks = 0;
    Object.keys(this.tasks).forEach((questId) => {
      const tasksForQuest = this.tasks[Number(questId)] || [];
      totalTasks += tasksForQuest.length;
    });
    console.log(
      `Total tasks across all quests for badge ID ${this.badgeId}: ${totalTasks}`
    );
  }

  fetchTasksForQuests(quests: any[]): void {
    this.topics = [];
    let completedQuestsCount = 0;
    let processedQuests = 0;

    if (quests.length === 0) {
      console.warn('⚠ No quests provided for badge ID', this.badgeId);
      this.calculateProgress();
      return;
    }

    quests.forEach((quest: any) => {
      const questId = quest.qid;

      const body = {
        uid: this.uid,
        bid: Number(this.badgeId),
        qid: questId,
      };

      this.badgeService.getTaskDetails(body.uid, body.bid, body.qid).subscribe(
        (response: any) => {
          processedQuests++;

          if (response.data) {
            this.tasks[questId] = response.data.map((task: any) => ({
              ...task,
              tstatus: task.tstatus || task.status || 'In Progress',
            }));
            console.log(
              `Tasks fetched for quest ${questId}:`,
              this.tasks[questId]
            );
            console.log("wiiiiiiiwefwebebevi-------------------------------------------------");
            
console.log(this.tasks[questId]);

            const isQuestCompleted = this.tasks[questId].every(
              (task: any) => task.tstatus.toLowerCase() === 'completed'
            );

            if (isQuestCompleted) {
              completedQuestsCount++;
              this.updatePuzzleColor(questId);
            }

            this.updateQuestColor(questId, isQuestCompleted);
          } else {
            console.warn(`⚠ No tasks returned for quest ${questId}`);
            this.tasks[questId] = [];
          }

          if (processedQuests === quests.length) {
            if (completedQuestsCount === quests.length && quests.length > 0) {
              this.badgeService
                .updateBadgeStatus(this.uid, Number(this.badgeId), 'Completed')
                .subscribe(
                  (response: any) => {
                    if (response.code === 2000) {
                      console.log('✅ Badge status updated to Completed!');
                      this.allBadges = this.allBadges.filter(
                        (b: any) => b.bid !== Number(this.badgeId)
                      );
                      this.badge = [];
                      this.currentImage = null;
                    } else {
                      console.error(
                        '❌ Failed to update badge status:',
                        response
                      );
                    }
                  },
                  (error) => {
                    console.error('❌ API Error updating badge status:', error);
                  }
                );
            } else {
              console.warn(
                "⚠ Not all quests completed. Keeping badge status as 'In Progress'."
              );
              this.revertBadgeStatusToInProgress();
            }

            this.logTotalTasksForQuests();
            this.calculateProgress();
          }
        },
        (error) => {
          processedQuests++;
          console.error(
            `❌ Error fetching tasks for questId ${questId}:`,
            error
          );
          if (processedQuests === quests.length) {
            this.logTotalTasksForQuests();
            this.calculateProgress();
          }
        }
      );
    });
  }

  revertBadgeStatusToInProgress(): void {
    const status = 'In Progress';
    this.badgeService
      .updateBadgeStatus(this.uid, Number(this.badgeId), status)
      .subscribe(
        (response) => {},
        (error) => {
          console.error('❌ Failed to revert badge status:', error);
        }
      );
  }

  refreshTasks(): void {
    this.tasks = {};
    const fetchTasksObservables = this.quests.map((quest: any) =>
      this.badgeService.getTaskDetails(
        this.uid,
        Number(this.badgeId),
        quest.qid
      )
    );
    console.log(this.quests);

    forkJoin(fetchTasksObservables).subscribe(
      (responses) => {
        responses.forEach((response, index) => {
          const questId = this.quests[index].qid;
          this.tasks[questId] = response.data || [];
        });
        this.calculateProgress();
      },
      (error) => {
        console.error('❌ Error refreshing tasks:', error);
      }
    );
  }

  getTotalBadgeCount(): number {
    return this.allBadges?.length || 0;
  }

  getBadgeCount(bstatus: string): number {
    if (!this.completedBadges || this.completedBadges.length === 0) {
      console.warn(`⚠️ No completed badges found for status: ${bstatus}`);
      return 0;
    }
    return this.completedBadges.filter(
      (badge) => badge.bstatus?.trim().toLowerCase() === bstatus.toLowerCase()
    ).length;
  }

  updateBadgeStatusToCompleted(): void {
    this.refreshTasks();
    setTimeout(() => {
      let allQuestsCompleted = true;

      this.quests.forEach((quest: any) => {
        const questTasks = this.tasks[quest.qid] || [];
        if (questTasks.length === 0) {
          console.warn(`⚠ Quest ${quest.qid} has no tasks!`);
          allQuestsCompleted = false;
          return;
        }
        const isQuestCompleted = questTasks.every(
          (task: any) => task.tstatus === 'Completed'
        );
        if (!isQuestCompleted) {
          allQuestsCompleted = false;
          console.warn(
            `⚠ Quest ${quest.qid} has incomplete tasks:`,
            questTasks.filter((task: any) => task.tstatus !== 'Completed')
          );
        }
      });

      if (!allQuestsCompleted) {
        console.warn(
          "⚠ Some quests are still incomplete. Badge remains 'In Progress'."
        );
        return;
      }

      this.badgeService
        .updateBadgeStatus(this.uid, Number(this.badgeId), 'Completed')
        .subscribe(
          (response: any) => {
            if (response.code === 2000) {
              console.log('✅ Badge status successfully updated to Completed.');
              this.allBadges = this.allBadges.filter(
                (b: any) => b.bid !== Number(this.badgeId)
              );
              this.badge = [];
              this.currentImage = null;
            } else {
              console.error(
                '❌ Failed to update badge status. Response:',
                response
              );
            }
          },
          (error) => {
            console.error('❌ API Error updating badge status:', error);
          }
        );
    }, 500);
  }

  removeCompletedBadgeFromMissionScreen(badgeId: number): void {
    this.allBadges = this.allBadges.filter(
      (badge: any) => badge.bid !== badgeId
    );
    this.badge = [];
    this.currentImage = '';
    localStorage.removeItem('unlockedBadgeImage');
    console.log(`✅ Badge with ID ${badgeId} removed from mission screen.`);
  }

  updateQuestColor(questId: number, isCompleted: boolean): void {
    const questElement = document.getElementById(`quest-${questId}`);
    if (questElement) {
      questElement.style.backgroundColor = isCompleted ? 'green' : 'gray';
    }
  }

  getBadgeImageByBadgeId(badgeId: number): string {
    const badge = this.badge.find((b: { bid: number }) => b.bid === badgeId);
    return badge?.imageurl || '/assets/default.png';
  }

  async fetchUserProfile() {
    try {
      const user = await this.authService.getUser();
      if (!user || !user.email) {
        console.error('User details are missing or invalid');
        return;
      }
      const uid = user.sub;
      const filter = { email: user.email };
      this.badgeService.getUserProfile(filter).subscribe(
        (response: any) => {
          if (response?.code === 2000 && response.data && response.data.user) {
            const userData = response.data.user;
            this.userProfile = {
              ...userData,
              uname: userData.uname || userData.email,
              email: userData.email,
              learningCoins: 0,
              badgeProgress: [],
              uid: uid || '',
            };
            this.profileData = {
              name: userData.uname || 'Guest',
              email: userData.email || user.email || 'No email available',
              department: userData.func_role || 'N/A',
              project: 'STAR app (POC)',
              image: '/assets/profile_img.png',
            };
            localStorage.setItem(
              'userProfile',
              JSON.stringify(this.userProfile)
            );
            localStorage.setItem(
              'profileData',
              JSON.stringify(this.profileData)
            );
          } else {
            console.error('API returned unexpected response:', response);
          }
        },
        (error) => {
          console.error('Error fetching user profile:', error);
        }
      );
    } catch (error) {
      console.error('Error in fetchUserProfile:', error);
    }
  }



  calculateProgress(): void {
    console.log('calculateProgress');
    this.totalTasks = 0;
    this.completedTasks = 0;


    // this.totalLearningTasks = 0;
    // this.completedLearningTasks = 0;
    // this.allLearningTasksCompleted = false;

    Object.keys(this.tasks).forEach((questId) => {
      const tasksForQuest = this.tasks[Number(questId)] || [];
      this.totalTasks += tasksForQuest.length;
      tasksForQuest.forEach((task: any) => {
        console.log(`Task for quest ${questId}:`, {
          tid: task.tid,
          tstatus: task.tstatus,
          status: task.status,
        });

        // if(task.ttype === 'learning'){
        //   this.totalLearningTasks++
        //   if(task.tstatus && task.tstatus.toLowerCase === 'completed'){
        //     this.completedLearningTasks++
        //   }
        // }

        // console.log('total L Task is :',this.totalLearningTasks);
        // console.log('total completed L Task is :',this.completedLearningTasks);
        
        // this.allLearningTasksCompleted=this.completedLearningTasks === this.totalLearningTasks;

        console.log('the batches are result' , this.allLearningTasksCompleted);
        

        if (task.tstatus && task.tstatus.toLowerCase() === 'completed') {
          this.completedTasks++;
        }
      });
    });

    console.log(
      `Total tasks across all quests for badge ID ${this.badgeId}: ${this.totalTasks}`
    );
    console.log(`Completed tasks: ${this.completedTasks}`);

    if (this.totalTasks === 0) {
      console.warn(`⚠ No tasks found for badge ID ${this.badgeId}`);
    }

    this.totalPieces = this.totalTasks;
    this.completedPieces = this.completedTasks;

    this.progress =
      this.totalTasks > 0 ? (this.completedTasks / this.totalTasks) * 100 : 0;

    console.log(
      `Progress: ${this.progress.toFixed(1)}% (${this.completedTasks}/${
        this.totalTasks
      } tasks completed)`
    );

    this.updateProgress(this.progress);
  }

  updateProgress(progress: number): void {
    setTimeout(() => {
      this.progress = Math.min(Math.max(progress, 0), 100);
      this.progressText = `${this.progress.toFixed(1)}%`;
      localStorage.setItem('progress', JSON.stringify(this.progress));
      console.log(`Progress bar updated to ${this.progress}%`);
    }, 0);
  }

  restoreProgress(): void {
    const savedProgress = localStorage.getItem('progress');
    if (savedProgress) {
      this.updateProgress(JSON.parse(savedProgress));
    }
  }

  updateGridStyles() {
    const cols = Math.ceil(Math.sqrt(this.puzzlePieces.length));
    const rows = Math.ceil(this.puzzlePieces.length / cols);
    this.gridStyles = {
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gridTemplateRows: `repeat(${rows}, 1fr)`,
      gap: '3px',
      position: 'absolute',
      width: '80%',
      left: '18%',
      top: '18%',
      opacity: this.puzzleGrid.some((cell) => cell.piece?.isTransparent)
        ? '0.5'
        : '1',
    };
  }

splitImageIntoPieces(
  imageSrc: string,
  totalQuests: number,
  badgeId: number,
  quests: any[]
) {
  const existingPuzzle = this.imagePuzzlePieces.find(
    (puzzle) => puzzle.imageSrc === imageSrc && puzzle.badgeId === badgeId
  );
  if (existingPuzzle || totalQuests <= 0) return;

  this.puzzlePieces = [];

  let cols = totalQuests <= 5 ? 2 : 3;
  const rows = Math.ceil(totalQuests / cols);

  console.log(`Grid: ${rows} rows × ${cols} cols for ${totalQuests} quests`);

  this.rows = rows;
  this.cols = cols;

  const pieces: PuzzlePiece[] = [];
  const img = new Image();

  img.onload = () => {
    const imgWidth = img.width;
    const imgHeight = img.height;
    const pieceWidth = imgWidth / cols;
    const pieceHeight = imgHeight / rows;

    // Calculate items in last row
    const itemsInLastRow = totalQuests % cols === 0 ? cols : totalQuests % cols;

    console.log(`Items in last row: ${itemsInLastRow}`);

    for (let i = 0; i < totalQuests; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;

      const left = col * pieceWidth;
      const top = row * pieceHeight;

      let finalPieceWidth = pieceWidth;
      let gridColumnSpan = 'span 1';

     
      if (row === rows - 1 && itemsInLastRow !== cols) {
        const isLastPiece = i === totalQuests - 1;
        if (isLastPiece) {
          const span = cols - col;
          gridColumnSpan = `span ${span}`;
          finalPieceWidth = pieceWidth * span;
          console.log(` Last piece  : ${span}, width: ${finalPieceWidth}px`);
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = finalPieceWidth;
      canvas.height = pieceHeight;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.drawImage(
          img,
          left,
          top,
          finalPieceWidth,
          pieceHeight,
          0,
          0,
          finalPieceWidth,
          pieceHeight
        );

        const pieceSrc = canvas.toDataURL();
        const questId = quests[i]?.qid;

        pieces.push({
          id: i,
          src: pieceSrc,
          position: `-${left}px -${top}px`,
          isPlaced: false,
          isTransparent: true,
          qid: questId,
          qname: this.selectedQuestName,
          status: '',
          style: {
            width: `${finalPieceWidth}px`,
            height: `${pieceHeight}px`,
            'grid-column': gridColumnSpan
          }
        });
      }
    }

    this.imagePuzzlePieces.push({ imageSrc, badgeId, pieces });
    this.savePuzzleState(quests);
    this.updatePuzzlePieces(badgeId, imageSrc);
    this.updateGridStylesWithDimensions(rows, cols);
  };

  img.onerror = (error) => {
    console.error('Error loading image:', error);
  };
  img.src = imageSrc;
}



updateGridStylesWithDimensions(rows: number, cols: number): void {

  this.gridStyles = {
    display: 'grid',
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gridTemplateRows: `repeat(${rows}, 1fr)`,
    gap: '1px',
    position: 'absolute',
    width: '80%',
    left: '18%',
    top: '25%',
    opacity: this.puzzleGrid.some((cell) => cell.piece?.isTransparent) ? '0.5' : '1',
  };
}


  updatePuzzlePieces(badgeId: number, imageSrc: string) {
    if (!badgeId || !imageSrc) {
      console.error('❌ Badge ID or Image Source is missing.');
      return;
    }
    const foundImageData = this.imagePuzzlePieces.find(
      (imageData) =>
        imageData.imageSrc === imageSrc && imageData.badgeId === badgeId
    );
    if (foundImageData) {
      if (
        JSON.stringify(this.puzzlePieces) !==
        JSON.stringify(foundImageData.pieces)
      ) {
        this.puzzlePieces = foundImageData.pieces;
        // this.updateGridStyles();
      }
    } else {
      console.warn('⚠️ No puzzle pieces found for this badge and image.');
      this.puzzlePieces = [];
    }
  }

  onLeave() {
    this.hoveredPiece = null;
  }

  getTotalCoins(): number {
    return this.topics.reduce((total, topic) => total + (topic.coins || 0), 0);
  }

  InProgress(task: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (task.tstatus === 'In Progress') {
        console.warn('⚠ Task already in progress.');
        resolve();
        return;
      }

      if (!this.uid || !this.badgeId || !task.qid || !task.tid) {
        console.error('❌ Missing parameters:', {
          uid: this.uid,
          badgeId: this.badgeId,
          questId: task.qid,
          taskId: task.tid,
        });
        reject('Missing parameters');
        return;
      }

      task.tstatus = 'In Progress';
      this.unmarkQuestCompleted(task.qid);
      this.completedQuests = this.completedQuests.filter((q) => q !== task.qid);
      this.updatePuzzleColor(task.qid);
      this.coinservice.updateCoins(this.uid, task.ttype, -task.coins);
      console.log(`Tasks for quest ${task.ttype} after update:`, this.tasks[task.qid]);
      this.badgeService
        .updateTaskStatus(
          this.uid,
          Number(this.badgeId),
          task.qid,
          task.tid,
          'In Progress',
          task.ttype,null
         
        )
        .subscribe({
          next: (response: any) => {
            if (response.code === 2000) {
              this.fetchQuestById(task.qid);
              this.isCompleted = false;
              console.log('✅ Task status reverted to In Progress');
              this.calculateProgress();
              resolve();
            } else {
              console.error(
                '❌ Failed to update task status:',
                response.message
              );
              task.tstatus = 'Completed';
              this.markQuestCompleted(task.qid);
              this.completedQuests.push(task.qid);
              this.updatePuzzleColor(task.qid);
              this.coinservice.updateCoins(this.uid, task.ttype, task.coins);
              this.calculateProgress();
              reject(response.message);
            }
          },
          error: (error) => {
            console.error('❌ API Error updating task status:', error);
            task.tstatus = 'Completed';
            this.markQuestCompleted(task.qid);
            this.completedQuests.push(task.qid);
            this.updatePuzzleColor(task.qid);
            this.coinservice.updateCoins(this.uid, task.ttype, task.coins);
            this.calculateProgress();
            reject(error);
          },
        });
    });
  }

  saveQuestStatus(questId: number, status: string): void {
    this.puzzleStateService.saveQuestStatus(questId, status);
  }

  savePuzzleState(quests: any[]): void {
    const completedQuests = quests
      .filter((q) => q.status === 'Completed')
      .map((q) => q.qid);
    localStorage.setItem('completedQuests', JSON.stringify(completedQuests));
  }

  Completed(task: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (task.tstatus === 'Completed') {
        console.warn('⚠ Task already completed.');
        resolve();
        return;
      }

      if (!this.uid || !this.badgeId || !task.qid || !task.tid) {
        console.error('❌ Missing parameters:', {
          uid: this.uid,
          badgeId: this.badgeId,
          questId: task.qid,
          taskId: task.tid,
        });
        reject('Missing parameters');
        return;
      }

      const questTasks = this.tasks[task.qid] || [];
      const taskToUpdate = questTasks.find((t: any) => t.tid === task.tid);
      if (taskToUpdate) {
        taskToUpdate.tstatus = 'Completed';
        task.tstatus = 'Completed';
      } else {
        console.warn(
          `⚠ Task with tid ${task.tid} not found in this.tasks[${task.qid}]`
        );
      }

      this.markQuestCompleted(task.qid);
      if (!this.completedQuests.includes(task.qid)) {
        this.completedQuests.push(task.qid);
      }
      this.updatePuzzleColor(task.qid);
      
if (task.ttype === 'Assessment') {
  this.assesmentCompleted = true;

  // Show first popup for 2 seconds
  this.popupService.show('File uploaded Successfully', 'success', 2000);

  // Wait 2 seconds before showing Congrats popup
  setTimeout(() => {
    this.showCongratsPopup = true;

    // // Hide Congrats popup after 3 seconds
    // setTimeout(() => {
    //   this.showCongratsPopup = false;
    // }, 3000);

  }, 2000); // matches first popup duration
}



      setTimeout(() => {
        this.showCongratsPopup = false;
        console.log('showcogras is currently running');
        
      }, 5000);
      this.coinservice.updateCoins(this.uid, task.ttype, task.coins);

      console.log(
        `Tasks for quest ${task.qid} after update:`,
        this.tasks[task.qid]
      );
 
      this.badgeService
        .updateTaskStatus(
          this.uid,
          Number(this.badgeId),
          task.qid,
          task.tid,
          'Completed',
           task.ttype,this.uploadedFile

         
        )
        .subscribe({
          next: (response: any) => {
            if (response.code === 2000) {
              this.isCompleted = true;
              this.fetchQuestById(task.qid);
              console.log('✅ Task marked as completed successfully');
              this.refreshTasksForQuest(task.qid);
              this.calculateProgress();
              resolve();
            } else {
              console.error(
                '❌ Failed to update task status:',
                response.message
              );
              if (taskToUpdate) {
                taskToUpdate.tstatus = 'In Progress';
                task.tstatus = 'In Progress';
              }
              this.unmarkQuestCompleted(task.qid);
              this.completedQuests = this.completedQuests.filter(
                (q) => q !== task.qid
              );
              this.updatePuzzleColor(task.qid);
              this.coinservice.updateCoins(this.uid, task.ttype, -task.coins);
              this.calculateProgress();
              reject(response.message);
            }
          },
          error: (error) => {
            console.error('❌ API Error updating task status:', error);
            if (taskToUpdate) {
              taskToUpdate.tstatus = 'In Progress';
              task.tstatus = 'In Progress';
            }
            this.unmarkQuestCompleted(task.qid);
            this.completedQuests = this.completedQuests.filter(
              (q) => q !== task.qid
            );
            this.updatePuzzleColor(task.qid);
            this.coinservice.updateCoins(this.uid, task.ttype, -task.coins);
            this.calculateProgress();
            reject(error);
          },
        });
    });
  }

  refreshTasksForQuest(questId: number): void {
    const body = {
      uid: this.uid,
      bid: Number(this.badgeId),
      qid: questId,
    };

    this.badgeService.getTaskDetails(body.uid, body.bid, body.qid).subscribe(
      (response: any) => {
        if (response && Array.isArray(response.data)) {
          this.tasks[questId] = response.data.filter(
            (task: any) => task && typeof task.tstatus === 'string'
          );
          console.log(
            `Refreshed tasks for quest ${questId}:`,
            this.tasks[questId]
          );
          this.calculateProgress();
        } else {
          console.warn(
            `⚠ No valid tasks found for questId ${questId} during refresh`
          );
          this.tasks[questId] = [];
        }
      },
      (error) => {
        console.error(
          `❌ Error refreshing tasks for questId ${questId}:`,
          error
        );
      }
    );
  }
//edited lines
isAssesmentCompleted: boolean = true;

promptToggleStatus(task: any) {
  
  if (task.ttype === 'Assessment') {
    this.taskToToggle = task;
    this.showMissionPopup = true;
    this.showPopup1 = false;
    this.assesmentCompleted = task.tstatus === 'Completed';
    this.isAssesmentCompleted = false
  } else {
    this.taskToToggle = task;
    this.showPopup = true;
  }
  console.log(task.tstatus);
  console.log("clicked---->");
}

closeMissionPopup() {
  this.imagePreview=''
  this.showMissionPopup = false;
  this.taskToToggle = null;

  this.uploadedFile = null;
  this.filename = '';
  this.fileError = '';
  this.submitDisabled = true;
  this.showPopup1 = true;
}

// onDragOver(event: DragEvent) {
//   event.preventDefault();
// }

// onFileDrop(event: DragEvent) {
//   event.preventDefault();
//   const file = event.dataTransfer?.files[0];
//   console.log("Dropped file:", file);
// }


// onFileSelected(event: any) {
//   try{
//     this.uploadedFile = event.target.files[0];
//     console.log("This is the uploaded file",this.uploadedFile);
//     if(this.uploadedFile.size <= 100 * 1024){
//       this.filename = this.uploadedFile.name;
//     }
//     console.log("File is not 100kb");
//   }catch(error){ 
//      throw error;
//    }
// }




onFileSelected(event: any) {
  try {
    this.uploadedFile = event.target.files[0];

    if (!this.uploadedFile) return; 

    const allowedTypes = ['image/jpeg', 'image/png'];
    if (!allowedTypes.includes(this.uploadedFile.type)) {
      this.filename = '';
      this.fileError = 'Only image files (JPG, PNG) are allowed';
      this.submitDisabled = true;
      return;
    }

    if (this.uploadedFile.size <= 100 * 1024) {
      this.filename = this.uploadedFile.name;
      this.fileError = '';
      this.submitDisabled = false;
    } else {
      this.filename = '';
      this.fileError = 'File must be less than 100 KB';
      this.submitDisabled = true;
    }
  } catch (error) {
    console.error(error);

  }
}

//  isDisabled(task: any): boolean {
//     if (task.ttype === 'Assessment') {
//       if (!this.allLearningTasksCompleted) return true;
//       if (this.assesmentCompleted) return true;
//     }
//     return false;
//   }

removeImage() {
  
  this.imagePreview = null;
  this.filename = '';
  this.uploadedFile = null;
  this.submitDisabled = true;
}


// confirmMissionCompletion() {
//   console.log("Confirmed completion for:", this.selectedTask);
//   this.showMissionPopup = false;
// }

  // promptToggleStatus(task: any): void {
  //   this.taskToToggle = task;
  //   this.showPopup = true;
  // }

  closePopup(): void {
    this.showPopup = false;
    this.taskToToggle = null;
  }

  confirmToggle(): void {
    this.showMissionPopup=false
    this.filename=''
    this.submitDisabled = true;
    this.isFileUploaded=true
    this.imagePreview=''
    this.showPopup1=true
    const updateGlobalState = () => {
      this.globalService.fetchUserCoins(this.uid);
      this.updateBadgeDetails(
        this.uid,
        Number(this.badgeId),
        this.taskToToggle.tstatus
      );

    };
     console.log("image data is :", this.taskToToggle);

    if (this.taskToToggle.tstatus === 'Completed') {
      this.InProgress(this.taskToToggle)
        .then(updateGlobalState)
        .catch((error) => console.error('Error:', error))
        .finally(() => this.closePopup());
    } else {
      this.Completed(this.taskToToggle)
        .then(updateGlobalState)
        .catch((error) => console.error('Error:', error))
        .finally(() => this.closePopup());
    }
  }

  areAllTasksCompleted(questId: number): boolean {
    const questTasks = this.tasks[questId];
    if (!questTasks || questTasks.length === 0) return false;
    return questTasks.every((task) => task.tstatus === 'Completed');
  }

  markQuestCompleted(qid: number): void {
    let completedQuests: number[] = JSON.parse(
      localStorage.getItem('completedQuests') || '[]'
    );
    if (!completedQuests.includes(qid)) {
      completedQuests.push(qid);
      localStorage.setItem('completedQuests', JSON.stringify(completedQuests));
    }
  }

  unmarkQuestCompleted(qid: number): void {
    let completedQuests: number[] = JSON.parse(
      localStorage.getItem('completedQuests') || '[]'
    );
    if (completedQuests.includes(qid)) {
      completedQuests = completedQuests.filter((q) => q !== qid);
      localStorage.setItem('completedQuests', JSON.stringify(completedQuests));
    }
  }

  updatePuzzleColor(qid: number): void {
    const completedQuests = this.puzzleStateService.getPuzzleState();
    const isCompleted = completedQuests.includes(qid);
    this.puzzlePieces.forEach((piece) => {
      if (piece.qid === qid) {
        piece.isTransparent = !isCompleted;
      }
    });
  }

  onPuzzlePieceClick(piece: PuzzlePiece, index: number): void {
    console.log("quests are", this.tasks)
    const questId = piece.qid;
    console.log(piece);
    if (!questId) {
      console.error('❌ Quest ID is missing!');
      return;
    }

    this.selectedQuestName = this.questsMap[questId] || 'Quest Name Not Found';
    const isQuestCompleted = this.completedQuests.includes(questId);
    piece.status = isQuestCompleted ? 'Completed' : 'In Progress';
    this.selectedPiece = { ...piece, isTransparent: !isQuestCompleted };
    this.showPopup1 = true;
    this.displayTasksForQuest(questId);
    this.updateBadgeDetails(this.uid, Number(this.badgeId), 'Completed');
  }

  updateBadgeDetails(uid: string, badgeId: Number, badgeStatus: string) {
    const res = this.globalService.updateBadgeStatus(
      this.uid,
      Number(this.badgeId),
      badgeStatus
    );
    const response = this.globalService.getBadgeSummaryByUid(this.uid);
    console.log(response);
  }

  fetchQuestById(questId: any) {
    let res: any;
    this.badgeService
      .getTaskDetails(this.uid, Number(this.badgeId), Number(questId))
      .subscribe((response: any) => {
        if (response.code === 2000) {
          this.tasks[questId] = response.data.map((task: any) => ({
            ...task,
            tstatus: task.status,
          }));
          console.log(
            `Tasks fetched for quest ${questId}:`,
            this.tasks[questId]
          );

          res = this.tasks[questId];
          this.tasksToShow = res
            .map((task: any) => ({
              ...task,
              qid: Number(questId),
            }))
            .sort((a: any, b: any) => {
              if (a.ttype === 'Learning' && b.ttype === 'Assessment') return -1;
              if (a.ttype === 'Assessment' && b.ttype === 'Learning') return 1;
              return 0;
            });
          this.totalLearningTasks = 0;
          this.completedLearningTasks = 0;
          this.allLearningTasksCompleted = false;
        res.map((obj:any)=>{
         if(obj.ttype == 'Learning'){
          this.totalLearningTasks++
          if(obj.tstatus && obj.tstatus == 'Completed'){
            this.completedLearningTasks++
          }
        }
        if(obj.ttype == 'Assesment'){
          
        }
        })
        this.isFileUploaded=true
        this.allLearningTasksCompleted=this.completedLearningTasks === this.totalLearningTasks;
        
        this.calculateProgress();
        return response;
        
        } else {
          console.warn(`⚠ No tasks returned for quest ${questId}`);
          this.tasks[questId] = [];
        }
      });
  }

  displayTasksForQuest(questId: number | string): void {
    const numericQuestId = Number(questId);
    const questTasks = this.tasks[numericQuestId];
    console.log("quest task value is " , questTasks);
    console.log('quest data are : ', this.tasks, questId);
    if (questTasks && questTasks.length > 0) {
      this.tasksToShow = questTasks
        .map((task) => ({
          ...task,
          qid: numericQuestId,
        }))
        .sort((a, b) => {
          if (a.ttype === 'Learning' && b.ttype === 'Assessment') return -1;
          if (a.ttype === 'Assessment' && b.ttype === 'Learning') return 1;
          return 0;
        });
               this.totalLearningTasks = 0;
    this.completedLearningTasks = 0;
    this.allLearningTasksCompleted = false;
        questTasks.map((obj)=>{
         if(obj.ttype == 'Learning'){
          this.totalLearningTasks++
          if(obj.tstatus && obj.tstatus == 'Completed'){
            this.completedLearningTasks++
          }
        }
        })
        
        this.allLearningTasksCompleted=this.completedLearningTasks === this.totalLearningTasks;
             console.log("quest task value is " , this.allLearningTasksCompleted);

      console.log('display task to show function ', this.tasksToShow);
    } else {
      console.error('❌ Tasks not found for questId', numericQuestId);
      const resp: any = this.fetchQuestById(numericQuestId);
      if (resp.code === 2000) {
      }
    }
  }

  saveCompletedQuest(questId: number): void {
    if (!this.areAllTasksCompleted(questId)) {
      console.warn(
        `⚠ Cannot mark quest ${questId} as completed - not all tasks are done.`
      );
      return;
    }
    let completedQuests = JSON.parse(
      localStorage.getItem('completedQuests') || '{}'
    );
    completedQuests[questId] = true;
    localStorage.setItem('completedQuests', JSON.stringify(completedQuests));
  }

  restoreCompletedQuests(): void {
    let completedQuests = JSON.parse(
      localStorage.getItem('completedQuests') || '{}'
    );
    if (!this.puzzlePieces || this.puzzlePieces.length === 0) {
      console.warn('⏳ Waiting for puzzle pieces to load...');
      setTimeout(() => this.restoreCompletedQuests(), 500);
      return;
    }
    this.puzzlePieces.forEach((piece, index) => {
      const questId = piece.qid;
      if (completedQuests[questId] && this.areAllTasksCompleted(questId)) {
        this.puzzlePieces[index].isTransparent = false;
      } else {
        delete completedQuests[questId];
      }
    });
    localStorage.setItem('completedQuests', JSON.stringify(completedQuests));
    this.updateGridStyles();
    this.calculateProgress();
  }

  closeSubmitPopup() {
    this.showSubmitPopup = false;
    if (this.selectedPiece) {
      const pieceIndex = this.selectedPiece.index;
      this.selectedPiece.isTransparent = false;
      this.puzzlePieces[pieceIndex].isTransparent = false;
      this.missionProgressService.setPuzzleState(
        this.selectedImagePath,
        pieceIndex,
        true
      );
      this.updateGridStyles();
      this.missionProgressService.updateCurrentMissionPuzzle(
        this.selectedImagePath,
        pieceIndex,
        false
      );
      this.selectedPiece = null;
    }
    this.showPopup1 = false;
  }

  startAssessment(link: string): void {
    this.currentAssessmentLink = link;
    this.showQuizPopup = true;
  }

  closeQuizPopup(): void {
    this.showQuizPopup = false;
    this.currentAssessmentLink = '';
  }

  onSubmitClick(): void {
    this.showQuizPopup = false;
    this.showSubmitPopup = true;
  }

  onMissionChange(mission: string) {
    this.selectedMission = mission;
  }

  close() {
    this.showPopup1 = false;
    this.selectedPopupType = null;
    this.updateBadgeDetails(this.uid, Number(this.badgeId), 'Completed');
    this.coinservice.fetchUserCoins(this.uid);
  }

  showLearningBadges() {
    this.isRewardDetailsVisible = true;
  }

  navigateToCurrentMission(): void {
    this.router.navigate(['home/current-mission']);
  }
   getQuestCompletionStatus(quests: Record<number, Array<{ tstatus: string }>>): { completed: number, total: number } {
  let total = 0;
  let completed = 0;

  for (const questId in quests) {
    total++;
    const tasks = quests[questId];

    const allTasksCompleted = tasks.every(task => task.tstatus === 'Completed');
    if (allTasksCompleted) {
      completed++;
    }
  }

  return { completed, total };
}



onMouseEnter(event: MouseEvent, id: any, title: any) {
  this.hoveredItem = this.questsMap[id.qid] || 'Quest Name Not Found';
  const target = event.target as HTMLElement;
  const rect = target.getBoundingClientRect();


  const parent = target.parentElement;
  const parentRect = parent ? parent.getBoundingClientRect() : rect;
  const parentCenterX = parentRect.left + parentRect.width / 2 + window.scrollX;
  const parentCenterY = parentRect.top + parentRect.height / 2 + window.scrollY;
  const popupWidth = 180;  
  const popupHeight = 80;  

  if (title % 2 === 0) {
    this.popupX = parentCenterX - popupWidth;
    this.popupY = parentCenterY - popupHeight / 2;
    
  } else {
    
    this.popupX = parentCenterX;
    this.popupY = parentCenterY - popupHeight / 2;
  }
}

onMouseLeave(){
  this.hoveredItem = null;
  this.popupX = 0;
  this.popupY = 0;  
}

trigerFileInput(){
  const fileInput = document.getElementById('fileinput') as HTMLElement;
  if(fileInput){
    fileInput.click();
}
}
  }