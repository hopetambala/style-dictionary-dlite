FROM node:22-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json tsconfig*.json ./
COPY cli/ cli/
COPY build/ build/
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY preview/ preview/
COPY tokens/ tokens/
COPY assets/fonts/ assets/fonts/
RUN npm run build
# Only the root npm artifact and its runtime peers enter the service.
RUN mkdir /service && npm pack --ignore-scripts --pack-destination /service \
    && node -e 'const lock = require("./package-lock.json").packages; const deps = Object.fromEntries(Object.keys(lock[""].peerDependencies).map(name => [name, lock["node_modules/" + name].version])); require("fs").writeFileSync("/service/package.json", JSON.stringify({ private: true, dependencies: deps }));'
WORKDIR /service
RUN npm install --ignore-scripts --no-audit --no-fund ./*.tgz

FROM node:22-bookworm-slim
WORKDIR /service
COPY --from=build /service/node_modules ./node_modules
ENV NODE_ENV=production PORT=8080
USER node
EXPOSE 8080
CMD ["node", "node_modules/style-dictionary-dlite-tokens/lib/cli.js", "mcp", "--http", "--host", "0.0.0.0"]
