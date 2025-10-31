import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { environment } from '../../../environments/environment';
import { KeycloakService } from 'keycloak-angular';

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
  profileImage: any = 'assets/avatar-2.png';
  @ViewChild('fileInput') fileInput: any;
  uid: string = '';
  avatarList: string[] = [
    'assets/girl1.png',
    'assets/avatar-2.png',
    'assets/girl2.png',
    'assets/avatar-4.png',
    'assets/avatar-5.png',
  ];

  userData: any;

  IsProfileVisible: boolean = false;
  isDropDownVisisble: boolean = false;
  isLogoutVisible: boolean = false;
  tempurl: string = '';

  ngOnInit() {
    const res = this.getUserProfile();
    this.userData = res;
    if (res.uid) {
      this.uid = res.uid;
    }
    console.log('🟢 Received Profile Data:', this.profileData);
    this.getImage();
  }
  constructor(
    private globalService: GlobalserviceService,
    private keycloakService: KeycloakService
  ) {}
  getUserProfile() {
    const userProfileStr = localStorage.getItem('userProfile');
    console.log("works");
    
    console.log(userProfileStr);
    
    if (userProfileStr) {
      return JSON.parse(userProfileStr);
    }
    return null;
  }
  close() {
    this.closePopup.emit();
    this.IsProfileVisible = false;
     this.isEditProfileVisible = false;
  }

  openEditProfilePopup() {
    this.isEditProfileVisible = true;
  }

  closeEditProfilePopup() {
    this.isEditProfileVisible = false;
    this.tempurl = '';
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
        this.selectedAvatar = avatarUrl; // Update preview
        this.tempurl=avatarUrl;
  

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
      console.log("working------>");
      
     console.log(this.uploadedImage);
     this.profileData= this.uploadedImage.name;
     console.log(this.uploadedImage.name);
     this.profileImage=this.selectedAvatar
     
     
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

  viewDropDown():void{
    // this.IsProfileVisible = !this.IsProfileVisible;
    this.isDropDownVisisble = !this.isDropDownVisisble;
  }
  ViewProfile():void{
    this.IsProfileVisible = true;
    this.isDropDownVisisble = false;
  }


  logoutConfirm():void{
    this.isLogoutVisible = true;
    this.isDropDownVisisble = false;
  }
  cancelLogout():void{
    this.isLogoutVisible = false;
  }
  logout():void{
    this.isLogoutVisible = false;
  this.keycloakService.logout(environment.logoutRedirectUrl);
  }
}
