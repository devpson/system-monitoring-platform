# Stage 1: Build the React application
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json .

RUN npm ci

COPY . .

# Bundle & minify your React code + used dependencies into static files inside /app/dist
RUN npm run build

# Stage 2: Serve the frontend using Nginx
FROM nginx:alpine

# Copy the contents of /app/dist directly into Nginx's public web folder (/usr/share/nginx/html)
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# Run Nginx in the foreground so Docker knows the container is active and keeps it running
CMD [ "nginx", "-g", "daemon off;" ]