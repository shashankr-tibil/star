import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface PopupData {
  message: string;
  type: 'success' | 'error' | 'info';
  autoClose?: number; // milliseconds; if omitted or 0 => stays until manual close
}

@Injectable({ providedIn: 'root' })
export class PopupService {
  private popupSubject = new Subject<PopupData>();
  popupState = this.popupSubject.asObservable();

  show(message: string, type: 'success' | 'error' | 'info' = 'success', autoClose?: number) {
    this.popupSubject.next({ message, type, autoClose });
  }
}
