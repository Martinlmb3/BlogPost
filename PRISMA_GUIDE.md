# Prisma Guide for BlogPost Project

## Overview

This project uses **Prisma** as the ORM (Object-Relational Mapping) tool to interact with a **PostgreSQL** database. Prisma provides type-safe database queries and automatic TypeScript types generation.

## Your Current Setup

### Database Configuration

**Provider:** PostgreSQL (hosted on Neon.tech)
**Prisma Version:** 6.11.1
**Schema Location:** [prisma/schema.prisma](prisma/schema.prisma)

### Database Models

Your application has 3 main models:

#### 1. BlogPost Model
```prisma
model BlogPost {
  id          String     @id @default(uuid())
  title       String
  content     String
  imageUrl    String
  authorId    String
  authorName  String
  authorImage String
  likes       Int        @default(0)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  comments    Comment[]
  postLikes   PostLike[]
}
```

**Fields:**
- `id` - Unique identifier (UUID)
- `title` - Post title
- `content` - Post content/description
- `imageUrl` - URL to post image
- `authorId` - User ID from Kinde Auth
- `authorName` - Author's display name
- `authorImage` - Author's profile picture URL
- `likes` - Total like count (default: 0)
- `createdAt` - Timestamp when post was created
- `updatedAt` - Timestamp when post was last updated
- `comments` - Related comments (one-to-many)
- `postLikes` - Like tracking records (one-to-many)

#### 2. Comment Model
```prisma
model Comment {
  id              String    @id @default(uuid())
  text            String
  like            Int
  dislike         Int
  authorId        String
  authorName      String
  authorImage     String
  createdAt       DateTime  @default(now())
  blogPostId      String
  blogPost        BlogPost  @relation(fields: [blogPostId], references: [id])
  parentCommentId String?
  parentComment   Comment?  @relation("CommentReplies", fields: [parentCommentId], references: [id])
  replies         Comment[] @relation("CommentReplies")
}
```

**Features:**
- Nested/threaded comments (self-referential relation)
- Like/dislike tracking
- Links to parent BlogPost
- Author information stored (denormalized for performance)

#### 3. PostLike Model
```prisma
model PostLike {
  id         String   @id @default(uuid())
  userId     String
  blogPostId String
  createdAt  DateTime @default(now())
  blogPost   BlogPost @relation(fields: [blogPostId], references: [id], onDelete: Cascade)

  @@unique([userId, blogPostId])
}
```

**Features:**
- Tracks which users liked which posts
- Prevents duplicate likes (unique constraint)
- Cascading delete (when post is deleted, likes are too)

## Prisma Client Setup

### Singleton Pattern ([utils/db.ts](utils/db.ts))

```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'], // Logs all queries (helpful for debugging)
  });

// In development, reuse the same instance to avoid too many connections
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

**Why this pattern?**
- Prevents multiple Prisma Client instances in development (hot reload)
- Avoids "too many connections" errors
- Single instance in production for optimal performance

## Common Operations

### 1. Create a Blog Post ([app/actions.tsx:20](app/actions.tsx#L20))

```typescript
await prisma.blogPost.create({
  data: {
    title: title as string,
    content: content as string,
    imageUrl: url as string,
    authorId: user.id,
    authorImage: user.picture as string,
    authorName: user.given_name as string,
  },
});
```

### 2. Find Many Posts with Selection ([app/page.tsx:9](app/page.tsx#L9))

```typescript
const data = await prisma.blogPost.findMany({
  select: {
    title: true,
    content: true,
    imageUrl: true,
    authorImage: true,
    authorName: true,
    id: true,
    likes: true,
    createdAt: true,
    authorId: true,
    updatedAt: true,
  },
  orderBy: {
    createdAt: "desc",
  },
  take: 3, // Limit to 3 posts
});
```

**Best practices shown:**
- Use `select` to only fetch needed fields (performance)
- Use `orderBy` for sorting
- Use `take` for pagination/limiting results

### 3. Create a Comment ([app/actions.tsx:51](app/actions.tsx#L51))

```typescript
await prisma.comment.create({
  data: {
    text: comment,
    like: 0,
    dislike: 0,
    authorId: user.id,
    authorName: user.given_name || "Anonymous",
    authorImage: user.picture || "",
    blogPostId: blogPostId,
    parentCommentId: parentCommentId || null, // For nested comments
  },
});
```

### 4. Complex Transaction - Like/Unlike ([app/actions.tsx:83-127](app/actions.tsx#L83-L127))

```typescript
// Check if user already liked
const existingLike = await prisma.postLike.findUnique({
  where: {
    userId_blogPostId: {
      userId: user.id,
      blogPostId: postId,
    },
  },
});

