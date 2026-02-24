---
name: nestjs-endpoint
description: Adds a new REST endpoint to an existing NestJS module with controller method, service method, DTO, and Swagger docs. Use when adding new API endpoints.
---

# NestJS Endpoint

Adds a complete REST endpoint to an existing module — controller method + service method + DTO + Swagger decorators.

## When to use this skill

- Adding a new CRUD endpoint to an existing module
- Adding a new action endpoint (e.g., `POST /mail/archive`)
- Expanding an existing controller with new functionality

## How to use it

### Step 1: Create the DTO (if request has a body)

Add to the module's `dto/index.ts`:

```typescript
import { IsString, IsOptional, IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class <Action>Dto {
  @ApiProperty({ description: '<field description>', example: '<example value>' })
  @IsString()
  @IsNotEmpty()
  fieldName: string;

  @ApiPropertyOptional({ description: '<optional field description>' })
  @IsOptional()
  @IsString()
  optionalField?: string;
}
```

**DTO rules:**

- Every field gets `@ApiProperty()` or `@ApiPropertyOptional()`
- Every field gets at least one `class-validator` decorator
- Class name: `<Action>Dto` (e.g., `CreateMailboxDto`, `UpdateSettingsDto`)
- Use `example` in `@ApiProperty` for Swagger playground usability

### Step 2: Add the Service method

```typescript
/**
 * <Describe what this method does>
 * @param userId - The authenticated user's ID
 * @param data - <DTO description>
 * @returns <Return description>
 * @throws BadRequestException if <condition>
 * @throws NotFoundException if <condition>
 */
async methodName(userId: string, ...args): Promise<ReturnType> {
  // 1. Validate business rules
  // 2. Perform database operation
  // 3. Return formatted response (never raw Prisma model)
  return {
    success: true,
    message: 'Descriptive success message',
    data: { /* response data */ },
  };
}
```

**Service rules:**

- TSDoc on every public method with `@param`, `@returns`, `@throws`
- Throw NestJS exceptions: `BadRequestException`, `NotFoundException`, `ConflictException`, etc.
- Never return raw Prisma models — select/omit sensitive fields
- Return `{ success, message, data }` shape

### Step 3: Add the Controller method

Determine the HTTP method and decorators:

#### Public endpoint (no auth)

```typescript
@Public()
@Post('<path>')
@HttpCode(HttpStatus.OK)  // Use for non-201 POST responses
@ApiOperation({ summary: '<short summary>', description: '<detailed description>' })
@ApiResponse({ status: 200, description: '<success description>' })
@ApiResponse({ status: 400, description: '<error description>' })
async methodName(@Body() data: <Action>Dto) {
  return this.<domain>Service.methodName(data.field1, data.field2);
}
```

#### Protected endpoint (requires auth)

```typescript
@Get('<path>')
@ApiBearerAuth('JWT-auth')
@ApiOperation({ summary: '<short summary>', description: '<detailed description>' })
@ApiResponse({ status: 200, description: '<success description>' })
@ApiResponse({ status: 401, description: 'Unauthorized' })
async methodName(@CurrentUser() user: ICurrentUser) {
  return this.<domain>Service.methodName(user.userId);
}
```

#### With URL parameter

```typescript
@Get(':id')
@ApiBearerAuth('JWT-auth')
@ApiOperation({ summary: 'Get <entity> by ID' })
@ApiResponse({ status: 200, description: '<Entity> returned' })
@ApiResponse({ status: 404, description: '<Entity> not found' })
async getById(
  @CurrentUser() user: ICurrentUser,
  @Param('id') id: string,
) {
  return this.<domain>Service.getById(user.userId, id);
}
```

### Step 4: Import dependencies

Ensure the controller imports:

```typescript
import { Public, CurrentUser, ICurrentUser } from '../../common/decorators';
import { <Action>Dto } from './dto';
```

## HTTP method decision guide

| Action            | Method   | Decorator                    | Default Status |
| ----------------- | -------- | ---------------------------- | -------------- |
| Create resource   | `POST`   | `@Post()`                    | 201            |
| Read resource     | `GET`    | `@Get()`                     | 200            |
| Update resource   | `PUT`    | `@Put()`                     | 200            |
| Delete resource   | `DELETE` | `@Delete()`                  | 200            |
| Action (non-CRUD) | `POST`   | `@Post()` + `@HttpCode(200)` | 200            |

## Checklist

- [ ] DTO created with `class-validator` + `@ApiProperty` decorators
- [ ] DTO exported from `dto/index.ts` barrel
- [ ] Service method added with TSDoc, proper error handling, formatted response
- [ ] Controller method added with Swagger decorators (`@ApiOperation`, `@ApiResponse`)
- [ ] `@Public()` added if endpoint doesn't require auth
- [ ] `@ApiBearerAuth('JWT-auth')` added if endpoint requires auth
- [ ] `@HttpCode()` set for non-default status codes
- [ ] Imports updated (DTO, decorators)
