import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, input, OnInit, Output } from '@angular/core';
import { Title } from '@angular/platform-browser';

@Component({
  selector: 'app-task-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-details.component.html',
  styleUrl: './task-details.component.css'
})
export class TaskDetailsComponent implements OnInit{
  @Input() slectedQuestName: string = '';
  @Input() tasksToShow: any[] = [];
  @Input() isAssesmentCompleted: boolean = true;
  // @Input() totalNumberOfTasks: number = 0;
  // @Input() showTask: boolean = false;


  @Input() allLearningTasksCompleted: boolean = false;
  @Output() closeTaskDetails=new EventEmitter<void>();
  @Output() save=new EventEmitter<{data:string,title:string}>();


  @Input() component:string='';
  @Output() promptToggle=new EventEmitter<{data:any}>();
  
  totalnumberOfTasks:number=0;
  completedTasksCount:any;

  
  ngOnInit(): void {
    this.calculateTasks();
  }

  close() {
    this.closeTaskDetails.emit();
  }

  setStatus(data: string, title: string) {
    this.save.emit({data, title});
  }

  promptToggleStatus(data:any){
    this.promptToggle.emit(data);    
  }

 
  calculateTasks(){
    this.totalnumberOfTasks=this.tasksToShow.length;
    this.completedTasksCount=this.tasksToShow.filter(task=>task.tstatus==='Completed'||task.status==='Completed').length;
  }

}
