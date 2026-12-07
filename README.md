# Helpdesk

A full-stack support ticketing app. Employees raise requests, support agents work through a shared queue, and everyone follows the conversation on each ticket.

**[Open the live Help Desk](https://help-desk-ticketing-ycaw.vercel.app/login)**

Sign in or create a customer account to submit a ticket and follow its progress.

![Help Desk sign-in page](docs/screenshots/login.png)

## What it does

- **Two roles.** Customers see and manage only their own tickets. Agents see every ticket, change status and priority, and assign work.
- **Queue overview.** A proportional bar and four counts that double as filters. Agents also see how many tickets nobody has picked up.
- **Search, filter and pagination** handled on the server, with filters kept in the URL so a filtered view can be shared or bookmarked.
- **Conversation on every ticket.** Customers and agents reply in a thread.
- **Workflow touches.** Moving a ticket to "In progress" assigns it to the agent who did it. Customers can close their own ticket.
- **Secure by default.** Passwords are hashed with bcrypt, routes are protected with JWT, input is validated with Zod, the API sends security headers (Helmet) and rate-limits login attempts. Customers get a 404 for tickets that are not theirs, so ticket ids cannot be probed.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, Tailwind CSS 4 |
| Backend | Node.js, Express 5, TypeScript, Mongoose |
| Database | MongoDB Atlas |
| Validation and auth | Zod, JSON Web Tokens, bcryptjs |
| Testing | Vitest, Testing Library, Supertest |
| CI and hosting | GitHub Actions, Vercel |

## Project structure

```
backend/
  src/
    config/        environment validation, database connection
    controllers/   request handling
    middleware/    auth, error handling
    models/        Mongoose schemas (User, Ticket, Comment)
    routes/        route definitions
    utils/         access rules, serialisers, tokens
    validators/    Zod schemas
  tests/
frontend/
  src/
    api/           fetch client and typed endpoints
    components/    shared UI
    context/       auth and toasts
    pages/         login, dashboard, ticket detail
```

## Run it locally

You need Node 20 or newer and a MongoDB Atlas cluster (the free tier is fine).

```bash
git clone https://github.com/samreenmuniza12/help-desk-ticketing.git
cd help-desk-ticketing
```

**Backend**

```bash
cd backend
npm install
cp .env.example .env     # then fill in MONGO_URI and JWT_SECRET
npm run dev              # http://localhost:5000
```

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

**Optional: demo data**

```bash
cd backend
npm run seed
```

This creates a demo agent and customer with sample tickets and comments. The login details are printed in the terminal.

To make your own account an agent, add your email to `AGENT_EMAILS` in `backend/.env`, then sign up or log in.

## Scripts

| Where | Command | What it does |
|---|---|---|
| backend | `npm run dev` | Start the API with auto-reload |
| backend | `npm test` | Run API tests |
| backend | `npm run typecheck` | Check types |
| backend | `npm run build` | Compile to `dist/` |
| frontend | `npm run dev` | Start Vite |
| frontend | `npm test` | Run component and client tests |
| frontend | `npm run build` | Typecheck and build for production |

## API

All routes except `/api/auth/register` and `/api/auth/login` need `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in, returns a token |
| GET | `/api/auth/me` | The signed-in user |
| GET | `/api/tickets` | List tickets. Query: `status`, `priority`, `assigned`, `q`, `page`, `limit` |
| GET | `/api/tickets/stats` | Counts per status |
| POST | `/api/tickets` | Create a ticket |
| GET | `/api/tickets/:id` | One ticket |
| PATCH | `/api/tickets/:id` | Update. Customers can edit text and close; agents can change everything |
| DELETE | `/api/tickets/:id` | Delete a ticket and its comments |
| GET | `/api/tickets/:id/comments` | List comments |
| POST | `/api/tickets/:id/comments` | Add a comment |
| GET | `/api/users/agents` | List agents (agents only) |
| GET | `/health` | Checks the API and database connection |

## Deploying to Vercel

Create two Vercel projects from this repository.

**API:** Root Directory `backend`. Environment variables: `MONGO_URI`, `JWT_SECRET`, `AGENT_EMAILS`, and `CLIENT_URL` (the frontend address). Vercel detects Express from `src/index.ts`.

**Web:** Root Directory `frontend`. Environment variable: `VITE_API_URL` set to `https://your-api.vercel.app/api`. Redeploy after changing it, because Vite reads it at build time.

In MongoDB Atlas, allow `0.0.0.0/0` under Network Access so Vercel can connect.

## Design decisions

- **Roles come from the server.** The role is never read from the request body. Agents are the emails in `AGENT_EMAILS`.
- **One place for access rules.** `canAccessTicket` decides who can open a ticket, and has its own tests.
- **Errors are consistent.** Every failure returns `{ message }`, and validation failures also return a list of fields.
- **Serverless friendly.** The database connection is cached between requests and the app exports a default handler, so it runs the same locally and on Vercel.

## What I would add next

- Email notifications when a ticket is assigned or answered
- File attachments
- Audit history on each ticket
- End-to-end tests with Playwright
- Docker setup
