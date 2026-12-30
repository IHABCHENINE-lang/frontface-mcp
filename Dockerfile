FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY lib.js mcp.js server.js ./
ENV PORT=3000
EXPOSE 3000
USER node
CMD ["node", "server.js"]
