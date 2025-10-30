import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { KeycloakService } from 'keycloak-angular';
import { KeycloakInitOptions, KeycloakLoginOptions, KeycloakLogoutOptions, KeycloakRegisterOptions, KeycloakAccountOptions, KeycloakProfile } from 'keycloak-js';

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;
  let keycloakService: jasmine.SpyObj<KeycloakService>;

  // Increase timeout for all tests
  beforeAll(() => {
    jasmine.DEFAULT_TIMEOUT_INTERVAL = 10000; // 10 seconds
  });

  beforeEach(() => {
    const keycloakSpy = jasmine.createSpyObj('KeycloakService', ['isLoggedIn', 'getKeycloakInstance', 'updateToken']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AuthService,
        { provide: KeycloakService, useValue: keycloakSpy }
      ],
    });

    service = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
    keycloakService = TestBed.inject(KeycloakService) as jasmine.SpyObj<KeycloakService>;
  });

  afterEach(() => {
    httpTestingController.verify(); // Verify that no unmatched requests are outstanding
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return null when user is not logged in', async () => {
    // Mock KeycloakService methods
    keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(false));

    // Call the method under test
    const user = await service.getUser();

    // Assertions
    expect(user).toBeNull();
  });

  it('should return null when no email is found in the token', async () => {
    const mockToken = 'valid-token';

    // Mock KeycloakService methods
    keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
    keycloakService.getKeycloakInstance.and.returnValue({
      token: mockToken,
      idTokenParsed: {} // No email in the token
      ,
      didInitialize: false,
      init: function (initOptions?: KeycloakInitOptions): Promise<boolean> {
        throw new Error('Function not implemented.');
      },
      login: function (options?: KeycloakLoginOptions): Promise<void> {
        throw new Error('Function not implemented.');
      },
      logout: function (options?: KeycloakLogoutOptions): Promise<void> {
        throw new Error('Function not implemented.');
      },
      register: function (options?: KeycloakRegisterOptions): Promise<void> {
        throw new Error('Function not implemented.');
      },
      accountManagement: function (): Promise<void> {
        throw new Error('Function not implemented.');
      },
      createLoginUrl: function (options?: KeycloakLoginOptions): Promise<string> {
        throw new Error('Function not implemented.');
      },
      createLogoutUrl: function (options?: KeycloakLogoutOptions): string {
        throw new Error('Function not implemented.');
      },
      createRegisterUrl: function (options?: KeycloakRegisterOptions): Promise<string> {
        throw new Error('Function not implemented.');
      },
      createAccountUrl: function (options?: KeycloakAccountOptions): string {
        throw new Error('Function not implemented.');
      },
      isTokenExpired: function (minValidity?: number): boolean {
        throw new Error('Function not implemented.');
      },
      updateToken: function (minValidity?: number): Promise<boolean> {
        throw new Error('Function not implemented.');
      },
      clearToken: function (): void {
        throw new Error('Function not implemented.');
      },
      hasRealmRole: function (role: string): boolean {
        throw new Error('Function not implemented.');
      },
      hasResourceRole: function (role: string, resource?: string): boolean {
        throw new Error('Function not implemented.');
      },
      loadUserProfile: function (): Promise<KeycloakProfile> {
        throw new Error('Function not implemented.');
      },
      loadUserInfo: function (): Promise<{}> {
        throw new Error('Function not implemented.');
      }
    });

    // Call the method under test
    const user = await service.getUser();

    // Assertions
    expect(user).toBeNull();
  });

});