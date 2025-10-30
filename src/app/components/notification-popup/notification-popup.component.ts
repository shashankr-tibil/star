import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, HostListener, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-notification-popup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notification-popup.component.html',
  styleUrl: './notification-popup.component.css'
})
export class NotificationPopupComponent {
  notifications = [
    {
      id: 1,
      message: "Hey Muthu! The Data Engineering Guardian has assigned you a new badge!",
      time: "10 minutes ago",
      icon: "/assets/notification-logo.png",
      link: "/badges"
    },
    {
      id: 2,
      message: "Hey Muthu! The Data Engineering Guardian has assigned you a new badge!",
      time: "10 minutes ago",
      icon: "/assets/notification-logo.png",
      link: "/badges"
    },
    {
      id: 3,
      message: "Hey Muthu! The Data Engineering Guardian has messaged you, A task is pending. Please complete it!",
      time: "10 minutes ago",
      icon: "/assets/notification-logo.png",
      link: "/tasks"
    }
  ];

  @Output() close = new EventEmitter<void>();

  constructor(private elementRef: ElementRef) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.closePopup();
    }
  }

  closePopup() {
    this.close.emit();
  }
}