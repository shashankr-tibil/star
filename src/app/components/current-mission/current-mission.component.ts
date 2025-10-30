import { ChangeDetectorRef, Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Badge } from '../../badge';
import { AuthService } from '../../../auth/auth.service';
import { PuzzleStateService } from '../../services/puzzlestateservice/puzzle-state.service';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { LoaderComponent } from "../../loader/loader.component";

interface PuzzlePiece {
  id: number;
  src: string;
  position: string;
  isPlaced: boolean;
  isTransparent: boolean;
  qid?: number;
  qname?: string;
}


interface GridCell {
  piece: PuzzlePiece | null;
}

interface UserProfile {
  project: string;
  department: string;
  image: string;
  uid: string;
  uname: string;
  email: string;
  learningCoins: number;
  badgeProgress: any[];
}

interface ImagePuzzleData {
  badgeId: number;
  imageSrc: string;
  pieces: PuzzlePiece[];
}

export interface ProfileData {
  name: string;
  email: string;
  image?: string;
  department?: string;
  project?: string;
}

@Component({
  selector: 'app-current-mission',
  standalone: true,
  imports: [CommonModule, MatIconModule, LoaderComponent],
  templateUrl: './current-mission.component.html',
  styleUrls: ['./current-mission.component.css'],
})
export class CurrentMissionComponent {
  isProfilePopupVisible: boolean = false;
  isRewardDetailsVisible = false;
  isNotificationVisible = false;

  timeLeft = '1 Month';

  tabs: string[] = ['Learning Badges', 'Earning Badges', 'Contribution Badges'];
  subTabs: string[] = ['In Progress', 'Assigned', 'Completed'];
  unlockedBadges: Badge[] = [];
  activeImageIndex = 0;
  imageProgress: { [key: string]: number } = {};
  rows: number = 2;
  cols: number = 2;
  puzzlePieces: PuzzlePiece[] = [];
  pieceWidth = 100;
  pieceHeight = 100;
  gridSize: number = 400;
  puzzleGrid: GridCell[] = [];
  gridStyles: { [key: string]: string } = {};
  selectedImagePath: string = '';
  imagePuzzlePieces: ImagePuzzleData[] = [];
  isPopupVisible = false;

  activeTab = 'learning';
  activeSubTab = 'inProgress';
  currentPage = 1;
  totalPages = 2;

  showPopup: boolean = false;
  selectedTab: string = 'learning';
  selectedStatus: string = 'inProgress';
  totalPieces: number = 0;
  completedPieces: number = 0;
  totalTasks: number = 0;
  completedTasks: number = 0;
  progress: number = 0;
  progressText: string = '0%';

  uid: string = '';
  imageList: string[] = [];
  profileData: ProfileData | null = null;
  user: {
    name: string;
    coins: number;
    badges: number;
    totalBadges: number;
    notificationCount: number;
  } | null = null;

  userProfile: UserProfile | null = null;
  imageVisible: boolean = true;
  badge: any = null;
  activeIndex: number = 0;
  tasks: { [badgeId: number]: { [questId: number]: any[] } } = {};
  upcomingBadges: any[] = [];
  currentMissionBadges: any[] = [];
  inProgressBadges: any[] = [];
  completedQuests: number[] = [];

  currentImageIndex: number = 0;

  selectedMission: string = '';
  completedBadges: any[] = [];
  allBadges: any[] = [];
  isProfileDropdownVisible: boolean = false;
  isLoading: boolean = true;

  constructor(
    private keycloakService: KeycloakService,
    private router: Router,
    private missionStateService: MissionStateService,
    private badgeService: BadgeServiceService,
    private progressService: MissionProgressService,
    private route: ActivatedRoute,
    private authService: AuthService,
    private puzzleStateService: PuzzleStateService,
    private cdr: ChangeDetectorRef
  ) {
    this.updateGridStyles();
  }

