import { ChangeDetectorRef, Component, EventEmitter, input, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CoinService } from '../../services/coinsservice/coin.service';

@Component({
  selector: 'app-badge-details-popup',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './badge-details-popup.component.html',
  styleUrls: ['./badge-details-popup.component.css'],
})
export class BadgeDetailsPopupComponent implements OnInit {
  @Input() badgeTitle: string = '';
  @Input() completedQuests: number = 0;
  @Input() totalQuests: number = 0;
  @Input() quests: any[] = [];
  @Input() uid: string = '';
  @Output() close = new EventEmitter<void>();
  @Input() badge: any = null;
  @Input()  journeyType:string='';

  medalQuests: any[] = [];
  totalQuestCoins: number = 0;
  earnedCoins: number = 0;

  showQuestPopup: boolean = false;
  selectedQuest: any = null;
  tasksToShow: any[] = [];
  showTaskPopup: boolean = false;
  taskToToggle: any = null;

 

  constructor(
    private badgeService: BadgeServiceService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private coinService: CoinService
  ) {}

  ngOnInit(): void {
    if (this.badge && this.badge.bid) {
      this.fetchQuestDetails(this.badge.bid);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['badge'] && this.badge && this.badge.bid) {
      this.fetchQuestDetails(this.badge.bid);
    }
  
  }

  fetchQuestDetails(bid: number): void {
    if (!this.uid || !bid) {
      console.error('❌ UID or Badge ID is missing.');
      return;
    }

    this.badgeService.getQuestsForBadge(this.uid, bid).subscribe(
      (questResponse: any) => {
        const quests = questResponse?.data ?? [];

        if (quests.length > 0) {
          this.medalQuests = quests.map((quest: any) => {

            
            if (quest.status === 'Completed' && !quest.completeddate) {
              console.warn(`Quest "${quest.qname}" is completed but missing completedDate`);
            }
            return {
              qid: quest.qid,
              title: quest.qname,
              startdate: quest.startdate,
              completeddate: quest.completeddate || null,
              timeTaken: this.calculateTimeTaken(quest.startdate, quest.completeddate),
              reward: quest.reward || 100,
              status: quest.status || (this.badge.bstatus === 'Assigned' ? 'Not Started' : 'In Progress')
            };
          });
          this.totalQuests = quests.length;
          this.completedQuests = this.medalQuests.filter(q => q.status === 'Completed').length;
          this.totalQuestCoins = quests.reduce((sum: number, quest: any) => sum + parseInt(quest.reward, 10), 0);
          this.earnedCoins = this.medalQuests
            .filter(q => q.status === 'Completed')
            .reduce((sum, quest) => sum + parseInt(quest.reward, 10), 0);
          this.quests = [...this.medalQuests];


          
        } else {
          this.medalQuests = [];
          this.quests = [];
          this.totalQuests = 0;
          this.completedQuests = 0;
          this.totalQuestCoins = 0;
          this.earnedCoins = 0;
        }
        this.cdr.detectChanges();
      },
      (error) => {
        console.error('❌ Error fetching quests:', error);
        this.quests = [];
        this.totalQuests = 0;
        this.completedQuests = 0;
        this.totalQuestCoins = 0;
        this.earnedCoins = 0;
        this.cdr.detectChanges();
      }
    );
  }

  calculateTimeTaken(startdate: string, completeddate: string): string {
    if (!startdate || !completeddate) {
      return 'N/A';
    }
    const start = new Date(startdate);
    const end = new Date(completeddate);
    const diffInMs = end.getTime() - start.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
    return diffInDays > 0 ? `${diffInDays} days` : 'less than a day';
  }

  unlockMission(): void {
    this.close.emit();
    this.router.navigate(['home/upcoming-mission']);
  }

  onQuestTitleClick(quest: any, index: number): void {
    this.selectedQuest = quest;
    this.showQuestPopup = true;
    this.fetchTasksForQuest(quest.qid);
  }

