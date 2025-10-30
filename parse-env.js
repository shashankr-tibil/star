const fs = require('fs');

const filePath = 'src/environments/environment.production.ts';
const content = fs.readFileSync(filePath, 'utf8');

function extract(key) {
  const regex = new RegExp(`${key}\\s*:\\s*'([^']+)'`, 'm');
  const match = content.match(regex);
  return match ? match[1] : '';
}

const backendApiUrl = extract('backend_api_url');
const keycloakUrl = extract('keycloak_url');
const logoutRedirectUrl = extract('logoutRedirectUrl');
const loginUrl = extract('loginUrl');
const keycloakRealmName = extract('keycloak_realm_name');
const keycloakClientId = extract('keycloak_client_id');

console.log(`BACKEND_API_URL=${backendApiUrl}`);
console.log(`KEYCLOAK_URL=${keycloakUrl}`);
console.log(`LOGOUT_REDIRECT_URL=${logoutRedirectUrl}`);
console.log(`LOGIN_URL=${loginUrl}`);
console.log(`KEYCLOAK_REALM_NAME=${keycloakRealmName}`);
console.log(`KEYCLOAK_CLIENT_ID=${keycloakClientId}`);
