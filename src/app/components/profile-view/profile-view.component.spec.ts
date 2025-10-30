import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ProfileViewComponent } from './profile-view.component';
import { CommonModule } from '@angular/common';
import { GlobalserviceService } from '../../services/globalservice/globalservice.service';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';

describe('ProfileViewComponent', () => {
  let component: ProfileViewComponent;
  let fixture: ComponentFixture<ProfileViewComponent>;
  let mockGlobalService: jasmine.SpyObj<GlobalserviceService>;

  const mockProfileData = {
    name: 'John Doe',
    email: 'john.doe@example.com',
    department: 'Engineering',
    project: 'Project Alpha',
  };

  beforeEach(async () => {
    // Create a spy object for GlobalserviceService
    mockGlobalService = jasmine.createSpyObj('GlobalserviceService', [
      'getImageByUid',
      'updateFileToBackend',
    ]);

    await TestBed.configureTestingModule({
      imports: [CommonModule, ProfileViewComponent],
      providers: [
        { provide: GlobalserviceService, useValue: mockGlobalService },
      ],
    }).compileComponents();

    // Override localStorage methods
    spyOn(localStorage, 'getItem').and.callFake((key: string) => {
      if (key === 'userProfile') {
        return JSON.stringify({ uid: '12345' });
      }
      return null;
    });

    fixture = TestBed.createComponent(ProfileViewComponent);
    component = fixture.componentInstance;
  });

  describe('Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with user profile data from localStorage', () => {
      component.ngOnInit();
      expect(component.uid).toBe('12345');
    });

    it('should call getImage on initialization', () => {
      mockGlobalService.getImageByUid.and.returnValue(Promise.resolve('data:image/png;base64,abc123'));
      component.ngOnInit();
      fixture.detectChanges();
      expect(mockGlobalService.getImageByUid).toHaveBeenCalledWith('12345');
    });

    it('should set profileImage when getImage resolves', fakeAsync(() => {
      mockGlobalService.getImageByUid.and.returnValue(Promise.resolve('data:image/png;base64,abc123'));
      component.ngOnInit();
      tick();
      expect(component.profileImage).toBe('data:image/png;base64,abc123');
    }));

    it('should handle error when getImage fails', fakeAsync(() => {
      spyOn(console, 'log');
      mockGlobalService.getImageByUid.and.returnValue(Promise.reject(new Error('Image fetch failed')));
      component.ngOnInit();
      tick();
      expect(console.log).toHaveBeenCalledWith('something went wrong', jasmine.any(Error));
    }));
  });

  describe('Profile Data Display', () => {
    it('should display profile data when provided', () => {
      component.profileData = mockProfileData;
      fixture.detectChanges();

      const nameElement = fixture.debugElement.query(By.css('#employee-name')).nativeElement;
      const emailElement = fixture.debugElement.query(By.css('#email-text')).nativeElement;
      const deptElement = fixture.debugElement.query(By.css('#department-text')).nativeElement;
      const projectElement = fixture.debugElement.query(By.css('#project-text')).nativeElement;

      expect(nameElement.textContent).toContain('John Doe');
      expect(emailElement.textContent).toContain('john.doe@example.com');
      expect(deptElement.textContent).toContain('Engineering');
      expect(projectElement.textContent).toContain('Project Alpha');
    });

    it('should display default text when profile data is missing', () => {
      component.profileData = {};
      fixture.detectChanges();

      const nameElement = fixture.debugElement.query(By.css('#employee-name')).nativeElement;
      const emailElement = fixture.debugElement.query(By.css('#email-text')).nativeElement;
      const deptElement = fixture.debugElement.query(By.css('#department-text')).nativeElement;
      const projectElement = fixture.debugElement.query(By.css('#project-text')).nativeElement;

      expect(nameElement.textContent).toContain('Name not available');
      expect(emailElement.textContent).toContain('Email not available');
      expect(deptElement.textContent).toContain('Department not available');
      expect(projectElement.textContent).toContain('Project not available');
    });

    it('should display default profile image when profileImage is not set', () => {
      component.profileImage = null;
      fixture.detectChanges();

      const imgElement = fixture.debugElement.query(By.css('#profile-img')).nativeElement;
      expect(imgElement.src).toContain('/assets/profile_img.png');
    });

    it('should display profileImage when set', () => {
      component.profileImage = 'data:image/png;base64,abc123';
      fixture.detectChanges();

      const imgElement = fixture.debugElement.query(By.css('#profile-img')).nativeElement;
      expect(imgElement.src).toContain('data:image/png;base64,abc123');
    });
  });

  describe('Edit Profile Popup', () => {
    it('should show edit profile popup when openEditProfilePopup is called', () => {
      component.openEditProfilePopup();
      fixture.detectChanges();

      expect(component.isEditProfileVisible).toBeTrue();
      const editHeading = fixture.debugElement.query(By.css('#edit-heading'));
      expect(editHeading).toBeTruthy();
    });

    it('should hide edit profile popup when closeEditProfilePopup is called', () => {
      component.isEditProfileVisible = true;
      component.closeEditProfilePopup();
      fixture.detectChanges();

      expect(component.isEditProfileVisible).toBeFalse();
      const profileHeading = fixture.debugElement.query(By.css('#profile-heading'));
      expect(profileHeading).toBeTruthy();
    });

    it('should emit closePopup event when close is called', () => {
      spyOn(component.closePopup, 'emit');
      component.close();
      expect(component.closePopup.emit).toHaveBeenCalled();
    });
  });

  describe('Avatar Selection', () => {
    it('should display avatar list', () => {
      component.isEditProfileVisible = true;
      fixture.detectChanges();

      const avatarImages = fixture.debugElement.queryAll(By.css('.avatar-list img'));
      expect(avatarImages.length).toBe(component.avatarList.length);
      expect(avatarImages[0].nativeElement.src).toContain('assets/avatar-1.png');
    });

    it('should select avatar and prepare file', fakeAsync(() => {
      spyOn(window, 'fetch').and.returnValue(Promise.resolve({
        blob: () => Promise.resolve(new Blob([''], { type: 'image/png' })),
      } as any));

      component.selectAvatar('assets/avatar-1.png');
      tick();

      expect(component.uploadedImage).toBeInstanceOf(File);
      expect(component.profileImage).toBe('assets/avatar-1.png');
    }));

    it('should log error when avatar fetch fails', fakeAsync(() => {
      spyOn(window, 'fetch').and.returnValue(Promise.reject(new Error('Fetch failed')));
      spyOn(console, 'error');

      component.selectAvatar('assets/avatar-1.png');
      tick();

      expect(console.error).toHaveBeenCalledWith('Failed to convert avatar image to file', jasmine.any(Error));
    }));
  });

  describe('File Upload', () => {
    it('should trigger file input click', () => {
      component.isEditProfileVisible = true;
      fixture.detectChanges();

      spyOn(component.fileInput.nativeElement, 'click');
      component.triggerFileInput();

      expect(component.fileInput.nativeElement.click).toHaveBeenCalled();
    });

    it('should handle file upload and update profileImage', () => {
      const file = new File([''], 'test.png', { type: 'image/png' });
      const event = { target: { files: [file] } };
      spyOn(window, 'FileReader').and.returnValue({
        readAsDataURL: jasmine.createSpy(),
        onload: null,
        result: 'data:image/png;base64,xyz123',
      } as any);

      component.onFileUpload(event);
      const reader = (window.FileReader as any).calls.mostRecent().returnValue;
      if (reader.onload) {
        reader.onload({ target: { result: 'data:image/png;base64,xyz123' } });
      }

      expect(component.uploadedImage).toBe(file);
      expect(component.profileImage).toBe('data:image/png;base64,xyz123');
      expect(component.selectedAvatar).toBe('');
    });
  });

  describe('Save Avatar', () => {
    it('should show alert when no avatar or file is selected', () => {
      spyOn(window, 'alert');
      component.uploadedImage = null;
      component.selectedAvatar = '';

      component.saveAvatar();

      expect(window.alert).toHaveBeenCalledWith('Please select or upload an avatar before saving.');
    });

    it('should call updateFileToBackend when a file is uploaded', () => {
      const file = new File([''], 'test.png', { type: 'image/png' });
      component.uploadedImage = file;


      component.saveAvatar();

      expect(mockGlobalService.updateFileToBackend).toHaveBeenCalledWith(file, '12345');
    });

    it('should close edit profile popup after saving avatar', () => {
      const file = new File([''], 'test.png', { type: 'image/png' });
      component.uploadedImage = file;
      component.isEditProfileVisible = true;

      component.saveAvatar();

      expect(component.isEditProfileVisible).toBeFalse();
    });
  });
});