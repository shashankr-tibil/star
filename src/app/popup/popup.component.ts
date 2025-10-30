import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PopupData, PopupService } from '../popup.service';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-popup',
  imports:[CommonModule],
  standalone:true,
  templateUrl: './popup.component.html',
  styleUrls: ['./popup.component.css']
})
export class PopupComponent implements OnInit, OnDestroy {
  message = '';
  type: 'success' | 'error' | 'info' = 'success';
  show = false;

  private sub!: Subscription;
  private timerId: any = null;

  constructor(private popupService: PopupService) {}

  ngOnInit() {
    this.sub = this.popupService.popupState.subscribe((data: PopupData) => {


      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }  

      this.message = data.message;
      this.type = data.type;
      this.show = true;

      // set auto-close timer only if autoClose > 0
      if (data.autoClose && data.autoClose > 0) {
        this.timerId = setTimeout(() => this.close(), data.autoClose);
      }
    });
  }

  close() {
    this.show = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    if (this.timerId) clearTimeout(this.timerId);
  }
}
