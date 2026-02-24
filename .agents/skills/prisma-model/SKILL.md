---
name: prisma-model
description: Adds a new Prisma model with relations, indexes, and table mapping. Use when extending the database schema with new entities.
---

# Prisma Model

Adds a new database model to the Prisma schema with proper relations, indexes, and mapping conventions.

## When to use this skill

- Adding a new entity to the database (e.g., Notification, AuditLog)
- Extending an existing model with new relations
- Creating junction tables for many-to-many relationships

## Where the schema lives

```
prisma/schema.prisma
```

## How to use it

### Step 1: Add the model to `schema.prisma`

Follow the established pattern:

```prisma
// <SECTION COMMENT IN UPPERCASE>

model <ModelName> {
  // Primary key
  id          String   @id @default(uuid())

  // Foreign keys & relations
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Core fields
  name        String
  status      String   @default("active")

  // Optional fields
  description String?
  metadata    Json?
  tags        String[] @default([])

  // Timestamps
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations (has-many)
  items       <ChildModel>[]

  // Indexes
  @@index([userId])
  @@index([status])
  @@map("<snake_case_table_name>")
}
```

### Step 2: Add reverse relation on parent model

If the new model relates to an existing model, add the reverse relation field:

```prisma
model User {
  // ... existing fields

  // Add this line:
  newEntities  NewEntity[]
}
```

### Step 3: Generate Prisma Client

```bash
pnpm db:generate
```

### Step 4: Create migration (development only)

```bash
pnpm db:migrate:dev --name <descriptive-name>
```

Name convention: `add_<model_name>`, `add_<field>_to_<model>`, `create_<table>_table`

## Model conventions

### Field ordering (always follow this order)

1. `id` — Primary key
2. Foreign key fields (`userId`, `mailboxId`, etc.)
3. Relation fields (`user`, `mailbox`, etc.)
4. Core required fields
5. Optional fields (with `?`)
6. Array fields (with `[]`)
7. Timestamp fields (`createdAt`, `updatedAt`)
8. Has-many relations (child arrays)
9. Indexes (`@@index`)
10. Table mapping (`@@map`)

### Naming rules

| Element         | Convention               | Example                             |
| --------------- | ------------------------ | ----------------------------------- |
| Model name      | PascalCase (singular)    | `TempMailbox`, `Payment`            |
| Field name      | camelCase                | `fromAddress`, `isRead`             |
| Table name      | snake_case (plural)      | `@@map("temp_mailboxes")`           |
| FK field        | `<relation>Id`           | `userId`, `mailboxId`               |
| Boolean field   | `is` prefix              | `isRead`, `isSpam`, `isActive`      |
| Status field    | String with default      | `@default("active")`                |
| Enum-like field | String (not Prisma enum) | `status String @default("pending")` |

### Common patterns

**UUID primary key:**

```prisma
id  String  @id @default(uuid())
```

**Cascading delete:**

```prisma
user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
```

**Unique constraint:**

```prisma
email  String  @unique
```

**Composite unique:**

```prisma
@@unique([userId, mailboxId])
```

**Index for query performance:**

```prisma
@@index([userId])
@@index([createdAt])
@@index([status])
```

**JSON field:**

```prisma
metadata  Json?
headers   Json?
```

**Array field:**

```prisma
tags      String[]  @default([])
features  String[]
```

## Checklist

- [ ] Model added to `schema.prisma` in the correct section
- [ ] Fields follow the ordering convention (id → FK → core → optional → timestamps)
- [ ] Reverse relations added on parent models
- [ ] `@@map("snake_case_plural")` table mapping added
- [ ] `@@index` added on frequently queried fields (foreign keys, status, etc.)
- [ ] `onDelete: Cascade` set on child relations where parent deletion should cascade
- [ ] `pnpm db:generate` run successfully
- [ ] Migration created with `pnpm db:migrate:dev --name <name>` (dev only)

## Important notes

- **Never** use Prisma enums — use `String` fields with default values instead (project convention)
- **Always** add `@@map()` to map PascalCase model to snake_case table name
- **Always** add indexes on foreign key fields and frequently filtered fields
- `price`/`amount` fields store values in **paise** (smallest currency unit), type `Int`
- Use `DateTime` for all date fields, with `@default(now())` for creation timestamps
- Use `@updatedAt` for auto-updated modification timestamps
