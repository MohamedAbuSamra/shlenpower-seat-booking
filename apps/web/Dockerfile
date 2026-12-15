FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/contracts/package.json packages/contracts/package.json
RUN npm ci
COPY packages/contracts packages/contracts
COPY apps/web apps/web

ARG NEXT_PUBLIC_API_URL=http://localhost:8080
ARG NEXT_PUBLIC_POLL_INTERVAL_MS=1500
ARG NEXT_PUBLIC_SEAT_SECTIONS=A,B,C,D,E
ARG NEXT_PUBLIC_USER_ID_MAX=50
ARG NEXT_PUBLIC_MAX_SEATS_PER_HOLD=6
ARG NEXT_PUBLIC_HOLD_DURATION_MINUTES=10
ARG NEXT_PUBLIC_EVENT_NAME=Summer Concert
ARG NEXT_PUBLIC_DEFAULT_LOCALE=ar

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_POLL_INTERVAL_MS=$NEXT_PUBLIC_POLL_INTERVAL_MS \
    NEXT_PUBLIC_SEAT_SECTIONS=$NEXT_PUBLIC_SEAT_SECTIONS \
    NEXT_PUBLIC_USER_ID_MAX=$NEXT_PUBLIC_USER_ID_MAX \
    NEXT_PUBLIC_MAX_SEATS_PER_HOLD=$NEXT_PUBLIC_MAX_SEATS_PER_HOLD \
    NEXT_PUBLIC_HOLD_DURATION_MINUTES=$NEXT_PUBLIC_HOLD_DURATION_MINUTES \
    NEXT_PUBLIC_EVENT_NAME=$NEXT_PUBLIC_EVENT_NAME \
    NEXT_PUBLIC_DEFAULT_LOCALE=$NEXT_PUBLIC_DEFAULT_LOCALE

RUN npm run build --workspace=@shlenpower/contracts \
 && npm run build --workspace=@shlenpower/web

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ARG NEXT_PUBLIC_API_URL=http://localhost:8080
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
