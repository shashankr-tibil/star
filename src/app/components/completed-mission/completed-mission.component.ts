import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { LoaderComponent } from "../../loader/loader.component";
import { BadgeDetailsPopupComponent } from '../badge-details-popup/badge-details-popup.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PopupService } from '../../popup.service';


interface PuzzlePiece {
  status: string;
  qname: string;
  qid: number;
  id: number;
  src: string;
  position: string;
  isPlaced: boolean;
  isTransparent: boolean;
}

interface Task {
  tname: string;
  tstatus: string;
  coins: number;
}

@Component({
  selector: 'app-completed-mission',
  standalone: true,
  imports: [LoaderComponent, CommonModule, MatIconModule, BadgeDetailsPopupComponent],
  templateUrl: './completed-mission.component.html',
  styleUrls: ['./completed-mission.component.css']
})
export class CompletedMissionComponent implements OnInit {
  totalNumberOfTasks: number = 0;
  showPopup1: boolean = false;
  puzzlePieces: PuzzlePiece[] = [];
  gridStyles: { [key: string]: string } = {};
  uid: string = '';
  badgeId: string = '';
  badge: any = null;
  imagePuzzlePieces: any[] = [];
  tasks: { [key: number]: any[] } = {};
  tasksToShow: any[] = [];
  topics: Task[] = [];
  selectedQuestName: string = '';
  questsMap: any = {};
  isLoading: boolean = true;
  TaskcompletedDate : string='';
  QuestcompletedDate : string='';
  medalQuests: any[] = [];
  isPopupActive: boolean = false;
  currentBadgeData: any = null;
  hoveredItem: any | null = null;
  popupX: number = 0;
  popupY: number = 0;
  completed_mission: string = "completed-mission";
  certificateImage:string='';
  showCertificatePopUp:boolean=false;
  base64Data:string='';
  title:string=''
  imageStatus:boolean=false;
  

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private badgeService: BadgeServiceService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private popupService:PopupService

  ) {
    this.updateGridStyles();
  }

  // Lifecycle hook: Gets the UID from session storage; 
  // if not found, calls getUser() from AuthService to fetch and store it.
  ngOnInit(): void {
    this.questsMap = {};

    const storedUID = sessionStorage.getItem('uid');

    if (storedUID) {
      this.uid = storedUID;
      this.isLoading =false;
      this.initDataFetch();
    } else {
      
      this.authService.getUser().then((userData) => {
        if (userData?.uid) {
          this.uid = userData.uid;
          sessionStorage.setItem('uid', this.uid);
          this.isLoading = false;
          this.initDataFetch();
        }
        else{
          this.isLoading=true;
        }
      });
    }
  }

  // Gets badge ID from query parameters and calls fetchCompletedBadgeData().
  initDataFetch(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.badgeId = params.get('bid') || '';

      if (!this.badgeId) {
        console.error('Badge ID is missing from query params');
        this.isLoading = true;
        return;
      }

      this.fetchCompletedBadgeData();
    });
  }

  // Fetches badges by UID from the service using BadgeService.
  // Filters completed badges, finds the one with the matching badgeId,
  // and calls fetchQuestsForBadge() for that specific completed badge.
  fetchCompletedBadgeData(): void {
    this.badgeService.getBadgesByUid(this.uid).subscribe(
      (response: any) => {
        const completedBadges = response.data?.filter(
          (badge: any) => badge.bstatus === 'Completed') || [];
        const completedBadge = completedBadges.find(
          (b: any) => b.bid === Number(this.badgeId)
        );

        if (!completedBadge) {
          console.error('No completed badge found for ID:', this.badgeId);
          this.isLoading = true;
          this.popupService.show('Something went wrong. Please reload the page!', 'error',3000);
        }else{

        this.badge = [completedBadge];
        this.currentBadgeData = completedBadge;

        // completed date for quests
        this.QuestcompletedDate = completedBadge.unlocked_at;

        this.fetchQuestsForBadge(completedBadge);
      }
      },
      (error) => {
        console.error('Error fetching badges:', error);
        this.isLoading = true;
        
      }
    );
  }

  // Fetches quests associated with a badge.
  // 1. splitImageIntoPieces() – to visually represent quests as puzzle pieces.
  // 2. fetchTasksForQuests() – to get tasks for each quest.
  // 3. fetchQuestDetailsForPopup() – to prepare data for the info popup.
  fetchQuestsForBadge(badge: any): void {
    this.badgeService.getQuestsForBadge(this.uid, badge.bid).subscribe(
      (questsResponse: any) => {
        const quests = questsResponse?.data || [];

        if (quests.length > 0) {
          quests.forEach((quest:any) => (this.questsMap[quest.qid] = quest.qname));   
          const badgeImage = badge.imageurl || '/assets/default.png';
          this.splitImageIntoPieces(
            badgeImage,
            quests.length,
            badge.bid,
            quests
          );

          this.fetchTasksForQuests(quests);
          this.fetchQuestDetailsForPopup(badge.bid);
        } else {
          this.isLoading = true;
        }
      },
      (error) => {
        console.error('Error fetching quests:', error);
        this.isLoading = true;
        this.popupService.show('Something went wrong. Please reload the page!', 'error',3000);
      }
    );
  }

  // Fetches all task details for each quest of a badge.
  // Filters completed tasks and stores them in the tasks object.
  fetchTasksForQuests(quests: any[]): void {
    if (quests.length === 0) {
      this.isLoading = true;
      return;
    }
    quests.forEach((quest: any) => {
      const questId = quest.qid;
      this.badgeService.getTaskDetails(this.uid, Number(this.badgeId), questId).subscribe(
        (response: any) => {
          if (response.data) {
            this.tasks[questId] = response.data.filter(
              (task: any) => task.tstatus === 'Completed' || task.status === 'Completed'
            );  
            
            
          } else {
            this.tasks[questId] = [];
          }
        },
        (error) => {
          console.error('Error fetching tasks for quest:', questId, error);
            this.isLoading = true;
            this.popupService.show('Something went wrong. Please reload the page!', 'error',3000);
        }
      );
    });
  }

  // Fetches detailed quest information to display in the info popup.
  fetchQuestDetailsForPopup(badgeId: number): void {
    this.badgeService.getQuestsForBadge(this.uid, badgeId).subscribe(
      (questResponse) => {

        if (questResponse && questResponse.length > 0) {
          this.medalQuests = questResponse.map((quest: any) => ({
            title: quest.qname,
            startDate: quest.startDate,
            completedDate: quest.completedDate,
            reward: quest.reward || 0,
          }));
        } else {
          this.medalQuests = [];
        }
        this.cdr.detectChanges();
      },
      (error) => {
        console.error('Error fetching quest details:', error);
        this.popupService.show('Something went wrong. Please reload the page!', 'error',3000);
      }
    );
  }







  // Splits a badge image into smaller pieces (puzzle format),
  // one per quest, based on the number of quests completed.
  splitImageIntoPieces(
    imageSrc: string,
    totalQuests: number,
    badgeId: number,
    quests: any[]
  ) {
    const existingPuzzle = this.imagePuzzlePieces.find(
      (puzzle) => puzzle.imageSrc === imageSrc && puzzle.badgeId === badgeId
    );

    if (existingPuzzle || totalQuests <= 0) {
      return;
    }

    this.puzzlePieces = [];

    const { rows, cols } = this.calculateOptimalGrid(totalQuests);
    this.updateGridStylesForPuzzle(rows, cols);

    const pieces: PuzzlePiece[] = [];
    const img = new Image();

    img.onload = () => {
      const imgWidth = img.width;
      const imgHeight = img.height;

      let pieceWidth, pieceHeight;

      if (rows === 1 && cols > 3) {
        pieceWidth = imgWidth / cols;
        pieceHeight = imgHeight;
      } else {
        pieceWidth = imgWidth / cols;
        pieceHeight = imgHeight / rows;
      }

      let pieceIndex = 0;

      if (rows === 1 && cols > 3) {
        for (let col = 0; col < cols; col++) {
          const canvas = this.createPuzzlePiece(img, col * pieceWidth, 0, pieceWidth, pieceHeight);
          if (canvas) {
            pieces.push({
              id: pieceIndex,
              src: canvas.toDataURL(),
              position: `-${col * pieceWidth}px -0px`,
              isPlaced: false,
              isTransparent: false,
              qid: quests[pieceIndex]?.qid || 0,
              qname: quests[pieceIndex]?.qname || '',
              status: 'Completed',
            });
            pieceIndex++;
          }
        }
      } else {
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            if (pieceIndex >= totalQuests) break;

            const canvas = this.createPuzzlePiece(
              img,
              col * pieceWidth,
              row * pieceHeight,
              pieceWidth,
              pieceHeight
            );

            if (canvas) {
              pieces.push({
                id: pieceIndex,
                src: canvas.toDataURL(),
                position: `-${col * pieceWidth}px -${row * pieceHeight}px`,
                isPlaced: false,
                isTransparent: false,
                qid: quests[pieceIndex]?.qid || 0,
                qname: quests[pieceIndex]?.qname || '',
                status: 'Completed',
              });
              pieceIndex++;
            }
          }
          if (pieceIndex >= totalQuests) break;
        }
      }

      this.imagePuzzlePieces.push({ imageSrc, badgeId, pieces });
      this.updatePuzzlePieces(badgeId, imageSrc);

      setTimeout(() => {
        this.updateGridStylesForPuzzle(rows, cols);
      }, 100);
    };

    img.onerror = (error) => {
      console.error('Error loading image:', error);
    };
    img.src = imageSrc;
  }

  // Creates a single puzzle piece using a canvas element.
  createPuzzlePiece(
    img: HTMLImageElement,
    left: number,
    top: number,
    width: number,
    height: number
  ): HTMLCanvasElement | null {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, left, top, width, height, 0, 0, width, height);
      return canvas;
    }
    return null;
  }

  // Determines the optimal grid layout (rows and columns)
  // for displaying the puzzle pieces evenly.
  calculateOptimalGrid(pieceCount: number): { rows: number, cols: number } {
    if (pieceCount <= 0) return { rows: 1, cols: 1 };

    if (this.isPrimeNumber(pieceCount) && pieceCount > 3) {
      return { rows: 1, cols: pieceCount };
    }

    let bestRows = 1;
    let bestCols = pieceCount;
    let bestScore = Number.MAX_SAFE_INTEGER;

    for (let rows = 1; rows <= pieceCount; rows++) {
      const cols = Math.ceil(pieceCount / rows);
      const totalCells = rows * cols;
      const emptyCells = totalCells - pieceCount;
      const aspectRatio = Math.max(rows, cols) / Math.min(rows, cols);
      const score = emptyCells * 100 + aspectRatio;

      if (score < bestScore) {
        bestScore = score;
        bestRows = rows;
        bestCols = cols;
      }
    }

    return { rows: bestRows, cols: bestCols };
  }

  // Utility function to check if a number is prime.
  isPrimeNumber(num: number): boolean {
    if (num <= 1) return false;
    if (num <= 3) return true;
    if (num % 2 === 0 || num % 3 === 0) return false;

    for (let i = 5; i * i <= num; i += 6) {
      if (num % i === 0 || num % (i + 2) === 0) return false;
    }
    return true;
  }

  // Updates grid CSS styles dynamically for puzzle layout.
  updateGridStylesForPuzzle(rows: number, cols: number): void {
    this.gridStyles = {
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gridTemplateRows: `repeat(${rows}, 1fr)`,
      placeItems: 'center',
      boxSizing: 'border-box'
    };

    this.cdr.detectChanges();
  }

  //  Updates grid layout whenever puzzlePieces array changes.
  updateGridStyles() {
    const totalPieces = this.puzzlePieces.length;
    if (totalPieces === 0) return;

    const { rows, cols } = this.calculateOptimalGrid(totalPieces);
    this.updateGridStylesForPuzzle(rows, cols);
  }

  // Updates the displayed puzzle pieces for the given badge ID.
  updatePuzzlePieces(badgeId: number, imageSrc: string) {
    const foundImageData = this.imagePuzzlePieces.find(
      (imageData) =>
        imageData.imageSrc === imageSrc && imageData.badgeId === badgeId
    );

    if (foundImageData) {
      this.puzzlePieces = foundImageData.pieces;
      const { rows, cols } = this.calculateOptimalGrid(this.puzzlePieces.length);
      this.updateGridStylesForPuzzle(rows, cols);
    }
  }

  // Calculates total coins earned from all completed topics.
  getTotalCoins(): number {    
    return this.topics.reduce((total, topic) => total + (topic.coins || 0), 0);
  }


  // Handles click on a puzzle piece and shows its related quest and tasks.
  onPuzzlePieceClick(piece: PuzzlePiece): void {
    if (!piece.qid) {
      return;
    }

    this.selectedQuestName = this.questsMap[piece.qid] || 'Quest Name Not Found';
    this.showPopup1 = true;
    this.displayTasksForQuest(piece.qid);
  }

  //  Displays all tasks related to a specific quest.
  displayTasksForQuest(questId: number): void {
    const questTasks = this.tasks[questId];

    if (questTasks && questTasks.length > 0) {

      
      this.tasksToShow = questTasks.sort((a, b) => {
          if (a.ttype === 'Learning' && b.ttype === 'Assessment') return -1;
          if (a.ttype === 'Assessment' && b.ttype === 'Learning') return 1;
          return 0;
        });
      this.totalNumberOfTasks = this.tasksToShow.length;
    } else {
      this.tasksToShow = [];
      this.totalNumberOfTasks = 0;
    }
  }

  //  Opens the quest information popup.
  infoPopUp() {
    this.isPopupActive = true;
    if (this.currentBadgeData) {
      this.fetchQuestDetailsForPopup(this.currentBadgeData.bid);
    }
  }

  //  Closes the task popup window.
  close() {
    this.showPopup1 = false;
  }

  //  Navigates the user back to the learning badges page.
  navigateBack(): void {
    this.router.navigate(['home/learning-badges']);
  }

  //  Returns the total number of quests and completed quests.
  getQuestCompletionStatus(): { completed: number, total: number } {
    const total = Object.keys(this.tasks).length;
    return { completed: total, total: total };
  }

  //  Displays tooltip-like popup with quest name when hovering over puzzle piece.
  onMouseEnter(event: MouseEvent, piece: any, index: any) {
    this.hoveredItem = this.questsMap[piece.qid] || 'Quest Name Not Found';
    const target = event.target as HTMLElement;
    const rect = target.getBoundingClientRect();

    const parent = target.parentElement;
    const parentRect = parent ? parent.getBoundingClientRect() : rect;
    const parentCenterX = parentRect.left + parentRect.width / 2 + window.scrollX;
    const parentCenterY = parentRect.top + parentRect.height / 2 + window.scrollY;
    const popupWidth = 180;
    const popupHeight = 80;

    if (index % 2 === 0) {
      this.popupX = parentCenterX - popupWidth;
      this.popupY = parentCenterY - popupHeight / 2;
    } else {
      this.popupX = parentCenterX;
      this.popupY = parentCenterY - popupHeight / 2;
    }
  }

  // Hides the hover popup when the mouse leaves the puzzle piece.
  onMouseLeave() {
    this.hoveredItem = null;
    this.popupX = 0;
    this.popupY = 0;
  }

  // Sets Base64 image data and toggles image display status.
  setStatus(data: string,title:string) {
    if(data){
      this.imageStatus=true;
      this.base64Data = "data:image/png;base64,"+data;
      this.title=title;
    }else{
      this.imageStatus=false;

    }
    this.showCertificatePopUp=true;
  }


  closeCertificatePopup(){
    this.base64Data = '';
    this.showCertificatePopUp = false;
    this.title='';
  }
}
