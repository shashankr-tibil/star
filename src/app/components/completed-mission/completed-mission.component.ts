import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { AuthService } from '../../../auth/auth.service';
import { LoaderComponent } from "../../loader/loader.component";
import { BadgeDetailsPopupComponent } from '../badge-details-popup/badge-details-popup.component';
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

interface GridCell {
  piece: PuzzlePiece | null;
}

interface Task {
  tname: string;
  tstatus: string;
  coins: number;
}

@Component({
  selector: 'app-completed-mission',
  standalone: true,
  imports: [LoaderComponent, CommonModule, MatIconModule, BadgeDetailsPopupComponent,TaskDetailsComponent],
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

  rows: number = 0;
  cols: number = 0;
  puzzleGrid: GridCell[] = [];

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

  dummyData: any[] = [
    {
    qid: 1,
    qname: "Probability",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.045Z",
    completeddate: "2025-10-23T04:11:47.424Z",
    reward: "300"
  },
  {
    qid: 2,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 3,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 4,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 5,
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid:6,
    qname: "Statistics",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.028Z",
    completeddate: "2025-10-23T04:12:17.433Z",
    reward: "300"
  },
  {
    qid: 7,
    qname: "Operations Research",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.058Z",
    completeddate: null,
    reward: "0"
  },
  {
    qid: 8,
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
    qname: "Linear Algebra",
    status: "In Progress",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  },
  {
    qid: 11,
    qname: "Linear Algebra",
    status: "Completed",
    startdate: "2025-09-23T07:18:32.018Z",
    completeddate: "2025-10-17T06:35:37.849Z",
    reward: "200"
  }

]

  fetchQuestsForBadge(badge: any): void {
    this.badgeService.getQuestsForBadge(this.uid, badge.bid).subscribe(
      (questsResponse: any) => {
        const quests = questsResponse?.data || [];

        if (quests.length > 0) {
          quests.forEach((quest:any) => (this.questsMap[quest.qid] = quest.qname));   
          const badgeImage = badge.imageurl || '/assets/default.png';
          this.splitImageIntoPieces(
            badgeImage,
            this.dummyData.length,
            badge.bid,
            this.dummyData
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
  updateGridStyles() {
    const cols = Math.ceil(Math.sqrt(this.puzzlePieces.length));
    const rows = Math.ceil(this.puzzlePieces.length / cols);
    this.gridStyles = {
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gridTemplateRows: `repeat(${rows}, 1fr)`,
      gap: '3px',
      // position: 'absolute',
      width: '100%',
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
    // position: 'absolute',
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
    console.log(questId);
    
    console.log(this.tasks);
    
    const questTasks = this.tasks[questId];
    console.log(questTasks);
    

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
  setStatus(info:{data: string,title:string}) {
    if(info){
      this.imageStatus=true;
      this.base64Data = "data:image/png;base64,"+info.data;
      this.title=info.title;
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