  fetchTasksForQuest(questId: number): void {
    if (!this.uid || !this.badge?.bid || !questId) {
      console.error('❌ Missing parameters for fetching tasks:', {
        uid: this.uid,
        badgeId: this.badge?.bid,
        questId
      });
      return;
    }

    this.badgeService.getTaskDetails(this.uid, this.badge.bid, questId).subscribe(
      (response: any) => {
        if (response?.data) {
          this.tasksToShow = response.data
            .filter((task: any) => task.ttype === 'Learning') // Only include Learning tasks
            .map((task: any) => ({
              ...task,
              qid: questId,
              tstatus: task.tstatus || task.status || 'In Progress',
              coins: task.coins || 100
            }));
        
          this.cdr.detectChanges();
        } else {
          console.warn(`⚠ No tasks returned for quest ${questId}`);
          this.tasksToShow = [];
          this.cdr.detectChanges();
        }
      },
      (error) => {
        console.error(`❌ Error fetching tasks for quest ${questId}:`, error);
        this.tasksToShow = [];
        this.cdr.detectChanges();
      }
    );
  }

  closeQuestPopup(): void {
    this.showQuestPopup = false;
    this.selectedQuest = null;
    this.tasksToShow = [];
    this.closeTaskPopup();
    this.fetchQuestDetails(this.badge.bid); // Refresh quest data
  }

  promptToggleStatus(task: any): void {
    this.taskToToggle = task;
    this.showTaskPopup = true;
  }

  closeTaskPopup(): void {
    this.showTaskPopup = false;
    this.taskToToggle = null;
  }

  confirmToggle(): void {
    if (this.taskToToggle.tstatus === 'Completed') {
      this.InProgress(this.taskToToggle).then(() => {
        this.closeTaskPopup();
        this.fetchTasksForQuest(this.selectedQuest.qid);
        this.fetchQuestDetails(this.badge.bid);
      }).catch((error) => {
        console.error('Error reverting task:', error);
        this.closeTaskPopup();
      });
    } else {
      this.Completed(this.taskToToggle).then(() => {
        this.closeTaskPopup();
        this.fetchTasksForQuest(this.selectedQuest.qid);
        this.fetchQuestDetails(this.badge.bid);
      }).catch((error) => {
        console.error('Error completing task:', error);
        this.closeTaskPopup();
      });
    }
  }

  InProgress(task: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (task.tstatus === 'In Progress') {
        console.warn('⚠ Task already in progress.');
        resolve();
        return;
      }

      if (!this.uid || !this.badge?.bid || !task.qid || !task.tid) {
        console.error('❌ Missing parameters:', {
          uid: this.uid,
          badgeId: this.badge?.bid,
          questId: task.qid,
          taskId: task.tid
        });
        reject('Missing parameters');
        return;
      }

      task.tstatus = 'In Progress';
      this.coinService.updateCoins(this.uid, task.ttype, -task.coins);

      this.badgeService
        .updateTaskStatus(this.uid, this.badge.bid, task.qid, task.tid, 'In Progress')
        .subscribe({
          next: (response: any) => {
            if (response.code === 2000) {
             
              resolve();
            } else {
              console.error('❌ Failed to update task status:', response.message);
              task.tstatus = 'Completed';
              this.coinService.updateCoins(this.uid, task.ttype, task.coins);
              reject(response.message);
            }
          },
          error: (error) => {
            console.error('❌ API Error updating task status:', error);
            task.tstatus = 'Completed';
            this.coinService.updateCoins(this.uid, task.ttype, task.coins);
            reject(error);
          }
        });
    });
  }

  Completed(task: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (task.tstatus === 'Completed') {
        console.warn('⚠ Task already completed.');
        resolve();
        return;
      }

      if (!this.uid || !this.badge?.bid || !task.qid || !task.tid) {
        console.error('❌ Missing parameters:', {
          uid: this.uid,
          badgeId: this.badge?.bid,
          questId: task.qid,
          taskId: task.tid
        });
        reject('Missing parameters');
        return;
      }

      task.tstatus = 'Completed';
      this.coinService.updateCoins(this.uid, task.ttype, task.coins);

      this.badgeService
        .updateTaskStatus(this.uid, this.badge.bid, task.qid, task.tid, 'Completed')
        .subscribe({
          next: (response: any) => {
            if (response.code === 2000) {
              
              resolve();
            } else {
              console.error('❌ Failed to update task status:', response.message);
              task.tstatus = 'In Progress';
              this.coinService.updateCoins(this.uid, task.ttype, -task.coins);
              reject(response.message);
            }
          },
          error: (error) => {
            console.error('❌ API Error updating task status:', error);
            task.tstatus = 'In Progress';
            this.coinService.updateCoins(this.uid, task.ttype, -task.coins);
            reject(error);
          }
        });
    });
  }
}