if (existingLike) {
  // Unlike: Remove like and decrement counter
  await prisma.$transaction([
    prisma.postLike.delete({
      where: { id: existingLike.id },
    }),
    prisma.blogPost.update({
      where: { id: postId },
      data: { likes: { decrement: 1 } },
    }),
  ]);
} else {
  // Like: Create like and increment counter
  await prisma.$transaction([
    prisma.postLike.create({
      data: {
        userId: user.id,
        blogPostId: postId,
      },
    }),
    prisma.blogPost.update({
      where: { id: postId },
      data: { likes: { increment: 1 } },
    }),
  ]);
}
```

**Key concepts:**
- `findUnique` with composite unique constraint
- `$transaction` ensures both operations succeed or fail together
- `increment`/`decrement` for atomic counter updates

## Essential Prisma Commands

### Development

```bash
# Generate Prisma Client (after schema changes)
npx prisma generate

# Create a new migration (after schema changes)
npx prisma migrate dev --name description_of_changes

# Push schema changes without creating migration (useful for prototyping)
npx prisma db push

# Open Prisma Studio (visual database editor)
npx prisma studio

# Reset database (⚠️ deletes all data)
npx prisma migrate reset

# Validate schema without database connection
npx prisma validate
```

### Production

```bash
# Run all pending migrations
npx prisma migrate deploy

# Generate Prisma Client
npx prisma generate
```

**Note:** Your project has `"postinstall": "prisma generate"` in [package.json:10](package.json#L10), so the client is automatically generated after npm install.

## Query Examples

### Find Single Record

```typescript
// By unique field
const post = await prisma.blogPost.findUnique({
  where: { id: postId },
});

