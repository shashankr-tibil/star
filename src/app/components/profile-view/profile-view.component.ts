import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';

@Component({
  selector: 'app-profile-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile-view.component.html',
  styleUrl: './profile-view.component.css',
})
export class ProfileViewComponent {
  @Input() profileData: any;
  @Output() closePopup = new EventEmitter<void>();
  isEditProfileVisible = false;
  selectedAvatar: any = '';
  uploadedImage: string | ArrayBuffer | null | any = null;
  profileImage: any = null;
  @ViewChild('fileInput') fileInput: any;
  uid: string = '';
  avatarList: string[] = [
    'assets/girl1.png',
    'assets/avatar-2.png',
    'assets/girl2.png',
    'assets/avatar-4.png',
    'assets/avatar-5.png',
  ];

  ngOnInit() {
    const res = this.getUserProfile();
    if (res.uid) {
      this.uid = res.uid;
    }
    console.log('🟢 Received Profile Data:', this.profileData);
    this.getImage();
  }
  constructor(private globalService: GlobalserviceService) {}
  getUserProfile() {
    const userProfileStr = localStorage.getItem('userProfile');
    if (userProfileStr) {
      return JSON.parse(userProfileStr);
    }
    return null;
  }
  close() {
    this.closePopup.emit();
  }

  openEditProfilePopup() {
    this.isEditProfileVisible = true;
  }

  closeEditProfilePopup() {
    this.isEditProfileVisible = false;
  }

  selectAvatar(avatarUrl: string) {
    fetch(avatarUrl)
      .then((res) => res.blob())
      .then((blob) => {
        const fileType = avatarUrl.endsWith('.png')
          ? 'image/png'
          : 'image/jpeg';
        const fileName = avatarUrl.split('/').pop() || 'avatar.png';

        const file = new File([blob], fileName, { type: fileType });

        
        this.uploadedImage = file; // Treat like uploaded raw file
        this.profileImage = avatarUrl; // Optional: store for UI highlight

        console.log('🎯 Prepared avatar image as raw file:', file);
      })
      .catch((err) => {
        console.error('Failed to convert avatar image to file', err);
      });
  }

  onFileUpload(event: any) {
    const file = event.target.files?.[0];

    if (file) {
      this.uploadedImage = file; // Store the File object (not Base64)
      this.selectedAvatar = ''; // Reset selected avatar
      const reader = new FileReader();
      reader.onload = (e) => {
        this.profileImage = e.target?.result ?? null;
      };
      reader.readAsDataURL(file);
    }
  }

  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  saveAvatar() {
    if (!this.uploadedImage && !this.selectedAvatar) {
      alert('Please select or upload an avatar before saving.');
      return;
    }

    // Case 1: User uploaded a new file (send raw file)
    if (this.uploadedImage instanceof File) { 
      // const fileName = this.uploadedImage.name;
     
      const fileName = this.uploadedImage.name;
    // this.updateUserImageInLocalStorage(fileName); // ✅ Save filename to user.image

      this.globalService.updateFileToBackend(this.uploadedImage, this.uid);
    }

    this.closeEditProfilePopup();
  }

  async getImage() {
    try {
      const res = await this.globalService.getImageByUid(this.uid);
      console.log('res is', res);
      this.profileImage = res;
    } catch (error) {
      console.log('something went wrong', error);
    }
  }
}
