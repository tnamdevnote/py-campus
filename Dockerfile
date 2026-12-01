# One image with both halves: the React app is built, then served by FastAPI
# next to the /ws WebSocket. Works on Render, Railway, Fly.io or any Docker host.

# ---- 1. build the React app ----
FROM node:22-slim AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ---- 2. the Python server ----
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8000
WORKDIR /app
COPY server/requirements.txt server/requirements.txt
RUN pip install --no-cache-dir -r server/requirements.txt
COPY server/ server/
COPY bevo.js avatars.html ./
COPY --from=web /app/web/dist web/dist
RUN useradd --create-home pycampus
USER pycampus
WORKDIR /app/server
EXPOSE 8000
# Exactly one process: the classroom lives in this process's memory, so a
# second worker would be a second, separate classroom.
CMD ["sh", "-c", "exec uvicorn pycampus.app:app --host 0.0.0.0 --port ${PORT} --workers 1 --proxy-headers --forwarded-allow-ips='*'"]