  async ngOnInit(): Promise<void> {

    
    this.tasks = {};
    this.loadUserProfile();

    const storedUID = this.authService.getStoredUID();

    if (storedUID) {
      this.uid = storedUID;

      if (this.userProfile?.uid) {
        this.profileData = {
          name: this.userProfile.uname,
          email: this.userProfile.email,
          image: this.userProfile?.image || '/assets/profile_img.png',
          department: this.userProfile?.department || 'N/A',
          project: this.userProfile?.project || 'N/A',
        };
      }

      this.refreshBadges();
      this.fetchBadgeData();
    } else {
      try {
        if (this.userProfile?.uid) {
          this.profileData = {
            name: this.userProfile.uname,
            email: this.userProfile.email,
            image: this.userProfile?.image || '/assets/profile_img.png',
            department: this.userProfile?.department || 'N/A',
            project: this.userProfile?.project || 'N/A',
          };
          this.refreshBadges();
          this.fetchBadgeData();
        } else {
          console.error('❌ UID missing in profile data.');
        }
      } catch (error) {
        console.error('❌ Error in getUser():', error);
      }
    }
    this.restoreProgress();
  }

  loadUserProfile(): void {
    const storedUserProfile = localStorage.getItem('userProfile');
    if (storedUserProfile) {
      this.userProfile = JSON.parse(storedUserProfile);
    }
  }

  fetchBadgeData(): void {
    const splitImages = new Map<string, Set<number>>();

    this.badgeService.getBadgesByUid(this.uid).subscribe({
      next: (response: any) => {
        if (response && Array.isArray(response.data)) {
          this.inProgressBadges = response.data.filter(
            (b: { bstatus: string }) => b.bstatus === 'In Progress'
          );

          this.imageList = this.inProgressBadges.map((b: any) =>
            b.imageurl?.startsWith('http')
              ? b.imageurl
              : `${b.imageurl || 'default.png'}`
          );

          response.data.forEach((badge: any) => {
            const bid = badge.bid;
            const badgeImage = badge.imageurl || '/assets/default.png';

            this.badgeService.getQuestsForBadge(this.uid, bid).subscribe({
              next: (questsResponse: any) => {
                const quests = questsResponse?.data || [];

                if (quests && Array.isArray(quests) && quests.length > 0) {
                  const uniqueQuests = new Set(
                    quests.map((quest: { qid: number }) => quest.qid)
                  );

                  if (!splitImages.has(badgeImage)) {
                    splitImages.set(badgeImage, new Set<number>());
                  }

                  if (!splitImages.get(badgeImage)?.has(bid)) {
                    this.splitImageIntoPieces(
                      badgeImage,
                      uniqueQuests.size,
                      bid
                    );
                    splitImages.get(badgeImage)?.add(bid);
                  }

                  this.fetchTasksForQuests(quests, bid);

                  setTimeout(() => {
                    this.updatePuzzlePieces();
                    const completedQuests =
                      this.puzzleStateService.getPuzzleState();
                    completedQuests.forEach((qid) =>
                      this.updatePuzzleColor(qid)
                    );
                    this.cdr.detectChanges();
                  }, 500);
                  this.isLoading = false;
                } else {
                  this.tasks[bid] = {};
                  setTimeout(() => {
                    this.calculateProgress();
                    this.cdr.detectChanges();
                  }, 500);
                }
              },
              error: (error) => {
                console.error(
                  `❌ Failed to fetch quests for badge ${bid}:`,
                  error
                );
                this.tasks[bid] = {};
                setTimeout(() => {
                  this.calculateProgress();
                  this.cdr.detectChanges();
                }, 500);
              },
            });
          });
        } else {
          console.error('❌ Data is not an array or is missing.');
          setTimeout(() => {
            this.calculateProgress();
            this.cdr.detectChanges();
          }, 500);
        }
      },
      error: (error) => console.error('❌ Error fetching badges:', error),
    });
  }

