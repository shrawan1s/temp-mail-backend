---
name: nestjs-module
description: Scaffolds a complete NestJS feature module with controller, service, DTOs, and barrel exports. Use when adding a new domain/feature to the backend.
---

# NestJS Module Scaffold

Creates a fully wired NestJS feature module following the project's modular monolith architecture.

## When to use this skill

- Adding a new domain/feature to the backend (e.g., notifications, analytics, webhooks)
- Splitting an existing module into a new standalone module
- Creating a sub-module inside an existing domain

## What gets created

```
src/modules/<domain>/
├── <domain>.module.ts        # @Module with imports, controllers, providers, exports
├── <domain>.controller.ts    # Thin controller with Swagger decorators
├── <domain>.service.ts       # Business logic service
├── dto/
│   └── index.ts              # DTOs with class-validator + Swagger
└── index.ts                  # Barrel export
```

## How to use it

### Step 1: Create the Module file

```typescript
import { Module } from '@nestjs/common';
import { <Domain>Controller } from './<domain>.controller';
import { <Domain>Service } from './<domain>.service';
// Import other required modules (PrismaModule, RedisModule, etc.)

@Module({
  imports: [/* PrismaModule, RedisModule, etc. */],
  controllers: [<Domain>Controller],
  providers: [<Domain>Service],
  exports: [<Domain>Service],
})
export class <Domain>Module {}
```

### Step 2: Create the Service

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma';
// Import other dependencies as needed

/**
 * <Domain>Service
 * Handles all <domain> business logic.
 */
@Injectable()
export class <Domain>Service {
  private readonly logger = new Logger(<Domain>Service.name);

  constructor(
    private readonly prisma: PrismaService,
    // other injected services
  ) {}

  // Add methods here
}
```

### Step 3: Create the Controller

```typescript
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { <Domain>Service } from './<domain>.service';
import { CurrentUser, ICurrentUser } from '../../common/decorators';

/**
 * <Domain> Controller
 * Handles all <domain> endpoints.
 */
@ApiTags('<Domain>')
@Controller('<domain>')
export class <Domain>Controller {
  constructor(private readonly <domain>Service: <Domain>Service) {}

  // Add endpoints here following the pattern:
  // @Get()
  // @ApiBearerAuth('JWT-auth')
  // @ApiOperation({ summary: '...', description: '...' })
  // @ApiResponse({ status: 200, description: '...' })
  // async methodName(@CurrentUser() user: ICurrentUser) {
  //   return this.<domain>Service.method(user.userId);
  // }
}
```

### Step 4: Create the DTO barrel

Create `dto/index.ts` — even if empty initially:

```typescript
// DTOs will be added here as endpoints are created
```

### Step 5: Create the module barrel export

```typescript
// index.ts
export * from './<domain>.module';
export * from './<domain>.service';
```

### Step 6: Register in AppModule

Add the new module to `src/app.module.ts`:

```typescript
import { <Domain>Module } from './modules/<domain>';

@Module({
  imports: [
    // ... existing modules
    <Domain>Module,
  ],
})
export class AppModule {}
```

### Step 7: Add Swagger tag (if new domain)

In `src/main.ts`, add a new `.addTag()` to the Swagger config:

```typescript
.addTag('<Domain>', '<Domain description> endpoints')
```

## Checklist

- [ ] Module file created with `@Module` decorator
- [ ] Service created with `@Injectable` and constructor injection
- [ ] Controller created with `@Controller`, `@ApiTags`, Swagger decorators
- [ ] DTO barrel `dto/index.ts` created
- [ ] Module barrel `index.ts` created with re-exports
- [ ] Module registered in `app.module.ts`
- [ ] Swagger tag added in `main.ts`
- [ ] All imports use barrel exports (not individual files)

## Important conventions

- **Package manager**: Always use `pnpm`
- **Barrel exports**: Every directory must have `index.ts`
- **Thin controllers**: Zero business logic in controllers
- **Constructor injection**: Use `private readonly` for all injected dependencies
- **Swagger**: Every endpoint needs `@ApiOperation` + `@ApiResponse`
- **Error handling**: Throw NestJS HTTP exceptions, never raw `Error`
- **TSDoc**: Add doc comments on all public classes and methods
