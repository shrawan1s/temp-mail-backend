---
name: nestjs-dto
description: Creates validated NestJS DTOs with class-validator and Swagger decorators. Use when defining request/response shapes for API endpoints.
---

# NestJS DTO

Creates request/response DTOs with full `class-validator` validation and `@nestjs/swagger` decorators.

## When to use this skill

- Defining the request body shape for a new endpoint
- Adding validation to an existing endpoint
- Creating response DTOs for typed API responses

## Where DTOs live

```
src/modules/<domain>/dto/index.ts
```

All DTOs for a module are in a single `index.ts` file (project convention).

## How to use it

### Step 1: Determine the DTO type

| Scenario           | Naming            | Example              |
|--------------------|-------------------|----------------------|
| Create action      | `Create<Entity>Dto` | `CreateMailboxDto`   |
| Update action      | `Update<Entity>Dto` | `UpdateSettingsDto`  |
| Action-specific    | `<Action>Dto`       | `LoginDto`, `VerifyEmailDto` |
| Query/filter       | `<Entity>QueryDto`  | `MailboxQueryDto`    |
| Response shape     | `<Entity>ResponseDto` | `UserResponseDto`  |

### Step 2: Build the DTO class

```typescript
import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsArray,
  IsEnum,
  IsUUID,
  MinLength,
  MaxLength,
  Min,
  Max,
  Matches,
  IsUrl,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
```

### Required field pattern

```typescript
@ApiProperty({
  description: 'User email address',
  example: 'user@example.com',
})
@IsEmail()
email: string;
```

### Optional field pattern

```typescript
@ApiPropertyOptional({
  description: 'User avatar URL',
  example: 'https://example.com/avatar.jpg',
})
@IsOptional()
@IsString()
avatar_url?: string;
```

### Common validator combinations

#### Email field
```typescript
@ApiProperty({ description: 'Email address', example: 'user@example.com' })
@IsEmail()
email: string;
```

#### Password field
```typescript
@ApiProperty({ description: 'Password (min 6 chars)', example: 'password123', minLength: 6 })
@IsString()
@MinLength(6)
password: string;
```

#### Name/text field
```typescript
@ApiProperty({ description: 'Display name', example: 'John Doe' })
@IsString()
@IsNotEmpty()
name: string;
```

#### UUID field
```typescript
@ApiProperty({ description: 'Resource ID', example: 'uuid-here' })
@IsString()
@IsUUID()
id: string;
```

#### Boolean field
```typescript
@ApiPropertyOptional({ description: 'Enable feature' })
@IsOptional()
@IsBoolean()
enabled?: boolean;
```

#### Array field
```typescript
@ApiPropertyOptional({ description: 'Tag list', type: [String] })
@IsOptional()
@IsArray()
@IsString({ each: true })
tags?: string[];
```

#### Enum field
```typescript
@ApiProperty({ description: 'Plan type', enum: ['free', 'pro', 'business'] })
@IsString()
@IsEnum(['free', 'pro', 'business'])
plan: string;
```

#### Number field
```typescript
@ApiProperty({ description: 'Page number', example: 1, minimum: 1 })
@IsNumber()
@Min(1)
page: number;
```

#### URL field
```typescript
@ApiPropertyOptional({ description: 'Callback URL' })
@IsOptional()
@IsUrl()
callbackUrl?: string;
```

### Step 3: Export from the barrel

All DTOs are in `dto/index.ts`. If adding to an existing file, simply add the new class. The file serves as both the implementation file and the barrel export.

### Step 4: Import in controller

```typescript
import { CreateMailboxDto, UpdateMailboxDto } from './dto';
```

## Full example

```typescript
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  MinLength,
  IsBoolean,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMailboxDto {
  @ApiProperty({ description: 'Label for the mailbox', example: 'Shopping' })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiPropertyOptional({ description: 'Custom domain', example: 'tempmail.pro' })
  @IsOptional()
  @IsString()
  domain?: string;
}

export class UpdateMailboxDto {
  @ApiPropertyOptional({ description: 'Updated label' })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiPropertyOptional({ description: 'Set mailbox as active/inactive' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
```

## Checklist

- [ ] Class name follows `<Action>Dto` convention
- [ ] Every field has `@ApiProperty()` or `@ApiPropertyOptional()` with `description` and `example`
- [ ] Every field has at least one `class-validator` decorator
- [ ] Optional fields have both `@IsOptional()` and `?` on the type
- [ ] DTO exported from `dto/index.ts`
- [ ] DTO imported in controller via barrel (`from './dto'`)

## Important conventions

- **All DTOs in one file**: All DTOs for a module live in `dto/index.ts` (not separate files)
- **Validation pipe**: The global `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true` is already configured — unknown fields are automatically stripped/rejected
- **snake_case fields**: Use snake_case for DTO field names that map to API request bodies (matching existing convention: `user_id`, `new_password`, `avatar_url`)
- **Swagger descriptions**: Always include `description` and `example` for API playground usability
