# Stage 1: Build the Expo Web static application
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root and mobile package manifests
COPY mobile/package*.json ./

# Install dependencies with frozen/clean install
RUN npm ci --legacy-peer-deps

# Copy full mobile source
COPY mobile/ ./

# Export production static web distribution (zero API keys required)
ENV CI=1
ENV EXPO_PUBLIC_API_BASE_URL=http://localhost:8000
RUN npx expo export -p web --output-dir dist

# Stage 2: Serve using high-performance, lightweight Nginx
FROM nginx:1.25-alpine AS runner

# Copy customized Nginx configuration for single-page app (SPA) routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy exported web bundle from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port 80 internally (mapped via docker-compose to port 3000 or custom PORT)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
