# Backend Rules — TempMail Backend (NestJS)

> These rules define the coding standards, architectural patterns, and best practices
> for the TempMail NestJS backend. Every code change **must** follow these rules.

---

## 1. Tech Stack & Tooling

| Layer          | Technology                                      |
| -------------- | ----------------------------------------------- |
| Runtime        | Node.js (ES2023 target)                         |
| Framework      | NestJS 11 (modular monolith)                    |
| Language       | TypeScript 5 — strict null checks enabled       |
| ORM            | Prisma 5 (`@prisma/client`)                     |
| Cache / Queue  | Redis via `ioredis`                              |
| Auth           | JWT (`@nestjs/jwt`) + OAuth (Google, GitHub)     |
| Validation     | `class-validator` + `class-transformer`          |
| API Docs       | Swagger (`@nestjs/swagger`)                      |
| Rate Limiting  | `@nestjs/throttler` with Redis storage           |
| Email          | Brevo (`@getbrevo/brevo`)                        |
| Payments       | Razorpay                                         |
| Build          | SWC compiler via NestJS CLI                      |
| Package Mgr    | **pnpm** (always use `pnpm`, never `npm`/`yarn`) |
| Linting        | ESLint 9 flat config + Prettier                  |
| Testing        | Jest + Supertest                                 |
| Monitoring     | New Relic APM                                    |
| Deployment     | Docker + Render                                  |

---

## 2. Project Architecture

```
src/
├── main.ts              # Bootstrap, Swagger, CORS, global pipes
├── app.module.ts         # Root module — imports all feature modules
├── common/               # Shared layer (cross-cutting concerns)
│   ├── constants/        # App-wide constants
│   ├── decorators/       # Custom decorators (@Public, @CurrentUser, etc.)
│   ├── enums/            # Shared enums
│   ├── filters/          # Global exception filters
│   ├── guards/           # Auth guards (JWT, roles)
│   ├── types/            # Shared TypeScript types/interfaces
│   └── index.ts          # Barrel export for entire common layer
├── config/               # Typed configuration files (registerAs pattern)
│   ├── app.config.ts
│   ├── jwt.config.ts
│   ├── redis.config.ts
│   ├── ... (one file per config namespace)
│   └── index.ts          # Barrel export
├── modules/              # Feature modules (domain-driven)
│   ├── auth/             # Auth module
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── dto/          # Request DTOs
│   │   ├── oauth/        # OAuth sub-module
│   │   ├── token/        # Token sub-module
│   │   ├── user/         # User sub-module (repository pattern)
│   │   └── index.ts      # Barrel export
│   ├── email/
│   ├── mail/
│   ├── payment/
│   └── health/
├── prisma/               # PrismaModule + PrismaService
└── redis/                # RedisModule + RedisService
```

### Key Architecture Rules

1. **Modular Monolith** — every domain lives under `src/modules/<domain>/`.
2. **Single Responsibility** — one module, one controller, one primary service per domain.
3. **Shared code** lives in `src/common/`, **never** in feature modules.
4. **Infrastructure services** (`Prisma`, `Redis`) are standalone modules at `src/prisma/` and `src/redis/`.
5. **Config** uses NestJS `registerAs` factories at `src/config/`.
6. **No circular imports** — enforce a strict dependency tree: `common → config → infrastructure → modules`.

---

## 3. Naming Conventions

### Files

| Type           | Pattern                          | Example                    |
| -------------- | -------------------------------- | -------------------------- |
| Module         | `<domain>.module.ts`             | `auth.module.ts`           |
| Controller     | `<domain>.controller.ts`         | `auth.controller.ts`       |
| Service        | `<domain>.service.ts`            | `auth.service.ts`          |
| DTO            | `<action>.dto.ts`                | `login.dto.ts`             |
| Guard          | `<name>.guard.ts`                | `jwt-auth.guard.ts`        |
| Decorator      | `<name>.decorator.ts`            | `current-user.decorator.ts`|
| Filter         | `<name>.filter.ts`               | `http-exception.filter.ts` |
| Config         | `<namespace>.config.ts`          | `redis.config.ts`          |
| Constant       | `<scope>.constant.ts`            | `auth.constant.ts`         |
| Type/Interface | `<scope>.type.ts`                | `auth.type.ts`             |
| Enum           | `<scope>.enum.ts`                | `plan.enum.ts`             |
| Barrel         | `index.ts`                       | Always named `index.ts`    |

### Code

