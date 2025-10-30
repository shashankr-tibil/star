import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { RoleGuard } from './role.guard';
import { KeycloakService } from 'keycloak-angular';

describe('RoleGuard', () => {
  let guard: RoleGuard;
  let keycloakService: jasmine.SpyObj<KeycloakService>;
  let router: Router;
  const mockRoute = {} as any;
  const mockState = {} as any;

  beforeEach(() => {
    const keycloakSpy = jasmine.createSpyObj('KeycloakService', [
      'updateToken',
      'isLoggedIn',
      'getUserRoles'
    ]);

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        RoleGuard,
        { provide: KeycloakService, useValue: keycloakSpy }
      ]
    });

    guard = TestBed.inject(RoleGuard);
    keycloakService = TestBed.inject(KeycloakService) as jasmine.SpyObj<KeycloakService>;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  describe('canActivate', () => {
    it('should return true when user is authenticated and has allowed role', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
      keycloakService.getUserRoles.and.returnValue(['user']);

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return true when user is authenticated and has admin role', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
      keycloakService.getUserRoles.and.returnValue(['admin']);

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return false and navigate to /google when user is not authenticated', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(false));

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).not.toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/google']);
      expect(result).toBe(false);
    });

    it('should return false and navigate to /google when user has no allowed roles', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
      keycloakService.getUserRoles.and.returnValue(['guest']);

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/google']);
      expect(result).toBe(false);
    });

    it('should return false and navigate to /google when updateToken fails', async () => {
      keycloakService.updateToken.and.returnValue(Promise.reject(new Error('Token refresh failed')));
      spyOn(console, 'error');

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).not.toHaveBeenCalled();
      expect(keycloakService.getUserRoles).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('Error in RoleGuard:', jasmine.any(Error));
      expect(router.navigate).toHaveBeenCalledWith(['/google']);
      expect(result).toBe(false);
    });

    it('should return false and navigate to /google when isLoggedIn throws an error', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.reject(new Error('Authentication check failed')));
      spyOn(console, 'error');

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('Error in RoleGuard:', jasmine.any(Error));
      expect(router.navigate).toHaveBeenCalledWith(['/google']);
      expect(result).toBe(false);
    });

    it('should return false and navigate to /google when getUserRoles throws an error', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
      keycloakService.getUserRoles.and.throwError('Role retrieval failed');
      spyOn(console, 'error');

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('Error in RoleGuard:', jasmine.any(Error));
      expect(router.navigate).toHaveBeenCalledWith(['/google']);
      expect(result).toBe(false);
    });

    it('should handle empty roles array', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
      keycloakService.getUserRoles.and.returnValue([]);

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/google']);
      expect(result).toBe(false);
    });

    it('should handle multiple roles including allowed ones', async () => {
      keycloakService.updateToken.and.returnValue(Promise.resolve(true));
      keycloakService.isLoggedIn.and.returnValue(await Promise.resolve(true));
      keycloakService.getUserRoles.and.returnValue(['guest', 'user', 'viewer']);

      const result = await guard.canActivate(mockRoute, mockState);

      expect(keycloakService.updateToken).toHaveBeenCalledWith(30);
      expect(keycloakService.isLoggedIn).toHaveBeenCalled();
      expect(keycloakService.getUserRoles).toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });
});