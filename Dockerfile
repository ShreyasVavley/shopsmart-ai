# Stage 1: Build Next.js 14 standalone frontend
FROM node:20-slim AS frontend-builder
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Production runtime (FastAPI + Next.js standalone)
FROM python:3.12-slim AS runtime
WORKDIR /app

# Copy Node.js binary for Next.js standalone server
COPY --from=frontend-builder /usr/local/bin/node /usr/local/bin/node

# Install Python backend dependencies
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copy backend, evaluation benchmarks, and built frontend
COPY backend/ /app/backend/
COPY eval/ /app/eval/
COPY --from=frontend-builder /frontend/.next/standalone /app/frontend/
COPY --from=frontend-builder /frontend/.next/static /app/frontend/.next/static

COPY start.sh /app/start.sh
RUN sed -i 's/\r$//' /app/start.sh && chmod +x /app/start.sh

ENV NODE_ENV=production
ENV PYTHONPATH=/app/backend
ENV PORT=3000
EXPOSE 3000

CMD ["/app/start.sh"]