  fetchTasksForQuests(quests: any[], badgeId: number): void {
    let processedQuests = 0;

    if (quests.length === 0) {
      console.warn(`⚠ No quests provided for badge ID ${badgeId}`);
      this.tasks[badgeId] = {};
      this.calculateProgress();
      return;
    }

    this.tasks[badgeId] = this.tasks[badgeId] || {};

    quests.forEach((quest: any) => {
      const questId = quest.qid;

      const body = {
        uid: this.uid,
        bid: badgeId,
        qid: questId,
      };

      this.badgeService.getTaskDetails(body.uid, body.bid, body.qid).subscribe(
        (response: any) => {
          processedQuests++;

          if (response.data) {
            this.tasks[badgeId][questId] = response.data.map((task: any) => ({
              ...task,
              tstatus: task.tstatus || task.status || 'In Progress',
            }));
            console.log(
              `Tasks fetched for badge ${badgeId}, quest ${questId}:`,
              this.tasks[badgeId][questId]
            );
          } else {
            console.warn(
              `⚠ No tasks returned for badge ${badgeId}, quest ${questId}`
            );
            this.tasks[badgeId][questId] = [];
          }

          if (
            processedQuests === quests.length &&
            badgeId === this.inProgressBadges[this.activeIndex]?.bid
          ) {
            this.calculateProgress();
            this.cdr.detectChanges();
          }
        },
        (error) => {
          processedQuests++;
          console.error(
            `❌ Error fetching tasks for badge ${badgeId}, quest ${questId}:`,
            error
          );
          this.tasks[badgeId][questId] = [];
          if (
            processedQuests === quests.length &&
            badgeId === this.inProgressBadges[this.activeIndex]?.bid
          ) {
            this.calculateProgress();
            this.cdr.detectChanges();
          }
        }
      );
    });
  }

  getProgressbadgecount(bstatus: string): number {
    return this.allBadges.filter(
      (badge) => badge.bstatus?.trim().toLowerCase() === bstatus.toLowerCase()
    ).length;
  }

  getBadgeImageByBadgeId(badgeId: number): string {
    const badge = this.inProgressBadges.find(
      (b: { bid: number }) => b.bid === badgeId
    );
    return badge?.imageurl || '/assets/default.png';
  }

