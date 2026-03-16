# Stage 1: Build Frontend
FROM node:18-alpine AS build-frontend
WORKDIR /app/frontend

# Copy package files first for better caching
COPY frontend/package*.json ./
RUN npm install

# Copy frontend source and build
COPY frontend/ ./
# Set VITE_API_URL to /api so frontend sends relative requests to the same origin
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Stage 2: Runtime
FROM node:18-alpine
# Install sqlite3 dependencies if needed (sqlite3 npm package usually comes with pre-built binaries for alpine, but sometimes needs build-base)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy backend package files and install dependencies
COPY backend/package*.json ./backend/
RUN cd backend && npm install --production

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend from Stage 1
COPY --from=build-frontend /app/frontend/dist ./frontend/dist

# Expose port (HF Spaces defaults to 7860)
ENV PORT=7860
ENV NODE_ENV=production
ENV SHARE_1=0801d696ed9f6a6331369244e9710e4252e278b23ee4da030769e0f235f4d82262d2bcb70741fd5542ff28e0a559415f9aab6decf76af921b0f896eb5fd68d2ba5d8cb91efdddf3d4ed4df34ac31003817f1
ENV SHARE_2=0802b131c723d4c6626c3988cfe21c84a4daf0657cfaa97c0e9bdd296a16adf2c43c65ea0e28e755842f508857d4828d294bdad9f3fbef387da4311bbe5207e057288ba6c30da3859c79a33d450400432eff
EXPOSE 7860

# Command to run the application
WORKDIR /app/backend
CMD ["npm", "start"]
