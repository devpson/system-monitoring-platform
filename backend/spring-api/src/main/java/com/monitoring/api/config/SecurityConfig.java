package com.monitoring.api.config;

import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@EnableMethodSecurity 
@Configuration 
public class SecurityConfig {

     /**
     * Registers the custom SecurityFilterChain bean to replace Spring's default security setup.
     *
     * @throws Exception passes any configuration or build errors up to Spring Boot at startup
     */

    @Bean 
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        // Configure security rules using http object and build the SecurityFilterChain instance
        SecurityFilterChain defaultSecurityFilterChain = http
                // Enable CORS using our configuration below
                .cors(Customizer.withDefaults())

                // Disable CSRF since this stateless REST API uses Bearer tokens instead of cookies
                .csrf(csrf -> csrf.disable())

                // Do not create HTTP sessions; every request must carry its own valid token
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Configure role-based authorization rules for endpoints and require authentication for all other requests
                .authorizeHttpRequests(auth -> auth
                    .requestMatchers("/api/admin/**").hasRole("ADMIN")
                    .requestMatchers("/api/servers", "/api/servers/**").hasAnyRole("ADMIN", "USER")
                    .anyRequest().authenticated()
                )

                // Configure this Spring Boot backend as an OAuth2 Resource Server to validate incoming Keycloak JWT tokens
                // Spring Security inserts a built-in filter (BearerTokenAuthenticationFilter) right into the HTTP pipeline before the controllers ever run.
                .oauth2ResourceServer(oauth2 -> oauth2
                    // Enable JWT authentication and attach our custom converter to extract Keycloak roles into Spring authorities
                    .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                )

                // Builds and returns the custom DefaultSecurityFilterChain instance to replace Spring's default one
                .build();

            return defaultSecurityFilterChain;
    }

    /*
     * Builds and returns a CorsConfigurationSource bean once at Spring Boot startup.
     * - CorsConfiguration: Holds the CORS rules (origins, methods, headers, credentials).
     * - CorsConfigurationSource: Interface Spring Security uses via getCorsConfiguration(request).
     * - UrlBasedCorsConfigurationSource: Concrete class implementing that interface; stores a map
     *   linking a URL path ("/**") to a configuration object, and returns the matching rules on every request.
    */
    @Bean 
    public CorsConfigurationSource corsConfigurationSource() {

        // Blank settings object for CORS rules.
        CorsConfiguration corsConfiguration = new CorsConfiguration();

        corsConfiguration.setAllowedOrigins(List.of("http://localhost:3001"));
        corsConfiguration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        corsConfiguration.setAllowedHeaders(List.of("*"));
        corsConfiguration.setAllowCredentials(true);

        // Concrete implementation of CorsConfigurationSource mapped by URL pattern.
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

        // Maps the "/**" URL pattern (key) to the configuration object (value) inside source.
        source.registerCorsConfiguration("/**", corsConfiguration);

        return source;
    }

    // Registers a custom JwtAuthenticationConverter bean to extract Keycloak realm roles from the JWT
    @Bean 
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();

        // Set a custom lambda using the setter method to extract roles from the incoming JWT on every API request
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

             // Grab the "realm_access" JSON object from the JWT payload (e.g., "realm_access": {"roles": ["USER", "ADMIN"]})
             Map<String, Object> realmAccess = jwt.getClaim("realm_access");

            // Check that "realm_access" exists AND its "roles" value implements Collection<?> (the parent interface for Java Collections, e.g., List/Set).
            // If true, Java automatically casts it and stores it in the new 'roles' variable of type Collection<?>
             if (realmAccess != null && realmAccess.get("roles") instanceof Collection<?> roles) {
            
                return roles.stream()
                            .filter(String.class::isInstance) // Keep only elements that are valid Strings
                            .map(String.class::cast)          // Cast each element from Stream<Object> to Stream<String>
                            .map(role -> (GrantedAuthority) new SimpleGrantedAuthority("ROLE_" + role)) // Add the "ROLE_" prefix required by Spring Security (e.g., "ADMIN" -> "ROLE_ADMIN")
                            .toList();                        // Collect the converted authorities from Stream<SimpleGrantedAuthority> into an unmodifiable List<SimpleGrantedAuthority>
             }

             return List.of();  // Return an empty list if "realm_access" or "roles" is missing from the token
        });

        // Return the configured converter (contains only the conversion logic; actual roles are extracted per request)
        return converter;
    }

}