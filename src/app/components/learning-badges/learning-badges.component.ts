import {
  Component,
  ViewChild,
  ElementRef,
  OnInit,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';

import { FormsModule } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { MissionProgressService } from '../../services/missionprogress/missionprogress.service';
import { BadgeDetailsPopupComponent } from "../badge-details-popup/badge-details-popup.component";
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
  uid: string;
  uname: string;
  email: string;
  func_role: string;
  org_role: string;
  earnedCoins: number;
  badgeProgress: {
    badgeName: string;
    progress: string;
  }[];
}
@Component({
  selector: 'app-learning-badges',
  standalone: true,
  imports: [CommonModule, FormsModule, LoaderComponent],
  templateUrl: './learning-badges.component.html',
  styleUrls: ['./learning-badges.component.css'],
})
export class LearningBadgesComponent {
  @ViewChild('badgesContainer', { static: true }) badgesContainer!: ElementRef;
  isProfilePopupVisible: boolean = false;
  isEditProfileVisible = false; // State to control the popup visibility

  isProfileDropdownVisible: boolean = false;
  isRewardDetailsVisible: boolean = false;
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
  badge: any[] = []; // ✅ Initialize as an empty array

  activeIndex: number = 0;
  activeImageIndex = 0;
  isPuzzleUnlocked = false;
  upcomingBadges: any[] = [];
  currentMissionBadges: any[] = [];
  filteredBadges: any[] = [];
  unlockedBadgeId: any;
  completedBadges: any[] = []; // Holds only completed badges
  allBadges: any[] = [];
  inProgressBadges: any[] = [];
  latestUid: string = ''; // New variable to store the latest UID

  //new var for myJournwy
  showMedalPopupFlag: boolean = false;
  isPopupActive: boolean = false;
  u_id: string = '';
  selectedBadge: any = null;
  medalQuests: any[] = [];
  hideBadgeDetails(): void {
    if (this.isPopupActive) return;

    // this.badgeDetails = [];
  }
  //varibale for learning badge
  showBadgeDetails: boolean = true;

  isLoading: boolean = true;
  constructor(
    private router: Router,
    private missionStateService: MissionStateService,
    private progressService: MissionProgressService,
    private route: ActivatedRoute,
    private badgeService: BadgeServiceService,

    private cdr: ChangeDetectorRef,
    private authService: AuthService
  ) {}

  private datePipe = inject(DatePipe);

  ngOnInit(): void {
    // this.fetchQuestDetails()
    const storedUID = sessionStorage.getItem('uid'); // ✅ Use `sessionStorage` for persistence

    if (storedUID) {
      this.uid = storedUID;
      this.latestUid = this.uid; // Store the latest UID
      console.log(`✅ UID found in sessionStorage: ${this.uid}`);
      this.refreshBadges();
      this.fetchBadgeData(); // ✅ Refactored to avoid duplication
    } else {
      console.warn('❗ No stored UID found. Fetching profile from API...');

      this.authService.getUser().then((userData) => {
        if (userData) {
          this.userProfile = userData;
          this.uid = this.authService.uid; // ✅ Store UID from AuthService

          if (this.uid) {
            sessionStorage.setItem('uid', this.uid); // ✅ Persist UID in sessionStorage
            this.refreshBadges();
            this.fetchBadgeData();
          } else {
            console.error('❌ UID missing in profile data.');
          }
        } else {
          console.error('❌ Failed to fetch user data from API.');
        }
      });
    }
  }

