FROM node:22-slim

WORKDIR /app

# Install production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source
COPY backend ./backend
COPY public ./public
COPY admin ./admin

# Ensure writable directories for SQLite and uploaded media
RUN mkdir -p database uploads/products uploads/categories uploads/banners uploads/brand uploads/blog uploads/misc

# Copy initial uploaded brand/product assets
COPY uploads ./uploads

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "backend/server.js"]
