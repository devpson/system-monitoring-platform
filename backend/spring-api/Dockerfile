# Stage 1: Build the Spring Boot application
FROM maven:3.9-eclipse-temurin-21 AS builder

WORKDIR /app

COPY pom.xml .

# Copy only pom.xml first so Docker can cache the dependency download layer
RUN mvn dependency:go-offline

# Copy the application's Java source code and resources into /app/src.
COPY src ./src

# Wipe any old build artifacts (clean), compile the code, and bundle it into an executable JAR (package).
# -DskipTests skips running unit/integration tests during the image build for speed and isolation.
RUN mvn clean package -DskipTests

# Stage 2: Use a lightweight Java 21 Runtime Environment (JRE) to run the app without Maven or build tools.
FROM eclipse-temurin:21-jre

WORKDIR /app

# Copy only the compiled executable JAR from the "builder" stage and rename it to app.jar.
COPY --from=builder /app/target/spring-api-0.0.1-SNAPSHOT.jar app.jar

# Spring Boot application port
EXPOSE 8080

# Launch the Spring Boot application when the container starts.
ENTRYPOINT [ "java", "-jar", "app.jar" ]