  splitImageIntoPieces(imageSrc: string, totalQuests: number, badgeId: number) {
    let existingPuzzle = this.imagePuzzlePieces.find(
      (puzzle) => puzzle.imageSrc === imageSrc && puzzle.badgeId === badgeId
    );

    if (existingPuzzle) {
      return;
    }

    if (totalQuests <= 0) {
      return;
    }

    this.puzzlePieces = [];

    let rows, cols;
    if (totalQuests === 1) {
      rows = 1;
      cols = 1;
    } else if (totalQuests === 2) {
      rows = 1;
      cols = 2;
    } else if (totalQuests <= 4) {
      rows = 2;
      cols = 2;
    } else if (totalQuests <= 6) {
      rows = 2;
      cols = 3;
    } else if (totalQuests <= 9) {
      rows = 3;
      cols = 3;
    } else {
      rows = Math.ceil(Math.sqrt(totalQuests));
      cols = Math.ceil(totalQuests / rows);
    }

    const gridContainer = document.querySelector(
      '.puzzle-container'
    ) as HTMLElement;
    if (gridContainer) {
      gridContainer.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      gridContainer.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    }

    const pieces: PuzzlePiece[] = [];
    const img = new Image();

    this.badgeService.getQuestsForBadge(this.uid, badgeId).subscribe({
      next: (questsResponse: any) => {
        const quests = questsResponse?.data || [];
        const uniqueQuests = Array.from(
          new Set(quests.map((q: any) => q.qid))
        ).map((qid) => quests.find((q: any) => q.qid === qid));

        img.onload = () => {
          const imgWidth = img.width;
          const imgHeight = img.height;
          const pieceWidth = imgWidth / cols;
          const pieceHeight = imgHeight / rows;

          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              const left = col * pieceWidth;
              const top = row * pieceHeight;
              const canvas = document.createElement('canvas');
              canvas.width = pieceWidth;
              canvas.height = pieceHeight;
              const ctx = canvas.getContext('2d');

              if (ctx) {
                ctx.drawImage(
                  img,
                  left,
                  top,
                  pieceWidth,
                  pieceHeight,
                  0,
                  0,
                  pieceWidth,
                  pieceHeight
                );
                const pieceSrc = canvas.toDataURL();

                const questIndex = row * cols + col;
                const quest =
                  questIndex < uniqueQuests.length
                    ? uniqueQuests[questIndex]
                    : null;

                pieces.push({
                  id: row * cols + col,
                  src: pieceSrc,
                  position: `-${left}px -${top}px`,
                  isPlaced: false,
                  isTransparent: true,
                  qid: quest?.qid,
                  qname: quest?.qname,
                });
              }
            }
          }

          this.imagePuzzlePieces.push({ imageSrc, badgeId, pieces });
          this.updatePuzzlePieces();
          this.cdr.detectChanges();
        };

        img.onerror = (error) => {
          console.error('Error loading image:', error);
        };

        img.src = imageSrc;
      },
      error: (error) => {
        console.error(`❌ Failed to fetch quests for badge ${badgeId}:`, error);
      },
    });
  }

  updatePuzzleColor(qid: number): void {
    const completedQuests = this.puzzleStateService.getPuzzleState();
    const isCompleted = completedQuests.includes(qid);

    let pieceFound = false;

    this.puzzlePieces.forEach((piece) => {
      if (piece.qid === qid) {
        pieceFound = true;
        piece.isTransparent = !isCompleted;
      }
    });

    if (!pieceFound) {
      console.warn(`⚠️ No puzzle piece found with qid ${qid}`);
    }

    this.cdr.detectChanges();
  }

  updatePuzzlePieces() {
    const activeImage = this.imageList[this.activeImageIndex];
    const currentBadgeId = this.inProgressBadges[this.activeIndex]?.bid;

    this.puzzlePieces = [];

    const foundImageData = this.imagePuzzlePieces.find(
      (imageData) =>
        imageData.imageSrc === activeImage &&
        imageData.badgeId === currentBadgeId
    );

    if (foundImageData) {
      const completedQuests = this.puzzleStateService.getPuzzleState();

      this.puzzlePieces = foundImageData.pieces.map((piece: any) => ({
        ...piece,
        isTransparent: piece.qid ? !completedQuests.includes(piece.qid) : true,
      }));

      this.updateGridStyles();
      this.cdr.detectChanges();
    } else {
      console.warn('⚠️ No Image Data Found for Active Badge!');
    }
  }

  loadPuzzleState() {
    this.completedQuests = this.puzzleStateService.getPuzzleState() || [];

    this.puzzlePieces.forEach((piece) => {
      piece.isTransparent = piece.qid
        ? !this.completedQuests.includes(piece.qid)
        : true;
    });

    this.updateGridStyles();
    this.calculateProgress();
  }

  calculateProgress(): void {
    console.log('calculateProgress');
    this.totalTasks = 0;
    this.completedTasks = 0;

    const currentBadgeId = this.inProgressBadges[this.activeIndex]?.bid;

    if (!currentBadgeId || !this.tasks[currentBadgeId]) {
      console.warn(`⚠ No tasks found for badge ID ${currentBadgeId}`);
      this.progress = 0;
      this.updateProgress(this.progress, currentBadgeId);
      return;
    }

    Object.keys(this.tasks[currentBadgeId]).forEach((questId) => {
      const tasksForQuest = this.tasks[currentBadgeId][Number(questId)] || [];
      this.totalTasks += tasksForQuest.length;
      tasksForQuest.forEach((task: any) => {
        console.log(`Task for badge ${currentBadgeId}, quest ${questId}:`, {
          tid: task.tid,
          tstatus: task.tstatus,
          status: task.status,
        });
        if (task.tstatus && task.tstatus.toLowerCase() === 'completed') {
          this.completedTasks++;
        }
      });
    });

    if (this.totalTasks === 0) {
      console.warn(`⚠ No tasks found for badge ID ${currentBadgeId}`);
    }

    this.totalPieces = this.totalTasks;
    this.completedPieces = this.completedTasks;

    this.progress =
      this.totalTasks > 0 ? (this.completedTasks / this.totalTasks) * 100 : 0;

    this.updateProgress(this.progress, currentBadgeId);
  }

  updateProgress(progress: number, badgeId: number): void {
    if (!badgeId) return;

    setTimeout(() => {
      this.progress = Math.min(Math.max(progress, 0), 100);
      this.progressText = `${Math.round(this.progress)}% Completed`; // Use whole number
      localStorage.setItem(
        `progress_${badgeId}`,
        JSON.stringify(this.progress)
      );
      console.log(
        `Progress bar updated to ${this.progressText} for badge ${badgeId}`
      );
      this.cdr.detectChanges();
    }, 0);
  }

  restoreProgress(): void {
    const currentBadgeId = this.inProgressBadges[this.activeIndex]?.bid;
    if (!currentBadgeId) return;

    const savedProgress = localStorage.getItem(`progress_${currentBadgeId}`);
    if (savedProgress) {
      this.updateProgress(JSON.parse(savedProgress), currentBadgeId);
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
      // position: 'absolute',
      width: '160px',
      left: '23%',
      top: '20%',
      opacity: this.puzzleGrid.some((cell) => cell.piece?.isTransparent)
        ? '0.5'
        : '1',
    };
  }

  getImageStyle(image: string) {
    const progress = this.imageProgress[image] || 0;
    return {
      filter: `grayscale(${100 - progress}%)`,
      transition: 'filter 0.5s ease-in-out',
    };
  }

  onResumeClick() {
    const currentBadgeId = Number(this.inProgressBadges[this.activeIndex]?.bid);

    if (!currentBadgeId) {
      console.error('❌ Invalid badge ID');
      return;
    }

    const image = this.getBadgeImageByBadgeId(currentBadgeId);
    localStorage.setItem('unlockedBadgeId', JSON.stringify(currentBadgeId));
    localStorage.setItem('unlockedBadgeImage', JSON.stringify(image));

    this.updateBadgeStatus(currentBadgeId, 'In Progress', () => {
      this.router.navigateByUrl(`home/mission?bid=${currentBadgeId}`);
    });
  }

  updateBadgeStatus(badgeId: number, bstatus: string, callback?: () => void) {
    const body = { uid: this.uid, bid: badgeId, bstatus };

    this.inProgressBadges = this.inProgressBadges.map((badge) =>
      badge.bid === badgeId ? { ...badge, bstatus } : badge
    );

    this.badgeService.updateBadgeStatus(this.uid, badgeId, bstatus).subscribe(
      () => {
        if (bstatus.toLowerCase() === 'completed') {
          this.inProgressBadges = this.inProgressBadges.filter(
            (badge) => badge.bid !== badgeId
          );
          this.loadPuzzleState();
          this.calculateProgress();
        }

        this.refreshBadges();

        if (callback) callback();
      },
      (error) => {
        console.error('❌ Error updating badge status:', error);
      }
    );
  }

  get hasInProgressBadges(): boolean {
    return (
      Array.isArray(this.inProgressBadges) &&
      this.inProgressBadges.some(
        (b) => b.bstatus?.toLowerCase() === 'in progress'
      )
    );
  }

  refreshBadges(): void {
    this.badgeService.getBadgesByUid(this.uid).subscribe(
      (response: any) => {
        if (response && Array.isArray(response.data)) {
          this.inProgressBadges = response.data.filter(
            (badge: any) => badge.bstatus?.toLowerCase() === 'in progress'
          );
          this.allBadges = response.data;
          this.completedBadges = response.data.filter(
            (badge: any) => badge.bstatus?.toLowerCase() === 'completed'
          );

          this.imageList = this.inProgressBadges.map(
            (badge: any) => badge.imageurl || '/assets/default.png'
          );

          if (this.inProgressBadges.length === 0) {
            this.loadPuzzleState();
            this.calculateProgress();
          }

          this.cdr.detectChanges();
        } else {
          console.error('❌ Data is not an array or is missing.');
          this.inProgressBadges = [];
          this.completedBadges = [];
          this.allBadges = [];
        }
      },
      (error) => {
        console.error('❌ Failed to fetch badges:', error);
      }
    );
  }

  closePopup() {
    this.showPopup = false;
  }

  selectTab(tab: string) {
    this.selectedTab = tab;
  }

  selectStatus(status: string) {
    this.selectedStatus = status;
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  onNextClick(): void {
    if (this.inProgressBadges.length === 0) return;

    if (this.activeIndex < this.inProgressBadges.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }

    this.activeImageIndex = this.activeIndex % this.imageList.length;
    this.updatePuzzlePieces();
    this.calculateProgress();
  }

  onBackClick(): void {
    if (this.inProgressBadges.length === 0) return;

    if (this.activeIndex > 0) {
      this.activeIndex--;
    } else {
      this.activeIndex = this.inProgressBadges.length - 1;
    }

    this.activeImageIndex = this.activeIndex % this.imageList.length;
    this.updatePuzzlePieces();
    this.calculateProgress();
  }
}
