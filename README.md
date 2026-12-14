# Action! — backend boilerplate (NestJS microservices)

Backend starting point for **Action!**, a platform that connects people who work in the film industry
(actors, directors, screenwriters, crew, producers) with castings, projects and teams.

This is a **learning project**. The code works end to end, but its main purpose is to teach NestJS:
every NestJS building block (modules, providers, dependency injection, guards, pipes, interceptors,
filters, microservice transports, WebSockets, scheduling, testing...) is explained in comments
**right where it is used**. Start with the [learning path](#learning-path-where-to-read-what).

It is a **boilerplate**: there is no database, message broker, payment provider, file storage or
frontend yet. Every one of those is a small, clearly marked **fake adapter** behind an interface,
so the real thing can be plugged in later without touching the business logic
(see [Connecting real integrations](#connecting-real-integrations)).

---

## Contents

1. [Architecture](#architecture)
2. [Services](#services)
3. [Requirements](#requirements)
4. [Install](#install)
5. [Build and run](#build-and-run)
6. [Try it](#try-it)
7. [Tests and checks](#tests-and-checks)
8. [Project structure](#project-structure)
9. [How one request travels through the system](#how-one-request-travels-through-the-system)
10. [Learning path: where to read what](#learning-path-where-to-read-what)
11. [Connecting real integrations](#connecting-real-integrations)
12. [Configuration](#configuration)
13. [Docker](#docker)
14. [Troubleshooting](#troubleshooting)

---

## Architecture

The 20 backend services from *Backend Services.pdf* are built as **microservices**: 19 independent
Nest applications, plus two HTTP entry points. Each one is its own process, owns its own data and
can be deployed and scaled on its own.

```
   Web / mobile apps                     Admins / moderators
          |  HTTPS (REST)    WebSocket          |  HTTPS (REST)
          v                      |              v
 +-----------------+             |     +-----------------+
 |   api-gateway   |             |     |    admin-api    |      (service 20: back office)
 |  :3000  /api/v1 |             |     |  :3100 /admin/v1|
 +--------+--------+             |     +--------+--------+
          |  request/response (TCP; RabbitMQ later)  |
          v                      v                   v
 +------------------------------------------------------------------------------+
 | auth | users | projects | castings | applications | messaging (:3200 chat)   |
 | bookmarks | aggregation | parser | verification | moderation | reviews        |
 | search | recommendation | notification | payments | entitlements | media      |
 | analytics                                    (TCP ports 4001-4019)           |
 +------------------------------------------------------------------------------+
          ^                                                       |
          +---------------- domain events (fire-and-forget) ------+
```

Two kinds of communication between services:

| Style | NestJS API | Used for | Example |
|---|---|---|---|
| **Request / response** | `ClientProxy.send()` + `@MessagePattern()` | The caller needs an answer | gateway asks castings-service for a casting |
| **Events** | `ClientProxy.emit()` + `@EventPattern()` | "Something happened", anyone may react | `castings.casting.published` reaches search, recommendation, bookmarks and analytics |

The main data flow from the pitch document is implemented as an event chain:

```
aggregation --post.ingested--> parser (normalise + dedup) --casting.extracted--> castings
castings --casting.submitted--> moderation (scam detector) --decision--> castings
castings --casting.published--> search index, recommendation (matching), bookmarks (saved searches), analytics
recommendation --matches.found--> notification --in-app--> messaging --WebSocket--> the user's phone
```

Which service listens to which event is declared in one place:
[libs/contracts/src/event-subscriptions.ts](libs/contracts/src/event-subscriptions.ts).

**Why microservices and not a monolith?** The platform has clearly separate domains with different
load and failure profiles (crawling and parsing, real-time chat, payments, search). Separate
services let each one scale and fail independently and be owned by different people. The price is
more moving parts, which this boilerplate keeps manageable with shared contracts
(`libs/contracts`), shared infrastructure code (`libs/common`) and one command to run everything.

---

## Services

| # (PDF) | App | Port | Responsibility |
|---|---|---|---|
| — | `api-gateway` | HTTP 3000 | Public REST API: auth check, validation, rate limits, Swagger; forwards to services |
| 20 | `admin-api` | HTTP 3100 | Back office: moderation queue, verification, blocking users, aggregation tools, analytics |
| 1 | `auth-service` | TCP 4001 | Sign-up, login, JWT access + refresh tokens (rotation), roles, OAuth placeholder |
| 2 | `users-service` | TCP 4002 | Role-based profiles, media links, profile completeness |
| 3 | `projects-service` | TCP 4003 | Project cards, team members, open positions |
| 4 | `castings-service` | TCP 4004 | Castings / job posts, lifecycle (review → published → closed) — **reference service** |
| 5 | `applications-service` | TCP 4005 | Apply, shortlist, accept/reject, withdraw, status history |
| 6 | `messaging-service` | TCP 4006 + WS 3200 | Conversations, real-time chat over Socket.IO, live notifications |
| 7 | `bookmarks-service` | TCP 4007 | Bookmarks, saved searches (alerts on new matching castings) |
| 8 | `aggregation-service` | TCP 4008 | Source connectors (Telegram, Facebook, Instagram, partner feed), scheduler, crawl queue |
| 9 | `parser-service` | TCP 4009 | Turns raw posts into casting cards, normalises city/pay/dates, deduplicates |
| 10 | `verification-service` | TCP 4010 | Verified badge: automatic link checks + manual review |
| 11 | `moderation-service` | TCP 4011 | Review queue, scam/spam detection, reports, blocking |
| 12 | `reviews-service` | TCP 4012 | Ratings and reviews after collaboration |
| 13 | `search-service` | TCP 4013 | Faceted search index, kept in sync by events |
| 14 | `recommendation-service` | TCP 4014 | Personal feed, boost-aware ranking, "new match" detection |
| 15 | `notification-service` | TCP 4015 | In-app, push, email, Telegram channels, preferences, daily digests |
| 16 | `payments-service` | TCP 4016 | Checkout for subscriptions and boosts, signed webhooks |
| 17 | `entitlements-service` | TCP 4017 | Plans → features, active boosts, boost expiry |
| 18 | `media-service` | TCP 4018 | Pre-signed uploads, processing queue (thumbnails, transcoding) |
| 19 | `analytics-service` | TCP 4019 | Event tracking, KPIs vs. the 2026 targets |

All data is kept **in memory**: restarting a service forgets its data.

---

## Requirements

- **Node.js 22.12 or newer** (developed and tested with Node 24). Check with `node -v`.
- npm (comes with Node).
- Nothing else: no database, no Docker, no broker are needed to run the boilerplate.

Main libraries: NestJS 12, TypeScript 6, Rspack (the Nest CLI's default bundler), Jest 30, Socket.IO 4.

---

## Install

```bash
cd backend
npm install
```

Optional: copy the example configuration. Every value has a working default, so this is only
needed when you want to change something.

```bash
cp .env.example .env          # macOS / Linux
copy .env.example .env        # Windows (cmd / PowerShell)
```

---

## Build and run

### Run everything (recommended)

```bash
npm run build        # type-check + compile all 21 apps into dist/
npm run start:all    # start all 21 apps in this terminal (Ctrl+C stops them all)
```

Each log line is prefixed with the app's name. After a few seconds you should see
`api-gateway listening on http://localhost:3000/api`.

> The whole system is about 21 Node processes and needs roughly 1.5–2 GB of RAM.

### Run only some apps

```bash
npm run start:all -- api-gateway auth-service castings-service
```

Anything that needs a service that is not running answers **503 Service Unavailable**
("castings-service is unavailable. Is it running?"), which is itself a good lesson in how
microservices fail.

### Work on one app with auto-reload

```bash
npm run start:dev -- castings-service     # nest start --watch castings-service
```

The Nest CLI rebuilds and restarts the app whenever you save a file. Run the other apps with
`npm run start:all -- <names>` in a second terminal.

### All scripts

| Script | What it does |
|---|---|
| `npm run build` | `typecheck`, then `nest build --all` |
| `npm run build:app -- <app>` | Build one app |
| `npm run typecheck` | TypeScript check of the whole monorepo (Rspack only strips types) |
| `npm run start:all [-- apps...]` | Start built apps (all, or the ones named) |
| `npm run start:app -- <app>` | Build and start one app |
| `npm run start:dev -- <app>` | Start one app in watch mode |
| `npm run demo` | End-to-end demo against the running system |
| `npm test` | Unit tests (Jest) |
| `npm run format` | Prettier |

---

## Try it

With `npm run start:all` running:

### 1. Run the end-to-end demo

In a second terminal:

```bash
npm run demo
```

It plays a whole story through the public API, the admin API and the chat WebSocket, and prints
what happens:

1. a director and an actor sign up; the actor fills in a profile;
2. the director posts a casting → automatic moderation → published → indexed and matched;
3. the actor finds it in search and in the personal feed and gets a "new casting for you" notification;
4. the actor applies, the director shortlists, the actor gets a **live** notification on the socket;
5. they chat in real time over WebSocket;
6. a scam casting is held for review and an admin rejects it; an actor is refused by the admin API (403);
7. the actor buys PRO, the director boosts the casting (checkout + signed webhook → entitlements);
8. the actor uploads a headshot (pre-signed URL → processing queue → ready);
9. the admin runs the aggregation pipeline (crawl → parse → dedup → moderate → publish);
10. the admin reads the KPIs against the 2026 targets.

Watch the first terminal while it runs: you can see the requests and events travel between services.

### 2. Explore the API in the browser

- Public API docs (Swagger UI): <http://localhost:3000/docs>
- Admin API docs: <http://localhost:3100/admin/docs>
- Health of all services: <http://localhost:3000/api/health/services>

In Swagger: call `POST /api/v1/auth/register` (or `/auth/login`), copy `accessToken`,
click **Authorize** and paste it. Now you can call the protected endpoints.

A development **admin** account is created at startup (only when `NODE_ENV` is not `production`):
`admin@action.local` / `admin-password`. Log in with it through the public API, then use the token
in the admin API docs.

### 3. From the command line

PowerShell (Windows):

```powershell
$body = @{ email = 'me@example.com'; password = 'password123'; displayName = 'Me'; role = 'actor' } | ConvertTo-Json
$auth = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/v1/auth/register -ContentType 'application/json' -Body $body
Invoke-RestMethod -Uri http://localhost:3000/api/v1/users/me/profile -Headers @{ Authorization = "Bearer $($auth.accessToken)" }
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/search?text=actor"
```

bash (macOS / Linux / Git Bash):

```bash
curl -s -X POST http://localhost:3000/api/v1/auth/register \
  -H 'content-type: application/json' \
  -d '{"email":"me@example.com","password":"password123","displayName":"Me","role":"actor"}'
curl -s "http://localhost:3000/api/v1/search?text=actor"
```

### 4. The real-time chat

Connect a Socket.IO client to `ws://localhost:3200/chat` with `auth: { token: '<accessToken>' }`.
Emit `message:send` with `{ conversationId, body }` (the reply is the saved message);
listen for `message:new` and `notification`. See `scripts/demo.mjs`, step "They chat in real time".

---

## Tests and checks

```bash
npm run typecheck    # TypeScript, whole monorepo
npm test             # Jest unit tests
```

Example tests to copy from:

- [apps/auth-service/src/auth.service.spec.ts](apps/auth-service/src/auth.service.spec.ts) — testing a
  provider with `Test.createTestingModule()`, replacing dependencies with fakes (`useValue`).
- [apps/applications-service/src/application-status.policy.spec.ts](apps/applications-service/src/application-status.policy.spec.ts) —
  plain function, no Nest needed.

`npm run demo` against the running system is the end-to-end check.

---

## Project structure

```
backend/
├── apps/                          one folder per deployable app (Nest "monorepo mode")
│   ├── api-gateway/src/           public REST API: one feature module per domain
│   │   ├── main.ts                bootstrap: prefix, versioning, CORS, ValidationPipe, Swagger
│   │   ├── app.module.ts          root module: global guards, middleware, feature modules
│   │   ├── castings/              ← the most commented gateway module
│   │   └── auth/ users/ projects/ applications/ messaging/ bookmarks/ trust/
│   │       discovery/ notifications/ payments/ media/ analytics/ health/ middleware/
│   ├── admin-api/src/             back office REST API (service 20)
│   ├── castings-service/src/      ← REFERENCE microservice, read this one first
│   │   ├── main.ts                createMicroservice()
│   │   ├── castings.module.ts     wiring (DI)
│   │   ├── castings.controller.ts @MessagePattern / @EventPattern handlers
│   │   ├── castings.service.ts    business logic
│   │   └── castings.repository.ts storage port + in-memory adapter
│   └── <18 more services>/src/    same shape: main, module, controller, service, repository, adapters
├── libs/
│   ├── contracts/src/             what services agree on (no logic)
│   │   ├── services.ts            service names, ports, addresses
│   │   ├── patterns.ts            request/response message names
│   │   ├── events.ts              domain events + their payload types
│   │   ├── event-subscriptions.ts which service listens to which event
│   │   ├── models.ts / enums.ts   shared data shapes
│   │   └── dto/                   validated input classes (class-validator + Swagger)
│   └── common/src/                shared NestJS infrastructure
│       ├── auth/                  JWT guard, roles guard, @Public/@Roles/@CurrentUser
│       ├── bootstrap/             bootstrapMicroservice(), log levels
│       ├── clients/               ServiceClientsModule (ClientProxy wrapper with timeouts + errors)
│       ├── config/                @nestjs/config setup, typed config namespaces, .env loading
│       ├── events/                EventBus (publish domain events)
│       ├── health/                health-check handler every service has
│       ├── interceptors/          RPC logging
│       ├── persistence/           Repository port + in-memory implementation
│       ├── queue/                 JobQueue port + in-memory implementation (BullMQ later)
│       ├── rpc/                   error format across services + exception filter
│       └── transport/             TCP / RabbitMQ options in one place
├── scripts/
│   ├── start-all.mjs              run many apps in one terminal
│   └── demo.mjs                   end-to-end demo
├── nest-cli.json                  monorepo: projects, builder (rspack)
├── tsconfig.json                  compiler options + path aliases @app/common, @app/contracts
├── jest.config.ts
├── .env.example
├── Dockerfile / docker-compose.yml / .dockerignore
└── package.json
```

`@app/common` and `@app/contracts` are **path aliases** (see `tsconfig.json`), not npm packages:
`import { EventBus } from '@app/common'` reads `libs/common/src/index.ts`.

---

## How one request travels through the system

`POST /api/v1/castings` with a JSON body and a `Bearer` token:

1. **Middleware** — `RequestLoggerMiddleware` stamps a request id and logs the request when it ends.
2. **Guards** (global, in order) — `ThrottlerGuard` (rate limit) → `JwtAuthGuard` (valid token?
   puts the user on `request.user`) → `RolesGuard` (`@Roles([...])` on the route: director, producer,
   screenwriter or admin).
3. **Pipes** — the global `ValidationPipe` turns the JSON into a `CreateCastingDto` and validates it
   (400 with a list of problems if not valid).
4. **Controller** — `CastingsController.create()` reads the user with `@CurrentUser('id')` and calls
   `castings.send('castings.create', { ownerId, data })`.
5. **Transport** — `ServiceClient` sends the message over TCP to castings-service and waits
   (with a timeout).
6. **castings-service** — the `@MessagePattern('castings.create')` handler calls `CastingsService`,
   which saves the casting as *pending review* and **publishes** `castings.casting.submitted`.
7. **Events** — moderation-service scores the text; a clean casting is approved, an event goes back,
   castings-service publishes it, and search, recommendation, bookmarks and analytics react.
8. **Errors** — if a service throws `NotFoundException`, the RPC exception filter sends
   `{ statusCode: 404, message, service }` back, and the gateway turns it into a real HTTP 404.

---

## Learning path: where to read what

Suggested reading order:

1. `libs/contracts/src/services.ts`, `patterns.ts`, `events.ts` — the vocabulary (plain TypeScript).
2. **castings-service**: `main.ts` → `castings.module.ts` → `castings.controller.ts` →
   `castings.service.ts` → `castings.repository.ts`. Most detailed comments are here.
3. `libs/common/src/bootstrap/bootstrap-microservice.ts` — what every service's `main.ts` does.
4. **api-gateway**: `main.ts` → `app.module.ts` → `castings/castings.controller.ts`.
5. `libs/common/src/auth/` — guards and custom decorators.
6. `libs/common/src/clients/` and `libs/common/src/events/` — dynamic modules, providers, tokens.
7. `libs/common/src/rpc/` — error handling across services.
8. Specials: messaging (hybrid app + WebSockets), aggregation (scheduler + queue), notification
   (several implementations of one interface), payments (webhooks), admin-api (composed decorators).
9. Tests: `auth.service.spec.ts`.

### NestJS concept → file

| Concept | Where to see it |
|---|---|
| Module (`@Module`: imports, controllers, providers, exports) | `apps/castings-service/src/castings.module.ts` |
| Bootstrapping an HTTP app (`NestFactory.create`) | `apps/api-gateway/src/main.ts` |
| Bootstrapping a microservice (`NestFactory.createMicroservice`) | `libs/common/src/bootstrap/bootstrap-microservice.ts` |
| Hybrid app (HTTP/WebSocket + microservice in one process) | `apps/messaging-service/src/main.ts` |
| HTTP controller (`@Controller`, `@Get`, `@Post`, `@Param`, `@Body`, `@Query`, `@HttpCode`) | `apps/api-gateway/src/castings/castings.controller.ts` |
| Message & event handlers (`@MessagePattern`, `@EventPattern`, `@Payload`, `@Ctx`) | `apps/castings-service/src/castings.controller.ts` |
| Provider and dependency injection (`@Injectable`, constructor injection) | `apps/castings-service/src/castings.service.ts` |
| Abstract class as injection token, `useClass` (ports & adapters) | `apps/castings-service/src/castings.repository.ts`, `libs/common/src/persistence/repository.ts` |
| Custom tokens, `@Inject`, `useFactory`, `useValue`, `inject` | `libs/common/src/clients/service-clients.module.ts`, `libs/common/src/events/event-bus.module.ts` |
| Several implementations of one interface | `apps/notification-service/src/notification.module.ts`, `apps/aggregation-service/src/aggregation.module.ts` |
| Dynamic modules (`forRoot` / `register`), global modules | `libs/common/src/config/shared-config.module.ts`, `libs/common/src/events/event-bus.module.ts`, `libs/common/src/health/health.module.ts` |
| Configuration (`@nestjs/config`, `registerAs`, `ConfigType`, validation) | `libs/common/src/config/configs.ts`, `shared-config.module.ts` |
| Guards, `APP_GUARD`, `Reflector`, route metadata | `libs/common/src/auth/jwt-auth.guard.ts`, `roles.guard.ts`, `apps/api-gateway/src/app.module.ts` |
| Custom decorators (`SetMetadata`, `Reflector.createDecorator`, `createParamDecorator`) | `libs/common/src/auth/decorators.ts` |
| Composed decorators (`applyDecorators`) | `apps/admin-api/src/admin-controller.decorator.ts` |
| Pipes: `ValidationPipe`, DTOs, class-validator / class-transformer | `apps/api-gateway/src/main.ts`, `libs/contracts/src/dto/common.dto.ts`, `castings.dto.ts` |
| Built-in pipes (`ParseUUIDPipe`, `ParseEnumPipe`), `@Transform` | `apps/api-gateway/src/castings/castings.controller.ts`, `apps/admin-api/src/controllers/moderation.controller.ts`, `apps/api-gateway/src/notifications/notifications.controller.ts` |
| Interceptors | `libs/common/src/interceptors/rpc-logging.interceptor.ts` |
| Exception filters (RPC and WebSocket) | `libs/common/src/rpc/all-rpc-exceptions.filter.ts`, `apps/messaging-service/src/ws-exceptions.filter.ts` |
| Middleware (`NestMiddleware`, `MiddlewareConsumer`) | `apps/api-gateway/src/middleware/request-logger.middleware.ts` |
| Lifecycle hooks (`OnModuleInit`, `OnApplicationBootstrap`, `OnApplicationShutdown`) | `apps/aggregation-service/src/aggregation.service.ts`, `apps/auth-service/src/admin.seeder.ts`, `libs/common/src/events/event-bus.ts` |
| Microservice clients (`ClientsModule`, `ClientProxy.send/emit`), transports | `libs/common/src/clients/`, `libs/common/src/transport/transport.factory.ts` |
| WebSocket gateway (`@WebSocketGateway`, `@SubscribeMessage`, `@ConnectedSocket`, `@WebSocketServer`) | `apps/messaging-service/src/chat.gateway.ts` |
| Task scheduling (`@nestjs/schedule`, `@Cron`) | `apps/aggregation-service/src/aggregation.scheduler.ts`, `apps/notification-service/src/digest.scheduler.ts`, `apps/entitlements-service/src/boost-expiry.scheduler.ts` |
| `ModuleRef` (resolve providers at runtime) | `apps/api-gateway/src/health/health.controller.ts` |
| Global prefix, URI versioning, `VERSION_NEUTRAL`, CORS | `apps/api-gateway/src/main.ts`, `health/health.controller.ts` |
| OpenAPI / Swagger (`@nestjs/swagger`) | `apps/api-gateway/src/main.ts`, any controller and DTO |
| Rate limiting (`@nestjs/throttler`, `@Throttle`, `@SkipThrottle`) | `apps/api-gateway/src/app.module.ts`, `auth/auth.controller.ts`, `payments/webhooks.controller.ts` |
| Raw request body, webhooks | `apps/api-gateway/src/payments/webhooks.controller.ts`, `apps/payments-service/src/providers/fake-stripe.provider.ts` |
| JWT (`@nestjs/jwt`) | `libs/common/src/auth/jwt-shared.module.ts`, `apps/auth-service/src/token.service.ts` |
| Testing (`@nestjs/testing`) | `apps/auth-service/src/auth.service.spec.ts` |

---

## Connecting real integrations

Every external dependency hides behind an abstract class (the **port**). The fake (the **adapter**)
is chosen in the service's module with `{ provide: Port, useClass: FakeAdapter }`. To connect the
real thing, write a new class that extends the same port and change that one line. Business logic
and tests stay as they are.

| Concern | Today (fake) | Where | Replace with |
|---|---|---|---|
| Database | `InMemoryRepository` subclasses | `libs/common/src/persistence/repository.ts`, each `*.repository.ts` | PostgreSQL via TypeORM / Prisma / MikroORM, one database per service |
| Service transport | TCP, addresses from env vars | `libs/common/src/transport/transport.factory.ts` | `TRANSPORT=rmq` (RabbitMQ options are wired in, not yet tried against a broker) or Kafka / NATS |
| Event delivery | `DirectFanOutEventBus` (sends to each subscriber) | `libs/common/src/events/event-bus.ts` | Broker exchange / topic: subscribers bind their own queues, events survive restarts |
| Background jobs | `InMemoryJobQueue` | `libs/common/src/queue/job-queue.ts` | BullMQ (`@nestjs/bullmq`) + Redis |
| OAuth sign-in | 501 placeholder | `apps/auth-service/src/auth.service.ts` (`getOAuthUrl`) | Passport strategies (`@nestjs/passport`) or an identity provider |
| Source connectors | Sample posts | `apps/aggregation-service/src/connectors/` | Telegram API, Meta Graph API, partner feeds |
| Casting extraction | Rule-based parser | `apps/parser-service/src/casting-text.parser.ts` | ML / LLM extractor implementing `CastingTextParser` |
| Identity checks | Manual review | `apps/verification-service/src/identity.provider.ts` | KYC provider |
| Search | In-memory index | `apps/search-service/src/search-index.ts` | OpenSearch / Elasticsearch / Meilisearch / Typesense |
| Ranking | Weighted rules | `apps/recommendation-service/src/ranking.strategy.ts` | ML model |
| Notifications | Log-only channels | `apps/notification-service/src/channels/` | FCM / APNs, SES / SendGrid, Telegram Bot API |
| Payments | Fake checkout + HMAC webhooks | `apps/payments-service/src/providers/` | Stripe SDK (`stripe.webhooks.constructEvent`) |
| File storage & processing | Fake pre-signed URLs, simulated processor | `apps/media-service/src/storage.provider.ts`, `media.processor.ts` | S3 pre-signed URLs, ffmpeg / AWS MediaConvert workers |
| Analytics storage | In-memory counters | `apps/analytics-service/src/analytics.store.ts` | ClickHouse / BigQuery / PostHog |
| Scaling WebSockets | One messaging instance | `apps/messaging-service` | Socket.IO Redis adapter |
| Frontends | — | — | Web / mobile apps call `api-gateway` and the chat socket |

A new service: copy `apps/castings-service`, add it to `nest-cli.json` (projects), to `ServiceName`
and `DEFAULT_SERVICE_PORTS` in `libs/contracts/src/services.ts`, and to `docker-compose.yml`.

---

## Configuration

All settings are environment variables with development defaults. The full list, with
explanations, is in [.env.example](.env.example). The most important:

| Variable | Default | Meaning |
|---|---|---|
| `TRANSPORT` | `tcp` | `tcp` or `rmq` (RabbitMQ; needs `npm i amqplib amqp-connection-manager` and a broker) |
| `<NAME>_SERVICE_HOST` / `_PORT` | `127.0.0.1` / 4001–4019 | Where a service runs, e.g. `CASTINGS_SERVICE_HOST` |
| `JWT_SECRET` | dev value | **Required** in production |
| `API_GATEWAY_PORT` / `ADMIN_API_PORT` / `MESSAGING_REALTIME_PORT` | 3000 / 3100 / 3200 | HTTP ports |
| `LOG_LEVELS` | `fatal,error,warn,log` | Add `debug,verbose` for more detail |
| `NODE_ENV` | `development` | `production` disables the dev admin account and requires `JWT_SECRET` |

---

## Docker

A starting point for running everything in containers is included:

```bash
docker compose up --build
```

- `Dockerfile` builds **one image** with all apps; `docker-compose.yml` starts 21 containers from it,
  each running one app, and publishes only ports 3000, 3100 and 3200.
- For production, build one image per app: `docker build --build-arg APP=castings-service .`
- `docker-compose.yml` contains commented-out RabbitMQ, PostgreSQL and Redis for later.

The Docker files have not been run yet; treat them as a template and test them before relying on them.

---

## Troubleshooting

**`EADDRINUSE: address already in use`** — an app from an earlier run is still running.
Stop it, or find what holds the port:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 4004 | Select-Object OwningProcess
```

```bash
lsof -i :4004     # macOS / Linux
```

**503 "X is unavailable. Is it running?"** — that service is not started. Use `npm run start:all`
or add it to the list of apps you start.

**504 "X did not answer ... in time"** — the service is running but slow or stuck (the gateway waits
`RPC_TIMEOUT_MS`, 5000 ms by default; raise it while debugging with breakpoints).

**502 "X failed to handle ..."** — the service crashed while handling the message; its own log
shows the stack trace.

**Changes are not picked up** — `start:all` runs the compiled code in `dist/`. Run `npm run build`
again, or use `npm run start:dev -- <app>` for the app you are changing.

**Slow install or file-lock errors in a synced folder (OneDrive, Dropbox, iCloud)** — `node_modules`
contains tens of thousands of files. Exclude the folder from syncing or keep the project outside
the synced folder.

**`ExperimentalWarning: VM Modules`** when running tests — expected: NestJS 12 ships ES modules
and Jest needs that Node flag to load them.
