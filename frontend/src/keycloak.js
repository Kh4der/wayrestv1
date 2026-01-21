import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: 'http://localhost:8181',
  realm: 'wayrest',
  clientId: 'wayrest-react'
});

export default keycloak;
