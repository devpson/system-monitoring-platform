# Stage 1: Build the Go application.
FROM golang:1.27.3-alpine AS builder

# Set the working directory inside the build container.
WORKDIR /app

# Copy the Go module files and source code into the container.
COPY . .

# Download all Go module dependencies listed in go.mod.
RUN go mod download

# Compile the Go application into a static Linux binary without CGO dependencies.
RUN CGO_ENABLED=0 GOOS=linux go build -o smp-go-monitoring-service .

# Stage 2: Create a minimal runtime image.
FROM alpine:latest

# Install root CA certificates so the app can make outbound HTTPS requests (e.g., to Prometheus).
RUN apk --no-cache add ca-certificates

# Set the working directory inside the runtime container.
WORKDIR /app

# Copy only the compiled binary from the builder stage to keep the final image lightweight.
COPY --from=builder /app/smp-go-monitoring-service .

# Document that the Go API listens on port 8082.
EXPOSE 8082

# Run the compiled Go monitoring binary when the container starts.
CMD [ "./smp-go-monitoring-service" ]