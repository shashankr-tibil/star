import { ChangeDetectorRef, Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { MissionButtonGroupComponent } from '../mission-button-group/mission-button-group.component';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { LearningBadgesComponent } from '../learning-badges/learning-badges.component';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { ProfileViewComponent } from '../profile-view/profile-view.component';
import { AuthService } from '../../../auth/auth.service';
import { CoinsDisplayComponent } from '../coins-display/coins-display.component';
import { SmileyMeterComponent } from '../smiley-meter/smiley-meter.component';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { environment } from '../../../environments/environment';
import { BadegsComponentComponent } from '../badegs-component/badegs-component.component';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { LoaderComponent } from "../../loader/loader.component";
interface PuzzlePiece {
  id: number;
  src: string;
  position: string;
  isPlaced: boolean;
  isTransparent: boolean;
}

interface GridCell {
  piece: PuzzlePiece | null; // piece can be null if no piece is placed in the grid cell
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
  badgeId: number; // Add badgeId to uniquely identify different puzzles
  imageSrc: string;
  pieces: PuzzlePiece[];
}

@Component({
  selector: 'app-upcoming-mission',
  standalone: true,
  imports: [
    CommonModule, // Provides essential Angular features for templates
    MatIconModule,
    LoaderComponent
],
  templateUrl: './upcoming-mission.component.html',
  styleUrl: './upcoming-mission.component.css',
})
export class UpcomingMissionComponent {
  isProfilePopupVisible: boolean = false;
  isProfileDropdownVisible: boolean = false;
  isRewardDetailsVisible = false;
  isNotificationVisible = false;
  timeLeft = '1 Month';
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
  showPopup: boolean = false;
  showPopup1: boolean = false;
  selectedPopupType: string | null = null;
  imagePuzzlePieces: any[] = [];
  puzzlePieces: any[] = [];
  pieceWidth = 100; // Width of each puzzle piece
  pieceHeight = 100;
  gridSize: number = 400;
  puzzleGrid: GridCell[] = [];
  gridStyles: { [key: string]: string } = {};
  imageProgress: { [key: string]: number } = {};
  rows: number = 4;
  cols: number = 4;
  selectedImagePath: string = '';
  uid: string = ''; // Define uid as a string (or another appropriate type)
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
  imageVisible: boolean = true;
  imageList: any[] = [];
  badge: any = null;
  activeIndex: number = 0;
  activeImageIndex = 0;
  isPuzzleUnlocked = false;
  upcomingBadges: any[] = [];
  currentMissionBadges: any[] = [];
  filteredBadges: any[] = [];
  unlockedBadgeId: any;
  completedBadges: any[] = [];
  allBadges: any[] = [];
  isLoading: boolean =true;
  constructor(
    private keycloakService: KeycloakService,
    private router: Router,
    private missionStateService: MissionStateService,
    private badgeService: BadgeServiceService,
    private progressService: MissionProgressService,
    private route: ActivatedRoute,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit(): Promise<void> {
    // this.loadUserProfile();  //  Ensures `this.userProfile` is loaded immediately

    const storedUID = sessionStorage.getItem('uid');

    if (storedUID) {
      this.uid = storedUID;

      if (this.userProfile?.uid) {
        this.profileData = {
          name: this.userProfile.uname,
          email: this.userProfile.email,
          image: this.userProfile?.image || 'assets/profile_img.png',
          department: this.userProfile?.department || 'N/A',
          project: this.userProfile?.project || 'N/A',
        };
      }

      this.refreshBadges();
    } else {
      console.warn('❗ No stored UID found. Fetching from API...');

      try {
        const userData = await this.authService.getUser();

        if (userData) {
          this.userProfile = userData;
          this.uid = this.authService.uid;

          if (this.uid) {
            sessionStorage.setItem('uid', this.uid);

            if (this.userProfile?.uid) {
              this.profileData = {
                name: this.userProfile.uname,
                email: this.userProfile.email,
                image: this.userProfile?.image || 'assets/profile_img.png',
                department: this.userProfile?.department || 'N/A',
                project: this.userProfile?.project || 'N/A',
              };
            }

            this.refreshBadges();
          } else {
            console.error('❌ UID missing in profile data.');
          }
        } else {
          console.error('❌ Failed to fetch user data from API.');
        }
      } catch (error) {
        console.error('❌ Error in getUser():', error);
      }
    }
  }

  loadUserProfile(): void {
    // Load from localStorage to minimize API calls
    const storedUserProfile = localStorage.getItem('userProfile');

    if (storedUserProfile) {
      this.userProfile = JSON.parse(storedUserProfile);
    }
  }

  getBadgeImageByBadgeId(badgeId: number): string {
    const badge = this.badge.find((b: { bid: number }) => b.bid === badgeId);
    return badge?.imageurl || '/assets/default.png';
  }

  splitImageIntoPieces(imageSrc: string, totalQuests: number, badgeId: number) {
    let existingPuzzle = this.imagePuzzlePieces.find(
      (puzzle) => puzzle.imageSrc === imageSrc && puzzle.badgeId === badgeId
    );

    if (existingPuzzle) {
      return;
    }

    // If there are no quests, don't generate puzzle pieces
    if (totalQuests <= 0) {
      return;
    }

    this.puzzlePieces = [];

    // Better grid logic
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
      rows = Math.ceil(Math.sqrt(totalQuests)); // Default calculation for larger grids
      cols = Math.ceil(totalQuests / rows);
    }

    // Dynamically update the grid layout CSS
    const gridContainer = document.querySelector(
      '.puzzle-container'
    ) as HTMLElement;
    if (gridContainer) {
      gridContainer.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      gridContainer.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    }

    const pieces: PuzzlePiece[] = [];
    const img = new Image();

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

            pieces.push({
              id: row * cols + col,
              src: pieceSrc,
              position: `-${left}px -${top}px`,
              isPlaced: false,
              isTransparent: true,
            });
          }
        }
      }

      this.imagePuzzlePieces.push({ imageSrc, badgeId, pieces });
      this.updatePuzzlePieces();
    };

    img.onerror = (error) => {
      console.error('Error loading image:', error);
    };

    img.src = imageSrc;
  }

  updatePuzzlePieces() {
    const activeImage = this.imageList[this.activeImageIndex];
    const currentBadgeId = this.badge[this.activeIndex]?.bid; // Get current badge's ID

    // Clear puzzle pieces before updating
    this.puzzlePieces = [];

    // Find puzzle data matching both image and badge ID
    const foundImageData = this.imagePuzzlePieces.find(
      (imageData) =>
        imageData.imageSrc === activeImage &&
        imageData.badgeId === currentBadgeId // Include badgeId in the search
    );

    if (foundImageData) {
      this.puzzlePieces = foundImageData.pieces;

      this.updateGridStyles();
    } else {
    }
  }

  getUpcomingBadgeCount(bstatus: string): number {
    console.log(this.allBadges);
    return this.allBadges.filter(
      (badge) => badge.bstatus?.trim().toLowerCase() === bstatus.toLowerCase()
    ).length;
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
      width: '50%',
      left: '26%',
      top: '8%',
      opacity: this.puzzlePieces.some((piece) => piece.isTransparent)
        ? '0.5'
        : '1',
    };
  }

  getImageStyle(image: string) {
    const progress = this.imageProgress[image] || 0;
    const hasPuzzlePieces = this.puzzlePieces && this.puzzlePieces.length > 0;

    return {
      filter: hasPuzzlePieces ? 'opacity(0)' : `grayscale(${100 - progress}%)`,
      transition: 'filter 0.5s ease-in-out',
    };
  }

  getPuzzlePiecesForActiveImage() {
    return this.puzzlePieces; // or a filtered list based on active badge
  }

  unlockBadge(id: string) {
    this.badgeService.unlockBadge(id);
  }

  onMissionChange(mission: string) {
    this.selectedMission = mission; // Handle the selected mission string
  }

  resumeMission(badge: any): void {
    console.log(`Resuming mission for badge: ${badge.name}`);
  }

  selectTab(tab: string) {
    this.selectedTab = tab;
  }

  selectStatus(status: string) {
    this.selectedStatus = status;
  }

  goToPage(page: number) {
    if (page > 0 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  switchSubTab(subTab: string) {
    this.activeSubTab = subTab;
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

  showUnlockPopup = false;

  unlockPopup() {
    this.showUnlockPopup = true;
  }

  closeUnlockPopup() {
    this.showUnlockPopup = false;
  }

  // In your component where unlock button exists
  unlock() {
    const currentBadgeId = this.badge.find(
      (b: { bid: any }) =>
        b.bid === JSON.parse(localStorage.getItem('unlockedBadgeId') || 'null')
    )?.bid;

    if (!currentBadgeId) {
      console.error('Invalid badge ID');
      return;
    }

    this.isPuzzleUnlocked = false;
    const image = this.getBadgeImageByBadgeId(currentBadgeId);
    localStorage.setItem('unlockedBadgeId', JSON.stringify(currentBadgeId));
    localStorage.setItem('unlockedBadgeImage', JSON.stringify(image));

    this.badgeService
      .updateBadgeStatus(this.uid, currentBadgeId, 'In Progress')
      .subscribe(
        (response) => {
          if (response.code === 2000) {
            // ✅ Refresh the lists after status update
            this.refreshUpcomingBadges();
            this.refreshCurrentMissionBadges();
            this.refreshBadges();

            // ✅ Navigate after updating status
            //  this.router.navigateByUrl(`/mission?bid=${currentBadgeId}`);
            this.showUnlockPopup = false;
          } else {
            console.error('Failed to update badge status:', response.message);
          }
        },
        (error) => {
          console.error('Error updating badge status:', error);
        }
      );
  }

  get unlockedBadge() {
    const unlockedId = JSON.parse(
      localStorage.getItem('unlockedBadgeId') || 'null'
    );
    return (
      this.filteredBadges.find((b) => b.bid === unlockedId) ||
      this.filteredBadges[0]
    );
  }

  refreshUpcomingBadges() {
    this.badgeService.getBadgesByUid(this.uid).subscribe((response: any) => {
      const badges = response?.data || [];

      console.log('data coming from from upmcomin but badge data : ', badges);
      // ✅ Filter only assigned badges (i.e., upcoming)
      this.upcomingBadges = badges.filter(
        (badge: { bstatus: string }) => badge.bstatus === 'Assigned'
      );

      if (this.upcomingBadges.length > 0) {
        // ✅ Get the first badge ID from the updated list
        const firstBadgeId = this.upcomingBadges[0].bid;
        const firstBadgeImage = this.getBadgeImageByBadgeId(firstBadgeId);

        // ✅ Store in localStorage for consistency
        localStorage.setItem('unlockedBadgeId', JSON.stringify(firstBadgeId));
        localStorage.setItem(
          'unlockedBadgeImage',
          JSON.stringify(firstBadgeImage)
        );
      } else {
        localStorage.removeItem('unlockedBadgeId');
        localStorage.removeItem('unlockedBadgeImage');
      }

      // ✅ Update the filtered list
      this.filteredBadges = [...this.upcomingBadges];

      this.cdr.detectChanges(); // ✅ Force UI refresh
    });
  }

  refreshCurrentMissionBadges() {
    this.badgeService.getBadgesByUid(this.uid).subscribe((response: any) => {
      const badges = response?.data || []; // Extract 'data' array safely
      this.currentMissionBadges = badges.filter(
        (badge: { bstatus: string }) => badge.bstatus === 'In Progress'
      );
    });
  }

  updateBadgeStatus(
    uid: string,
    data: { badgeId: number; status: string },
    p0: string
  ) {
    const requestBody = {
      bid: data.badgeId, // ✅ Matches Postman and backend expectations
      bstatus: data.status,
    };

    // Call the API to update the badge status
    this.badgeService
      .updateBadgeStatus(uid, data.badgeId, data.status)
      .subscribe(
        // ✅ Pass as separate arguments

        (response: any) => {
          if (response.code === 200) {
            this.refreshBadges(); // Refresh badges after status update
          } else {
            console.error('Failed to update badge status:', response.message);
          }
        },
        (error) => {
          console.error('Error updating badge status:', error);
        }
      );
  }

  refreshBadges(callback?: () => void): void {
    if (this.uid) {
      const previouslyUnlockedBadgeId = JSON.parse(
        localStorage.getItem('unlockedBadgeId') || 'null'
      );

      this.badgeService.getBadgesByUid(this.uid).subscribe((response: any) => {
        if (response && Array.isArray(response.data)) {
            this.isLoading=false;
          this.badge = response.data;
          this.allBadges = response.data;
          // ✅ Filter assigned badges
          this.filteredBadges = this.badge.filter(
            (b: any) => b.bstatus === 'Assigned'
          );

          // ✅ Filter completed badges (NEW LOGIC)
          this.completedBadges = this.badge.filter(
            (b: any) => b.bstatus === 'Completed'
          );

          //  Determine the new `activeIndex`
          if (this.filteredBadges.length > 0) {
            const nextBadgeIndex = this.filteredBadges.findIndex(
              (b: any) => b.bid === previouslyUnlockedBadgeId
            );

            this.activeIndex = nextBadgeIndex !== -1 ? nextBadgeIndex : 0; // Default to the first assigned badge if the unlocked badge is missing

            const firstBadgeId = this.filteredBadges[this.activeIndex].bid;
            const firstBadgeImage = this.getBadgeImageByBadgeId(firstBadgeId);

            localStorage.setItem(
              'unlockedBadgeId',
              JSON.stringify(firstBadgeId)
            );
            localStorage.setItem(
              'unlockedBadgeImage',
              JSON.stringify(firstBadgeImage)
            );
          // Set loading to false after fetching badges
          } else {
            localStorage.removeItem('unlockedBadgeId');
            localStorage.removeItem('unlockedBadgeImage');
          }

          this.cdr.detectChanges(); // ✅ Force UI refresh
          if (callback) callback(); // Trigger callback after badge refresh
        } else {
          console.error('❌ Data is not an array or is missing.');
        }
      });
    } else {
      console.error('❌ UID is missing. Unable to fetch badges.');
    }
  }
  showLearningBadges() {
    this.isRewardDetailsVisible = true;
  }
  onNextClick(): void {
    if (this.filteredBadges.length === 0) {
      console.warn('⚠ No assigned badges to navigate.');
      return;
    }

    let nextIndex = this.activeIndex;
    let count = 0; // Prevent infinite loops

    do {
      nextIndex = (nextIndex + 1) % this.filteredBadges.length;
      count++;
    } while (
      this.filteredBadges[nextIndex]?.bstatus !== 'Assigned' &&
      count < this.filteredBadges.length
    );

    if (this.filteredBadges[nextIndex]?.bstatus === 'Assigned') {
      this.activeIndex = nextIndex;

      // ✅ Update `localStorage` to reflect new `unlockedBadge`
      const newUnlockedBadgeId = this.filteredBadges[this.activeIndex].bid;
      localStorage.setItem(
        'unlockedBadgeId',
        JSON.stringify(newUnlockedBadgeId)
      );
    }

    this.activeImageIndex = this.activeIndex % this.imageList.length;

    this.updatePuzzlePieces();

    this.cdr.detectChanges(); // ✅ Force UI refresh
  }

  onBackClick(): void {
    if (this.filteredBadges.length === 0) {
      console.warn('⚠ No assigned badges to navigate.');
      return;
    }

    let prevIndex = this.activeIndex;
    let count = 0; // Prevent infinite loops

    do {
      prevIndex =
        (prevIndex - 1 + this.filteredBadges.length) %
        this.filteredBadges.length;
      count++;
    } while (
      this.filteredBadges[prevIndex]?.bstatus !== 'Assigned' &&
      count < this.filteredBadges.length
    );

    if (this.filteredBadges[prevIndex]?.bstatus === 'Assigned') {
      this.activeIndex = prevIndex;

      // ✅ Update `localStorage` for new `unlockedBadge`
      const newUnlockedBadgeId = this.filteredBadges[this.activeIndex].bid;
      localStorage.setItem(
        'unlockedBadgeId',
        JSON.stringify(newUnlockedBadgeId)
      );
    }

    this.activeImageIndex = this.activeIndex % this.imageList.length;

    this.updatePuzzlePieces();

    this.cdr.detectChanges(); // ✅ Force UI refresh
  }
}
