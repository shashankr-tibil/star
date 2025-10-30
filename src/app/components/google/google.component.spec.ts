import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GoogleComponent } from './google.component';
import { KeycloakService } from 'keycloak-angular';
import { Router } from '@angular/router';

describe('GoogleComponent', () => {
  let component: GoogleComponent;
  let fixture: ComponentFixture<GoogleComponent>;
  let keycloakService: jasmine.SpyObj<KeycloakService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const keycloakServiceSpy = jasmine.createSpyObj('KeycloakService', ['isLoggedIn', 'getUserRoles', 'getKeycloakInstance']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
  
    await TestBed.configureTestingModule({
      imports: [GoogleComponent],
      providers: [
        { provide: KeycloakService, useValue: keycloakServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    }).compileComponents();
  
    fixture = TestBed.createComponent(GoogleComponent);
    component = fixture.componentInstance;
    keycloakService = TestBed.inject(KeycloakService) as jasmine.SpyObj<KeycloakService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should handle post-login redirection for admin role on ngOnInit', async () => {
    keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
    keycloakService.getUserRoles.and.returnValue(['admin']);

    await component.ngOnInit(); // Trigger ngOnInit

    expect(router.navigate).toHaveBeenCalledWith(['/avatar']);
  });

  it('should handle post-login redirection for user role on ngOnInit', async () => {
    keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
    keycloakService.getUserRoles.and.returnValue(['user']);

    await component.ngOnInit(); // Trigger ngOnInit

    expect(router.navigate).toHaveBeenCalledWith(['/console-view']);
  });

  it('should handle post-login redirection for unrecognized role on ngOnInit', async () => {
    keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
    keycloakService.getUserRoles.and.returnValue([]);

    await component.ngOnInit(); // Trigger ngOnInit

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should handle post-login redirection when not logged in on ngOnInit', async () => {
    keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(false));

    await component.ngOnInit(); // Trigger ngOnInit

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should handle onGoogleLogin error', async () => {
    // Mock KeycloakInstance and its createLoginUrl method to throw an error
    const keycloakInstanceSpy = jasmine.createSpyObj('KeycloakInstance', ['createLoginUrl']);
    keycloakInstanceSpy.createLoginUrl.and.throwError('Error');
    
    // Mock getKeycloakInstance to return the KeycloakInstance spy
    keycloakService.getKeycloakInstance.and.returnValue(keycloakInstanceSpy);
  
    // Spy on console.error to verify the error is logged
    spyOn(console, 'error');
  
    // Call onGoogleLogin and handle the error
    await component.onGoogleLogin();
  
    // Verify that getKeycloakInstance was called
    expect(keycloakService.getKeycloakInstance).toHaveBeenCalled();
  
    // Verify that createLoginUrl was called
    expect(keycloakInstanceSpy.createLoginUrl).toHaveBeenCalledWith({
      idpHint: 'google',
      redirectUri: 'http://localhost:4200/avatar',
    });
  
    // Verify that the error was logged
    expect(console.error).toHaveBeenCalledWith('Login failed:', jasmine.any(Error));
  });
});