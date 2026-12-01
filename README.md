<<<<<<< HEAD
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
=======
# Next.js + PostgreSQL User CRUD

A small full-stack CRUD example. The frontend and backend are in one Next.js project, so browser requests use same-origin `/api/...` routes. **No CORS package or separate Express server is required.**

## Features

- Create, list, update and delete users
- Fields: name, email, age and profile picture
- PostgreSQL database using the `pg` package
- Profile image upload (JPG, PNG, WEBP, GIF; max 5 MB)
- Parameterized SQL queries and basic input validation
- Duplicate email handling

## Requirements

- Node.js 20.9+ (recommended)
- PostgreSQL 14+ (or a compatible PostgreSQL service)

## 1. Install dependencies

```bash
npm install
```

## 2. Create the PostgreSQL database

Using `psql`:

```sql
CREATE DATABASE next_crud_db;
```

Then connect to `next_crud_db` and run the SQL in `schema.sql`, or run:

```bash
psql -U postgres -d next_crud_db -f schema.sql
```

## 3. Configure environment

Copy `.env.example` to `.env.local` and set your PostgreSQL credentials:

```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/next_crud_db
```

Do not commit `.env.local`.

## 4. Start the application

```bash
npm run dev
```

Open http://localhost:3000.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/users` | Get all users |
| POST | `/api/users` | Create a user (multipart FormData) |
| PUT | `/api/users/:id` | Update a user (multipart FormData) |
| DELETE | `/api/users/:id` | Delete a user |

POST/PUT form fields: `name`, `email`, `age`, optional `profilePic`.

## Project structure

```text
app/
  api/users/route.js          # GET, POST
  api/users/[id]/route.js     # PUT, DELETE
  globals.css
  layout.js
  page.js                     # Frontend
lib/
  db.js                       # PostgreSQL pool
  upload.js                   # Profile image storage
  validation.js
schema.sql
```

## Important production note

This example stores images in `public/uploads` on the Next.js server. This is suitable for local development or a single persistent server. For serverless or multi-instance deployment, use object storage such as S3, Cloudinary, or a similar service because local files may not persist or be shared between instances. Add authentication, authorization, rate limiting, CSRF protections where applicable, and stricter upload scanning before exposing CRUD operations publicly.
>>>>>>> 0d5253e734374aca2d7dcb1c2b3d560eb7bca7ba