| Element               | Convention         | Example                      |
| --------------------- | ------------------ | ---------------------------- |
| Classes                | PascalCase         | `AuthController`            |
| Interfaces (exported)  | Prefix with `I`    | `ICurrentUser`              |
| Type aliases           | PascalCase         | `TokenPayload`              |
| Enums                  | PascalCase         | `OAuthProvider`             |
| Enum members           | UPPER_SNAKE_CASE   | `GOOGLE`, `GITHUB`          |
| Functions / Methods    | camelCase          | `refreshToken()`            |
| Variables              | camelCase          | `accessToken`               |
| Constants              | UPPER_SNAKE_CASE   | `MAX_LOGIN_ATTEMPTS`        |
| Private members        | prefix `_` or use `private` keyword | `private readonly prisma` |
| Config keys (env)      | UPPER_SNAKE_CASE   | `JWT_SECRET`                |

---

## 4. Module Structure Rules

### Every Feature Module MUST Have

```
modules/<domain>/
├── <domain>.module.ts        # @Module decorator — imports, providers, exports
├── <domain>.controller.ts    # Thin controller — delegates to service
├── <domain>.service.ts       # Business logic — sole owner of domain logic
├── dto/                      # All request DTOs in a sub-folder
│   └── index.ts              # Barrel export
├── index.ts                  # Barrel export for the module
└── <sub-domain>/             # Optional sub-modules for complex domains
```

### Controller Rules

- **Thin controllers** — zero business logic. Only: validate input → call service → return response.
- Use `@HttpCode()` explicitly for non-201 POST responses.
- Use `@Public()` decorator on routes that skip JWT auth.
- Every endpoint must have `@ApiOperation()`, `@ApiResponse()` Swagger decorators.
- Use `@ApiBearerAuth('JWT-auth')` on protected endpoints.
- Group controllers with `@ApiTags('<Domain>')`.

### Service Rules

- Services contain **all** business logic.
- Inject dependencies via constructor (`private readonly`).
- Return **plain objects / DTOs**, never Prisma model instances directly.
- Throw NestJS HTTP exceptions (`BadRequestException`, `UnauthorizedException`, etc.)  — never raw `Error`.
- Keep methods focused — max one responsibility per method.

### DTO Rules

- Use `class-validator` decorators for validation (`@IsEmail`, `@IsString`, `@MinLength`, etc.).
- Use `class-transformer` for transformation when needed.
- Use `@ApiProperty()` and `@ApiPropertyOptional()` on all DTO fields for Swagger.
- Group related DTOs in `dto/index.ts` barrel.
- DTO class names: `<Action>Dto` — e.g., `RegisterDto`, `LoginDto`.

---

## 5. Common Layer Rules

### Barrel Exports (index.ts)

**Every directory** must have an `index.ts` that re-exports its contents:

```typescript
// src/common/index.ts
export * from './constants';
export * from './decorators';
export * from './filters';
export * from './guards';
export * from './types';
export * from './enums';
```

**Import from barrels**, never from individual files:

```typescript
// ✅ Good
import { Public, CurrentUser, ICurrentUser } from '../../common/decorators';

// ❌ Bad
import { Public } from '../../common/decorators/public.decorator';
```

### Custom Decorators

- Place in `src/common/decorators/`.
- Export via barrel.
- Use `createParamDecorator` for parameter decorators.
- Use `SetMetadata` for metadata decorators.

### Guards

- Place in `src/common/guards/`.
- Extend `CanActivate`.
- The global JWT guard should respect `@Public()` metadata.

### Filters

- Global exception filter lives in `src/common/filters/`.
- Must format all error responses consistently:
  ```json
  {
    "statusCode": 400,
    "message": "Descriptive error message",
    "error": "Bad Request"
  }
  ```

---

## 6. Configuration

- One config file per namespace in `src/config/`.
- Use `registerAs()` factory pattern:
  ```typescript
  export default registerAs('redis', () => ({
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT, 10),
  }));
  ```
- Barrel export all configs from `src/config/index.ts`.
- Access via `@Inject(configKey.KEY)` or `ConfigService.get()`.
- **Never** access `process.env` directly outside of config files.

---

## 7. Database (Prisma)

- Schema lives at `prisma/schema.prisma`.
- Use the shared `PrismaService` from `src/prisma/`.
- **Never** import `PrismaClient` directly — always inject `PrismaService`.
- Run migrations with `pnpm db:migrate:dev` (development) or `pnpm db:migrate` (production).
- Use `pnpm db:generate` after schema changes.
- Use `select` or `omit` to avoid leaking sensitive fields (e.g., `password_hash`).
- Name models in PascalCase (`User`, `Mailbox`), fields in camelCase.
- Use `@map`/`@@map` for snake_case table/column names if needed.

---

## 8. Redis

- Use the shared `RedisService` from `src/redis/`.
- **All Redis keys** must be prefixed with a namespace: `<module>:<entity>:<id>`.
  - Example: `auth:token:blacklist:<token>`, `mail:inbox:<mailboxId>`.
