import keycloak from "../keycloak";

export const useIsAdmin = () => keycloak.hasRealmRole("ADMIN");
