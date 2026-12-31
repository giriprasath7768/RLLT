# Build stage
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package.json ./

# Install dependencies strictly natively 
RUN npm config set fetch-retries 5 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm install --legacy-peer-deps

# Copy source code
COPY . .

# Build the application (raise heap limit so large Vite bundles don't OOM on low-RAM Docker VMs)
ENV NODE_OPTIONS="--max-old-space-size=3072"
RUN npm run build

# Serve stage (using a lightweight web server like nginx or just running the preview)
# For Vite, we can just use the preview command in the development setup, 
# or copy the dist folder to nginx. We'll use nginx for a production-like setup.
FROM nginx:alpine

# Copy the build output to replace the default nginx contents
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy a custom nginx config for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
