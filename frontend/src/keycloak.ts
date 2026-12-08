import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: "https://auth.smp.test",
  realm: "smp",
  clientId: "smp-frontend",
});

export default keycloak;
