# Database Setup Guide

This guide explains how the database is configured and how to set it up for development.

## Database Configuration

### Current Setup

The project uses **SQLite** for local development, which provides:

- Local file-based database
- No setup required
- Fast development iteration
- Easy to reset and seed

### Connection Details

- **Database URL**: `file:./prisma/dev.db`
- **Provider**: SQLite
- **ORM**: Prisma with TypeScript client
- **Location**: Generated client in `src/generated/prisma`

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database

```bash
# Push schema to database and seed with sample data
npm run db:setup
```

### 3. Start Development

```bash
npm run dev
```

## Available Database Commands

### Basic Operations

```bash
# Generate Prisma client
npm run db:generate

# Push schema changes to database (for development)
npm run db:push

# Create and run migrations (for production)
npm run db:migrate

# Open Prisma Studio (database browser)
npm run db:studio

# Seed database with sample data
npm run db:seed
```

### Setup Commands

```bash
# Setup database from scratch (push + seed)
npm run db:setup

# Reset database and setup fresh (destructive!)
npm run db:fresh

# Reset database only (destructive!)
npm run db:reset
```

## Sample Data

The seed script creates:

### Users (5 total)

- **john@example.com** - DIY enthusiast (San Francisco)
- **sarah@example.com** - Professional contractor (Oakland)
- **mike@example.com** - Automotive mechanic (Berkeley)
- **emily@example.com** - Gardening enthusiast (Palo Alto)
- **david@example.com** - Woodworker (San Jose)

**Password for all users**: `password123`

### Categories (6 total)

- Power Tools
- Hand Tools
- Garden Tools
- Automotive
- Measuring & Testing
- Safety Equipment

### Tools (10 total)

- DeWalt Circular Saw
- Bosch Hammer Drill
- Milwaukee Impact Driver Set
- Cabinet Table Saw - Currently borrowed
- 120-Piece Socket Set
- Car Jack and Stands
- Electric Pressure Washer
- 16" Chainsaw
- Plunge Router
- Clamp Set

### Active Rentals

- David is borrowing Sarah's table saw (Jan 15-20, 2024)

### Tool Requests (3 total)

- John needs a tile saw for bathroom renovation
- Sarah looking for lawn aerator
- Emily needs engine hoist for car project

## Database Schema

### Key Models

- **User**: Authentication and profile information
- **Tool**: Available tools for sharing
- **Category**: Tool categorization
- **BorrowedTool**: Active and historical rentals
- **ToolRequest**: Community requests for specific tools
- **Review**: User ratings and feedback
- **Message/Conversation**: In-app messaging
- **Notification**: User notifications

### Relationships

- Users can own multiple tools
- Users can borrow multiple tools
- Tools belong to categories
- Tools can have multiple reviews
- Users can have conversations with messages

## Environment Variables

Required in `.env`:

```env
DATABASE_URL="file:./prisma/dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"
NODE_ENV="development"
```

## Troubleshooting

### Database Connection Issues

1. Check that the SQLite database file exists: `prisma/dev.db`
2. Verify DATABASE_URL in `.env` points to the correct file
3. Try regenerating the client: `npm run db:generate`

### Schema Changes

1. Make changes to `prisma/schema.prisma`
2. Push changes: `npm run db:push`
3. Regenerate client: `npm run db:generate`

### Fresh Start

If you need to completely reset:

```bash
npm run db:fresh
```

### Prisma Studio

To browse and edit data visually:

```bash
npm run db:studio
```

Opens at: http://localhost:5555

## Production Considerations

For production deployment:

1. Use proper PostgreSQL or MySQL database (not SQLite)
2. Set up migrations: `npm run db:migrate`
3. Configure proper DATABASE_URL for your production database
4. Set NODE_ENV="production"
5. Use strong NEXTAUTH_SECRET

## Next Steps

After setting up the database:

1. Start the development server: `npm run dev`
2. Visit: http://localhost:3000
3. Sign in with any test user credentials
4. Explore the seeded data
5. Test tool browsing and user features
