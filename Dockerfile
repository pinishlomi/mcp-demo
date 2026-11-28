FROM node:22-slim

WORKDIR /app

# Copy package manifests first for better layer caching
COPY mcp-demo-client/package*.json ./mcp-demo-client/
COPY mcp-demo-mcp/package*.json ./mcp-demo-mcp/
COPY mcp-demo-server/package*.json ./mcp-demo-server/

# Install dependencies for all three projects
RUN npm --prefix mcp-demo-client ci
RUN npm --prefix mcp-demo-mcp ci
RUN npm --prefix mcp-demo-server ci

# Copy source code
COPY mcp-demo-client ./mcp-demo-client
COPY mcp-demo-mcp ./mcp-demo-mcp
COPY mcp-demo-server ./mcp-demo-server

# Build all three projects
RUN npm --prefix mcp-demo-client run build
RUN npm --prefix mcp-demo-mcp run build
RUN npm --prefix mcp-demo-server run build

WORKDIR /app/mcp-demo-server
ENV NODE_ENV=production
EXPOSE 4000

CMD ["node", "dist/server.js"]