# Retail ERP Backend (starter)

## Quickstart (Docker)

1. Copy `.env.example` to `.env` and update if needed.
2. Run: `docker-compose up --build`
3. Enter backend container or run locally:
   - `npm install`
   - `npx prisma generate`
   - `npx prisma migrate dev --name init`
   - `npm run seed`
4. Backend will be available at http://localhost:4000

Credentials seeded:
- admin@example.com / password123

## Features added
- Express + TypeScript server
- Prisma schema (Store, Device, Ticket, User)
- JWT auth (login)
- Socket.IO events for device-updated, ticket-created, ticket-updated
- Prisma seed script
