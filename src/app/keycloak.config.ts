import { KeycloakService } from 'keycloak-angular';
import { environment } from '../environments/environment';


export function initializeKeycloak(keycloak: KeycloakService) {
 return () =>
   keycloak.init({
     config: {
       url: environment.keycloak_url,
       realm: environment.keycloak_relam_name,
       clientId: environment.keycloak_client_id,
     },
     initOptions: {
       onLoad: 'check-sso', //  Must-have for silent login after refresh
       silentCheckSsoRedirectUri: `${window.location.origin}/assets/silent-check-sso.html`, // ✅ Required for iframe silent SSO
       checkLoginIframe: true,
       checkLoginIframeInterval: 5,
     },
     enableBearerInterceptor: true,
     bearerPrefix: 'Bearer',
   });
}