  fetchQuestDetails(bid: number): void {
    console.log('uid in learning badge is :', this.uid);

    this.badgeService.getQuestsForBadge(this.uid, bid).subscribe(
      (questResponse) => {
        if (questResponse && questResponse.length > 0) {
          this.medalQuests = questResponse.map((quest: any) => ({
            title: quest.qname,
            startDate: quest.startDate,
            completedDate: quest.completedDate,
            timeTaken: this.calculateTimeTaken(
              quest.startDate,
              quest.completedDate
            ),
            reward: quest.reward || 0,
          }));
        } else {
          // console.warn(`❗ No quests found for badge ID: ${bid}`);
          this.medalQuests = [];
        }

        this.showMedalPopupFlag = true; // ✅ Open popup only after data is ready
        this.cdr.detectChanges(); // ✅ Ensures UI updates
      },
      (error) => {
        console.error('❌ Error fetching quests:', error);
      }
    );
  }
  calculateTimeTaken(startDate: string, completedDate: string): string {
    if (!startDate || !completedDate) return 'N/A';

    const start = new Date(startDate);
    const end = new Date(completedDate);
    const diffInDays = Math.floor(
      (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    );

    return diffInDays > 0 ? `${diffInDays} days` : 'Less than a day';
  }

  fetchBadgeData(): void {
    const splitImages = new Map<string, Set<number>>();

    if (this.uid) {
      this.badgeService.getBadgesByUid(this.uid).subscribe((response: any) => {
        if (response && Array.isArray(response.data)) {
          this.completedBadges = response.data.filter(
            (b: { bstatus: string }) => b.bstatus === 'Completed'
          );

          this.imageList = this.completedBadges.map((b: any) =>
            b.imageurl?.startsWith('http')
              ? b.imageurl
              : `${b.imageurl || 'default.png'}`
          );

          response.data.forEach((badge: any) => {
            const bid = badge.bid;
            const badgeImage = badge.imageurl || '/assets/default.png';

            this.badgeService
              .getQuestsForBadge(this.uid, bid)
              .subscribe((questsResponse: any) => {
                const quests = questsResponse?.data || [];

                if (quests && Array.isArray(quests) && quests.length > 0) {
                  this.isLoading = false;

                  const uniqueQuests = new Set(
                    quests.map((quest: { qid: number }) => quest.qid)
                  );

                  if (!splitImages.has(badgeImage)) {
                    splitImages.set(badgeImage, new Set<number>());
                  }

                  if (!splitImages.get(badgeImage)?.has(bid)) {
                    console.log(
                      `🔹 Total Unique Quests for Badge ${bid}: ${uniqueQuests.size}`
                    );
                    this.splitImageIntoPieces(
                      badgeImage,
                      uniqueQuests.size,
                      bid
                    );
                    splitImages.get(badgeImage)?.add(bid);

                      
                  } else {
                    console.log(
                      `Image for badge ${bid} has already been split. Skipping.`
                    );
                  }

                } else {
                  console.log(
                    `No quests found for badge ${bid}, skipping image split.`
                  );
                }
              });
          });
        } else {
          console.error('❌ Data is not an array or is missing.');
        }
      });
    } else {
      console.error('❌ UID is missing. Unable to fetch badges.');
    }
  }

  // Function to fetch the correct image for a specific badgeId
  getBadgeImageByBadgeId(badgeId: number): string {
    const badge = this.completedBadges.find(
      (b: { bid: number }) => b.bid === badgeId
    );
    return badge?.imageurl || '/assets/default.png';
  }
  refreshBadges() {
    this.badgeService.getBadgesByUid(this.uid).subscribe((response: any) => {
      console.log('🔹 API Response:', response); // ✅ Log API response

      if (response && Array.isArray(response.data)) {
        this.allBadges = response.data;
        console.log('🔹 Raw Badges Data:', response.data); // ✅ Log before filtering

        // ✅ Filter only completed badges
        this.completedBadges = response.data
          .filter(
            (badge: { bstatus: string }) =>
              badge.bstatus?.trim().toLowerCase() === 'completed'
          )
          .map((badge: any) => ({
            ...badge,
            completedAt:
              this.datePipe.transform(badge.unlocked_at, 'dd MMM yyyy') ||
              'N/A',
            btype: badge.btype?.trim().toLowerCase() || 'unknown', // Add this line to ensure `btype` is included
          }));

        // ✅ Only use completed badge images
        this.imageList = this.completedBadges.map(
          (badge: any) => badge.imageurl || '/assets/default.png'
        );

        console.log('✅ Completed Badges:', this.completedBadges); // ✅ Log filtered badges
        console.log('✅ Filtered Image List:', this.imageList); // ✅ Log filtered images

        // ✅ Reset active index to 0 to avoid empty UI issues
        this.activeIndex = this.completedBadges.length > 0 ? 0 : -1;
        this.activeImageIndex = 0;
      } else {
        console.error('❌ Data is not an array or is missing.');
        this.completedBadges = []; // ✅ Ensure completedBadges is empty when no data is found
        this.imageList = []; // ✅ Clear images
      }
    });
  }

  navigateToJourney(badgeId: any): void {
    // writing the logic for opening the modal
this.router.navigateByUrl(`home/completed-mission?bid=${badgeId}`);
    this.isPopupActive = true;
  }

  splitImageIntoPieces(imageSrc: string, totalQuests: number, badgeId: number) {
    let existingPuzzle = this.imagePuzzlePieces.find(
      (puzzle) => puzzle.imageSrc === imageSrc && puzzle.badgeId === badgeId
    );

    if (existingPuzzle) {
      console.log(
        `Puzzle already exists for badge ${badgeId} with image ${imageSrc}. Skipping split...`
      );
      return;
    }

    // If there are no quests, don't generate puzzle pieces
    if (totalQuests <= 0) {
      console.log(
        `No quests available for badge ${badgeId}, skipping puzzle split.`
      );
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
    const currentBadgeId = this.completedBadges[this.activeIndex]?.bid;

    this.puzzlePieces = [];

    const foundImageData = this.imagePuzzlePieces.find(
      (imageData) =>
        imageData.imageSrc === activeImage &&
        imageData.badgeId === currentBadgeId
    );

    if (foundImageData) {
      this.puzzlePieces = foundImageData.pieces.map((piece: any) => ({
        ...piece,
        isTransparent: !piece.isPlaced,
      }));

      this.updateGridStyles();
      this.cdr.detectChanges();
    } else {
      console.warn('⚠️ No Image Data Found for Active Badge!');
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
      
    };
  }

  close() {
    this.showPopup = false;
  }

  onClosePopup() {
    this.showPopup = false;
  }

  getPuzzlePiecesForActiveImage() {
    const activeImage = this.imagePuzzlePieces[this.activeImageIndex];

    return activeImage
      ? {
          pieces: activeImage.pieces || [],
          badgeId: activeImage.badgeId || 0,
          imageSrc: activeImage.imageSrc || '',
        }
      : {
          pieces: [],
          badgeId: 0,
          imageSrc: '',
        };
  }

  onNextClick() {
    if (this.completedBadges.length === 0) return; // ✅ Prevent clicking when no badges exist

    if (this.activeImageIndex < this.completedBadges.length - 1) {
      this.activeImageIndex++;
    } else {
      this.activeImageIndex = 0; // Loop back to the first image
    }

    // ✅ Ensure activeIndex updates correctly
    this.activeIndex = this.activeImageIndex;

    // Update puzzle pieces for the new image
    this.updatePuzzlePieces();
  }

  // Handle back image click
  onBackClick() {
    if (this.completedBadges.length === 0) return; // ✅ Prevent clicking when no badges exist

    if (this.activeImageIndex > 0) {
      this.activeImageIndex--;
    } else {
      this.activeImageIndex = this.completedBadges.length - 1; // Loop back to the last image
    }

    // ✅ Ensure activeIndex updates correctly
    this.activeIndex = this.activeImageIndex;

    this.updatePuzzlePieces();
  }

  getImageStyle(image: string) {
    const progress = this.imageProgress[image] || 0;
    return {
      filter: `grayscale(${100 - progress}%)`, // ✅ Show partial color
      transition: 'filter 0.5s ease-in-out', // ✅ Smooth effect
    };
  }
  applyFilter(event: Event) {
    const selectedFilter = (event.target as HTMLSelectElement).value;
    console.log('Selected Filter:', selectedFilter);

    // Logic to filter based on selection
    if (selectedFilter === 'learning badges') {
      // Apply learning filter logic
      this.showBadgeDetails = true;
    } else if (selectedFilter === 'earning badges') {
      // Apply earning filter logic
      this.showBadgeDetails = false;
    } else if (selectedFilter === 'contribution badges') {
      // Apply contribution filter logic
      this.showBadgeDetails = false;
    } else {
      // Show all items
    }
  }
}
