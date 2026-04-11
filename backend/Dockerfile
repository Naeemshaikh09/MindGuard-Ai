FROM node:20-alpine AS base
WORKDIR /app

# Install dependencies only (cached layer)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy source
COPY . .

# Create logs directory
RUN mkdir -p logs

# Non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 5000

# Default: start API server
# Override CMD to run worker: docker run ... node worker/index.js
CMD ["node", "server.js"]
