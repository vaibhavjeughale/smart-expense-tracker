# Smart Expense Tracker

A full-stack **MERN** (MongoDB, Express.js, React, Node.js) expense management web application built for the ZeeshanAli.org Junior MERN Stack Developer Internship Task.

![MERN](https://img.shields.io/badge/Stack-MERN-indigo) ![React](https://img.shields.io/badge/React-18-blue) ![Node](https://img.shields.io/badge/Node.js-Express-green) ![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen)

## Features

- **Authentication** — Register, Login, Logout with JWT + bcrypt. Protected routes on both API and frontend. Full user data isolation.
- **Dashboard** — Total balance, income, expenses, monthly budget progress, recent transactions, income-vs-expense chart.
- **Transactions** — Full CRUD with type, category, account, note, date. Server-side pagination, filters (type/category/account/date/amount), and search.
- **Custom Categories** — Default expense & income categories seeded on register; users can create their own.
- **Accounts & Wallets** — Multiple accounts (Cash, Bank, Credit Card, Wallet, Savings) with individual and combined balances.
- **Budgets** — Monthly overall + per-category budgets with progress bars and warnings at 50%/75%/90%/100%+.
- **Analytics** — Category breakdown (donut), spending trends (line), income vs expense (bar). Switchable Week / Month / 3 Months / Year. All computed from real MongoDB data via aggregation pipelines.
- **Recurring Transactions** — Daily / Weekly / Monthly / Yearly. Backend cron job generates occurrences automatically.
- **Savings Goals** — Target amount, current progress, target date, contribute flow.
- **CSV Export** — Export filtered transaction history as CSV.
- **Security** — Input validation, NoSQL injection protection, rate limiting on auth, CORS locked to client origin, JWT expiry handling.
- **UI/UX** — Responsive, mobile-first, Tailwind CSS, loading/empty/error states, toast notifications.
- **Testing** — Backend (Jest + Supertest) for auth + transaction isolation; Frontend (Vitest + React Testing Library) for key components.

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Frontend  | React 18, Redux Toolkit, React Router, Tailwind, Recharts, React Hook Form, Axios, Lucide |
| Backend   | Node.js, Express, Mongoose, JWT, bcrypt, Joi, node-cron, Helmet, express-rate-limit |
| Database  | MongoDB Atlas                                   |
| Testing   | Jest, Supertest, Vitest, React Testing Library  |
| Deploy    | Frontend → Vercel · Backend → Render · DB → Atlas |

## Project Structure

```
expense-tracker/
├── client/                 # React (Vite) frontend
│   ├── src/
│   │   ├── api/            # Axios service layer
│   │   ├── components/     # Reusable UI (layout, common, etc.)
│   │   ├── features/       # Redux slices
│   │   ├── pages/          # Route pages
│   │   ├── routes/         # ProtectedRoute
│   │   └── ...
│   └── package.json
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/         # DB, CORS
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── jobs/           # Recurring transaction cron
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
└── README.md
```

## API Endpoints

### Auth
| Method | Path                  | Auth | Description        |
|--------|-----------------------|------|--------------------|
| POST   | /api/auth/register    | No   | Register user      |
| POST   | /api/auth/login       | No   | Login              |
| POST   | /api/auth/logout      | Yes  | Logout             |
| GET    | /api/auth/me          | Yes  | Current user       |

### Transactions
| Method | Path                        | Auth | Description              |
|--------|-----------------------------|------|--------------------------|
| GET    | /api/transactions           | Yes  | List (paginated+filters) |
| POST   | /api/transactions           | Yes  | Create                   |
| GET    | /api/transactions/:id       | Yes  | Get one                  |
| PUT    | /api/transactions/:id       | Yes  | Update                   |
| DELETE | /api/transactions/:id       | Yes  | Delete                   |
| GET    | /api/transactions/export    | Yes  | CSV export               |

### Accounts, Categories, Budgets, Analytics, Recurring, Savings Goals
All under `/api/accounts`, `/api/categories`, `/api/budgets`, `/api/analytics/*`, `/api/recurring`, `/api/savings-goals` — all require authentication and enforce ownership.

## Setup Instructions

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- npm or yarn

### 1. Clone & Install

```bash
cd expense-tracker

# Backend
cd server
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm install

# Frontend
cd ../client
cp .env.example .env
# Set VITE_API_URL if needed (default proxies to localhost:5000)
npm install
```

### 2. Environment Variables

**server/.env**
```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/expense-tracker
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**client/.env**
```
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Locally

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

Open http://localhost:5173

### 4. Run Tests

```bash
# Backend
cd server
npm test

# Frontend
cd client
npm test
```

## Deployment

### Backend (Render)
1. Push the `server` folder (or monorepo) to GitHub.
2. Create a new Web Service on Render.
3. Root directory: `server`
4. Build: `npm install`
5. Start: `npm start`
6. Add environment variables (MONGODB_URI, JWT_SECRET, CLIENT_URL=https://your-frontend.vercel.app, NODE_ENV=production)

### Frontend (Vercel)
1. Import the repo on Vercel.
2. Root directory: `client`
3. Build command: `npm run build`
4. Output: `dist`
5. Env: `VITE_API_URL=https://your-backend.onrender.com/api`

### MongoDB Atlas
1. Create a free cluster.
2. Create a database user.
3. Whitelist `0.0.0.0/0` (or Render IPs).
4. Copy connection string into `MONGODB_URI`.

## Security Notes

- Passwords hashed with bcrypt (cost 12).
- JWT never stored in plain localStorage without also supporting HttpOnly cookies.
- All write routes validate input.
- User identity always taken from verified JWT — never from request body.
- Ownership checks on every resource (transaction, account, budget, etc.).
- Rate limiting on auth routes.
- CORS restricted to configured client origin.

## Known Limitations

- Attachment upload UI is prepared in the model but file upload endpoint is minimal (can be extended with Multer).
- Timezone for recurring job is server timezone (UTC on most hosts). Documented for production awareness.
- Frontend tests cover core forms; expanding coverage is straightforward.

## Evaluation Mapping

| Criterion                      | Weight | Implementation                          |
|--------------------------------|--------|-----------------------------------------|
| Code Quality & Architecture    | 20%    | MVC backend, feature-based frontend     |
| API Design & Backend           | 20%    | REST, pagination, validation, isolation |
| Frontend & UI/UX               | 15%    | Responsive, states, modern design       |
| Features                       | 15%    | All required features present           |
| Security & Auth                | 10%    | JWT, bcrypt, ownership, rate limit      |
| Testing                        | 10%    | Backend + frontend tests                |
| Deployment                     | 5%     | Ready for Render + Vercel + Atlas       |
| Documentation                  | 5%     | This README                             |

## License

MIT

---

Built with ❤️ for the ZeeshanAli.org Junior MERN Stack Developer Internship Task.
