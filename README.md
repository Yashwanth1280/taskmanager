# TaskFlow – Team Task Manager

A full-stack collaborative task management web application built with React, Node.js, Express, and PostgreSQL.

## Live Demo
- **Frontend**: `https://your-frontend.railway.app`
- **Backend API**: `https://your-backend.railway.app/api`

---

## Features

- **Auth**: JWT-based signup/login
- **Projects**: Create projects, add/remove members
- **Roles**: Admin (full control) vs Member (view & update own tasks)
- **Tasks**: Title, description, due date, priority, assignee, status (To Do / In Progress / Done)
- **Dashboard**: Stats — total tasks, tasks by status, tasks per user, overdue count
- **Kanban Board**: Drag-free column view with quick status updates

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, React Router v6, Vite, Axios |
| Backend | Node.js, Express |
| Database | PostgreSQL (via Sequelize ORM) |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Deployment | Railway |

---

## Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL running locally

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your DB credentials and JWT secret
npm install
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

App runs at http://localhost:5173

---

## Environment Variables

### Backend (`backend/.env`)
```
DATABASE_URL=postgresql://user:password@localhost:5432/taskmanager
JWT_SECRET=your_super_secret_key
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)
```
VITE_API_URL=http://localhost:5000/api
```

---

## API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Auth | Role |
|--------|----------|------|------|
| GET | `/api/projects` | ✅ | Any |
| POST | `/api/projects` | ✅ | Any |
| GET | `/api/projects/:id` | ✅ | Member |
| POST | `/api/projects/:id/members` | ✅ | Admin |
| DELETE | `/api/projects/:id/members/:userId` | ✅ | Admin |

### Tasks
| Method | Endpoint | Role |
|--------|----------|------|
| GET | `/api/projects/:id/tasks` | Member (own), Admin (all) |
| POST | `/api/projects/:id/tasks` | Admin only |
| PUT | `/api/projects/:id/tasks/:taskId` | Admin (full), Member (status only) |
| DELETE | `/api/projects/:id/tasks/:taskId` | Admin only |

### Dashboard
| Method | Endpoint |
|--------|----------|
| GET | `/api/projects/:id/dashboard` |

---

## Deployment on Railway

### Step 1 – Create Railway Account
Go to https://railway.app and sign up.

### Step 2 – Deploy PostgreSQL
1. New Project → Add a service → Database → PostgreSQL
2. Copy the `DATABASE_URL` from the Variables tab

### Step 3 – Deploy Backend
1. New Service → GitHub repo → select your repo
2. Set **Root Directory**: `backend`
3. Set **Start Command**: `npm start`
4. Add environment variables:
   - `DATABASE_URL` (from Step 2)
   - `JWT_SECRET` (any long random string)
   - `NODE_ENV=production`
   - `FRONTEND_URL` (your frontend URL, set after frontend deploy)

### Step 4 – Deploy Frontend
1. New Service → GitHub repo
2. Set **Root Directory**: `frontend`
3. Set **Build Command**: `npm run build`
4. Set **Start Command**: `npx serve dist`
5. Add environment variable:
   - `VITE_API_URL=https://your-backend.railway.app/api`

> ⚠️ **Important**: On Railway, build-time env vars (VITE_*) must be set before the build runs. Set them in Variables before deploying.

### Step 5 – Update CORS
Go back to backend service and update `FRONTEND_URL` to your deployed frontend URL.

---

## Database Schema

```
Users
  id (UUID PK), name, email, password, createdAt, updatedAt

Projects
  id (UUID PK), name, description, createdAt, updatedAt

ProjectMembers (join table)
  id, projectId (FK), userId (FK), role (admin|member)

Tasks
  id (UUID PK), title, description, dueDate, priority (low|medium|high)
  status (todo|in_progress|done), projectId (FK), assigneeId (FK), creatorId (FK)
```

---

## Project Structure

```
taskmanager/
├── backend/
│   ├── src/
│   │   ├── config/database.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── projectController.js
│   │   │   ├── taskController.js
│   │   │   └── dashboardController.js
│   │   ├── middleware/auth.js
│   │   ├── models/
│   │   │   ├── User.js, Project.js, ProjectMember.js, Task.js
│   │   │   └── index.js (associations)
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   └── projects.js
│   │   └── index.js
│   └── package.json
└── frontend/
    ├── src/
    │   ├── context/AuthContext.jsx
    │   ├── pages/
    │   │   ├── Login.jsx, Signup.jsx
    │   │   ├── ProjectList.jsx, ProjectDetail.jsx
    │   │   └── Dashboard.jsx
    │   ├── components/Layout.jsx
    │   └── utils/api.js
    └── package.json
```
