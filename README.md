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