// Returns null if not found
```

### Find First Match

```typescript
const post = await prisma.blogPost.findFirst({
  where: { authorId: userId },
  orderBy: { createdAt: "desc" },
});
```

### Include Relations

```typescript
const post = await prisma.blogPost.findUnique({
  where: { id: postId },
  include: {
    comments: true,        // Include all comments
    postLikes: true,       // Include all likes
  },
});
```

### Select Specific Fields from Relations

```typescript
const post = await prisma.blogPost.findUnique({
  where: { id: postId },
  include: {
    comments: {
      select: {
        id: true,
        text: true,
        authorName: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    },
  },
});
```

### Count Records

```typescript
const totalPosts = await prisma.blogPost.count();

const userPosts = await prisma.blogPost.count({
  where: { authorId: userId },
});
```

### Update Record

```typescript
const updatedPost = await prisma.blogPost.update({
  where: { id: postId },
  data: {
    title: "New Title",
    content: "New Content",
  },
});
```

### Delete Record

```typescript
await prisma.blogPost.delete({
  where: { id: postId },
});
```

### Filtering

```typescript
// Multiple conditions (AND)
const posts = await prisma.blogPost.findMany({
  where: {
    authorId: userId,
    likes: { gte: 10 }, // Greater than or equal
  },
});

// OR conditions
const posts = await prisma.blogPost.findMany({
  where: {
    OR: [
      { title: { contains: "Next.js" } },
      { content: { contains: "Next.js" } },
    ],
  },
});

// Text search (case-insensitive)
const posts = await prisma.blogPost.findMany({
  where: {
    title: { contains: "prisma", mode: "insensitive" },
  },
});
```

## Advanced Patterns

### Pagination

```typescript
const page = 1;
const pageSize = 10;

const posts = await prisma.blogPost.findMany({
  skip: (page - 1) * pageSize,
  take: pageSize,
  orderBy: { createdAt: "desc" },
});

// Get total count for pagination UI
const totalPosts = await prisma.blogPost.count();
const totalPages = Math.ceil(totalPosts / pageSize);
```

### Nested Writes

```typescript
// Create post with comments in one operation
await prisma.blogPost.create({
  data: {
    title: "My Post",
    content: "Content here",
    imageUrl: "url",
    authorId: userId,
    authorName: "John",
    authorImage: "avatar.jpg",
    comments: {
      create: [
        { text: "First comment", authorId: userId, /* ... */ },
        { text: "Second comment", authorId: userId, /* ... */ },
      ],
    },
  },
});
```

### Aggregations

```typescript
// Get statistics
const stats = await prisma.blogPost.aggregate({
  _count: true,
  _avg: { likes: true },
  _max: { likes: true },
  _min: { likes: true },
});

// Group by
const postsByAuthor = await prisma.blogPost.groupBy({
  by: ['authorId'],
  _count: true,
  _sum: { likes: true },
});
```

## Schema Modifications

### Adding a New Field

1. **Update schema:**
```prisma
model BlogPost {
  // ... existing fields
  tags String[] // New field
}
```

2. **Create migration:**
```bash
npx prisma migrate dev --name add_tags_to_blogpost
```

3. **Generate client:**
```bash
npx prisma generate
```

### Adding a New Model

1. **Update schema:**
```prisma
model Category {
  id          String     @id @default(uuid())
  name        String     @unique
  description String?
  posts       BlogPost[]
  createdAt   DateTime   @default(now())
}

model BlogPost {
  // ... existing fields
  categoryId String?
  category   Category? @relation(fields: [categoryId], references: [id])
}
```

2. **Create migration:**
```bash
npx prisma migrate dev --name add_categories
```

## Environment Setup

### Required Environment Variable

```env
DATABASE_URL="postgresql://user:password@host:port/database?sslmode=require"
```

**For Neon.tech (your provider):**
```env
DATABASE_URL="postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/database?sslmode=require"
```

## Best Practices

### 1. Use Transactions for Related Operations

```typescript
// ✅ Good - Atomic operation
await prisma.$transaction([
  prisma.postLike.create({ data: { ... } }),
  prisma.blogPost.update({ data: { likes: { increment: 1 } } }),
]);

// ❌ Bad - Not atomic, can cause inconsistency
await prisma.postLike.create({ data: { ... } });
await prisma.blogPost.update({ data: { likes: { increment: 1 } } });
```

### 2. Use Select to Fetch Only Needed Fields

```typescript
// ✅ Good - Only fetches needed fields
const posts = await prisma.blogPost.findMany({
  select: { id: true, title: true, likes: true },
});

// ⚠️ Okay - But fetches all fields (less efficient)
const posts = await prisma.blogPost.findMany();
```

### 3. Use Unique Constraints for Business Logic

```typescript
// In schema.prisma
@@unique([userId, blogPostId]) // Prevents duplicate likes

// In code
const existingLike = await prisma.postLike.findUnique({
  where: {
    userId_blogPostId: { userId, blogPostId },
  },
});
```

### 4. Handle Errors Gracefully

```typescript
try {
  await prisma.blogPost.create({ data: { ... } });
} catch (error) {
  if (error.code === 'P2002') {
    // Unique constraint violation
    return { error: "Already exists" };
  }
  throw error;
}
```

### 5. Use Indexes for Frequently Queried Fields

```prisma
model BlogPost {
  // ... fields

  @@index([authorId])    // Index for author queries
  @@index([createdAt])   // Index for date sorting
}
```

### 6. Denormalize When Appropriate

Your schema stores `authorName` and `authorImage` directly on posts/comments instead of creating a separate User table. This is good for:
- Reducing joins (better performance)
- Keeping data even if user is deleted
- Simpler queries

Trade-off: If author info changes, old posts keep old data (which is often desired for historical accuracy).

## TypeScript Integration

Prisma automatically generates types:

```typescript
import { BlogPost, Comment, PostLike } from '@prisma/client';

// Use generated types
const post: BlogPost = await prisma.blogPost.findUnique({ ... });

// Type for creating new record (omits auto-generated fields)
import { Prisma } from '@prisma/client';
const newPost: Prisma.BlogPostCreateInput = {
  title: "My Post",
  content: "Content",
  // TypeScript ensures all required fields are present
};

// Type for selected fields
type PostWithComments = BlogPost & {
  comments: Comment[];
};
```

## Troubleshooting

### Issue: "Type error: Cannot find module '@prisma/client'"

**Solution:**
```bash
npx prisma generate
```

### Issue: Schema changes not reflected in code

**Solution:**
```bash
npx prisma generate
# Restart your dev server
```

### Issue: Migration conflicts

**Solution:**
```bash
npx prisma migrate resolve --rolled-back <migration-name>
npx prisma migrate dev
```

### Issue: Database connection errors

**Check:**
1. `DATABASE_URL` is correct in `.env.local`
2. Database is accessible
3. Connection string has `?sslmode=require` for Neon.tech
4. IP/firewall settings allow connection

### Issue: Too many database connections

**Solution:** You're already using the singleton pattern in [utils/db.ts](utils/db.ts), which prevents this. Ensure you're always importing from `utils/db.ts` and not creating new PrismaClient instances.

## Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [Prisma Client API Reference](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
- [Neon.tech + Prisma Guide](https://neon.tech/docs/guides/prisma)
- Your schema: [prisma/schema.prisma](prisma/schema.prisma)
- Your Prisma client: [utils/db.ts](utils/db.ts)

## Summary

Your Prisma setup is well-configured with:

1. ✅ Singleton pattern for Prisma Client to prevent connection issues
2. ✅ Three models with proper relations (BlogPost, Comment, PostLike)
3. ✅ Automatic client generation via postinstall script
4. ✅ Transactions for complex operations (like/unlike)
5. ✅ Unique constraints to prevent duplicate data
6. ✅ Cascade deletes for data integrity
7. ✅ Query logging enabled for debugging

**Keep using Prisma the way you are** - your patterns are solid!