- Always set a **TTL** on every key — no keys without expiry.
- Use `RedisService` methods — don't create raw `ioredis` instances.
- Add TSDoc to any public `RedisService` method.

---

## 9. Security

- **Never** log or return secrets, tokens, or password hashes.
- Passwords hashed with `bcrypt` (minimum 10 salt rounds).
- JWT tokens: short-lived access tokens + long-lived refresh tokens.
- Always validate and sanitize input via DTO + `ValidationPipe`.
- Enable global `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`.
- Rate limiting via `@nestjs/throttler` — configure per-route overrides with `@Throttle()`.
- Use `@SkipThrottle()` sparingly and only on public OAuth endpoints.
- CORS must be configured in `main.ts` — whitelist frontend origin exclusively.

---

## 10. Error Handling

- Use NestJS built-in exceptions: `BadRequestException`, `UnauthorizedException`, `NotFoundException`, `ConflictException`, `ForbiddenException`, `InternalServerErrorException`.
- **Never** throw raw `Error` or generic `HttpException` without a clear message.
- Catch Prisma-specific errors (`PrismaClientKnownRequestError`) and translate to proper HTTP exceptions.
- All error responses must include a human-readable `message`.
- Log errors server-side before throwing (use NestJS `Logger`).

---

## 11. API Design

- RESTful naming: `POST /auth/register`, `GET /auth/me`, `PUT /auth/settings`.
- Use proper HTTP methods: `GET` (read), `POST` (create/action), `PUT` (update), `DELETE` (remove).
- Use `@HttpCode()` for non-default status codes.
- Group all endpoints under a controller prefix: `@Controller('<domain>')`.
- Version APIs if needed via prefix — currently unversioned.
- Response shape conventions:
  - **Success**: `{ message: string, data?: any }`
  - **Error**: `{ statusCode: number, message: string, error: string }`

---

## 12. Formatting & Linting

- **Prettier** config (`.prettierrc`):
  - `singleQuote: true`
  - `trailingComma: "all"`
- **ESLint** flat config (`eslint.config.mjs`):
  - Extends: `@eslint/js` recommended, `typescript-eslint` recommended type-checked, `prettier`.
  - `no-explicit-any: off`
  - `no-floating-promises: warn`
  - `no-unsafe-argument: warn`
- Run `pnpm lint` before committing.
- Run `pnpm format` to auto-fix formatting.

---

## 13. Documentation

- **TSDoc** on all public classes and methods:
  ```typescript
  /**
   * Registers a new user and sends a verification email.
   * @param email - User's email address
   * @param password - User's chosen password
   * @param name - User's display name
   * @returns Created user object with auth tokens
   * @throws ConflictException if email already exists
   */
  ```
- **Controller class-level** doc comments explaining the controller's purpose.
- **Swagger decorators** on every endpoint (`@ApiOperation`, `@ApiResponse`).
- **README.md** in the backend root for setup/architecture overview.

---

## 14. Testing

- Test files: `<name>.spec.ts` co-located with the source file.
- E2E tests in `test/` directory.
- Use `@nestjs/testing` for unit tests.
- Mock external services (`PrismaService`, `RedisService`, `ConfigService`).
- Run: `pnpm test` (unit), `pnpm test:e2e` (integration).
- Minimum expectations:
  - All service methods should have unit tests.
  - All controller endpoints should have e2e tests.

---

## 15. Git & Deployment

- Never commit `.env`, `node_modules/`, `dist/`, or `newrelic_agent.log`.
- Use `example.env` as the template for required environment variables.
- Docker build via `Dockerfile` in backend root.
- Render deployment config via `render.yaml`.
- Production start: `pnpm start:prod` (with New Relic) or `pnpm start:prod:no-nr`.

---

## 16. Do's & Don'ts Summary

### ✅ Do

- Use barrel exports everywhere.
- Keep controllers thin.
- Validate all input with DTOs.
- Use `private readonly` for injected dependencies.
- Document with TSDoc + Swagger.
- Use typed config — never raw `process.env` in services.
- Prefix Redis keys with namespaces.
- Set TTL on all Redis keys.
- Handle errors with NestJS exceptions.
- Use `pnpm` exclusively.

### ❌ Don't

- Don't put business logic in controllers.
- Don't import from individual files when a barrel exists.
- Don't use `any` type — prefer proper typing (ESLint rule is off but avoid it).
- Don't return raw Prisma models with sensitive fields.
- Don't create circular module dependencies.
- Don't skip Swagger decorators on endpoints.
- Don't access `process.env` outside `src/config/`.
- Don't commit secrets or `.env` files.
- Don't use `npm` or `yarn`.
