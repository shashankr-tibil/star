import { TestBed, ComponentFixture } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { CommonModule } from '@angular/common';
import { KeycloakService } from 'keycloak-angular';
import { AvatarScreenComponent } from './avatar-screen.component';

describe('AvatarScreenComponent', () => {
  let component: AvatarScreenComponent;
  let fixture: ComponentFixture<AvatarScreenComponent>;
  let router: Router;
  let keycloakService: jasmine.SpyObj<KeycloakService>;

  beforeEach(async () => {
    const keycloakSpy = jasmine.createSpyObj('KeycloakService', ['loadUserProfile']);

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule],
      providers: [
        { provide: KeycloakService, useValue: keycloakSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AvatarScreenComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    keycloakService = TestBed.inject(KeycloakService) as jasmine.SpyObj<KeycloakService>;
    spyOn(router, 'navigate');
    spyOn(sessionStorage, 'setItem');
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should generate stars and save user profile data to sessionStorage', async () => {
      const mockProfile = { id: '123', email: 'test@example.com' };
      keycloakService.loadUserProfile.and.returnValue(Promise.resolve(mockProfile));

      await component.ngOnInit();

      expect(component.stars.length).toBe(100);
      expect(keycloakService.loadUserProfile).toHaveBeenCalled();
      expect(sessionStorage.setItem).toHaveBeenCalledWith('uid', '123');
      expect(sessionStorage.setItem).toHaveBeenCalledWith('email', 'test@example.com');
    });

    it('should handle error when loadUserProfile fails', async () => {
      keycloakService.loadUserProfile.and.returnValue(Promise.reject(new Error('Profile load failed')));
      spyOn(console, 'error');

      await component.ngOnInit();

      expect(component.stars.length).toBe(100);
      expect(keycloakService.loadUserProfile).toHaveBeenCalled();
      expect(sessionStorage.setItem).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith(jasmine.any(Error));
    });
  });

  describe('generateStars', () => {
    it('should generate 100 stars with random properties', () => {
      component.generateStars();

      expect(component.stars.length).toBe(100);
      component.stars.forEach(star => {
        expect(star.left).toMatch(/^\d+(\.\d+)?vw$/);
        expect(star.top).toMatch(/^\d+(\.\d+)?vh$/);
        expect(star.delay).toBeGreaterThanOrEqual(0);
        expect(star.delay).toBeLessThanOrEqual(2);
        expect(star.dx).toBeGreaterThanOrEqual(-100);
        expect(star.dx).toBeLessThanOrEqual(100);
        expect(star.dy).toBeGreaterThanOrEqual(-100);
        expect(star.dy).toBeLessThanOrEqual(100);
      });
    });
  });

  describe('cosmonautNavigate', () => {
    it('should navigate to /home with Cosmonaut query param', () => {
      component.cosmonautNavigate('Cosmonaut');

      expect(router.navigate).toHaveBeenCalledWith(['/home'], {
        queryParams: { avatar: 'Cosmonaut' }
      });
    });
  });

  describe('guardianNavigate', () => {
    it('should navigate to /galaxy with Guardian query param', () => {
      component.guardianNavigate('Guardian');

      expect(router.navigate).toHaveBeenCalledWith(['/galaxy'], {
        queryParams: { avatar: 'Guardian' }
      });
    });
  });

  describe('generalNavigate', () => {
    it('should navigate to /stars with General query param', () => {
      component.generalNavigate('General');

      expect(router.navigate).toHaveBeenCalledWith(['/stars'], {
        queryParams: { avatar: 'General' }
      });
    });
  });

  describe('hoveredAvatar', () => {
    it('should set hoveredAvatar on mouseover and clear on mouseout', () => {
      const avatarCard = fixture.nativeElement.querySelector('#avatar-card-cosmonaut');

      avatarCard.dispatchEvent(new Event('mouseover'));
      expect(component.hoveredAvatar).toBe('Cosmonaut');

      avatarCard.dispatchEvent(new Event('mouseout'));
      expect(component.hoveredAvatar).toBe('');
    });
  });

  describe('template', () => {
    it('should render stars with correct styles', () => {
      component.stars = [
        { left: '10vw', top: '20vh', delay: 1, dx: 50, dy: -50 }
      ];
      fixture.detectChanges();

      const star = fixture.nativeElement.querySelector('#star-img-0');
      expect(star.style.left).toBe('10vw');
      expect(star.style.top).toBe('20vh');
      expect(star.style.getPropertyValue('--star-delay')).toBe('1s');
      expect(star.style.getPropertyValue('--dx')).toBe('50px');
      expect(star.style.getPropertyValue('--dy')).toBe('-50px');
    });

    it('should render avatar card with correct image and description', () => {
      fixture.detectChanges();

      const cosmonautImg = fixture.nativeElement.querySelector('#cosmonaut-img');
      const cosmonautLabel = fixture.nativeElement.querySelector('#cosmonaut-label');
      const cosmonautDescription = fixture.nativeElement.querySelector('#cosmonaut-description-content p');

      expect(cosmonautImg.src).toContain('/assets/cosmonaut.png');
      expect(cosmonautLabel.textContent).toBe('Cosmonaut');
      expect(cosmonautDescription.textContent).toBe('Explore the TIBIL universe as a fearless explorer!');
    });
  });
});