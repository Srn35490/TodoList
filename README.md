# TodoList

A responsive full-stack task management application that allows users to securely create, organize, update, search and manage their personal tasks.

The application is designed with simplicity, maintainability, security and usability in mind.

## Features

- User registration, login and logout
- Secure JWT-based authentication using HttpOnly cookies
- User-specific task management
- Create, view, update and delete tasks
- Task descriptions, priorities, statuses and due dates
- Case-insensitive task search
- Task status filtering
- Task completion and reopening
- Dashboard statistics
- Overdue task indicators
- Persistent drag-and-drop task reordering
- Mouse, touch and keyboard sorting
- Responsive desktop and mobile layouts
- Loading indicators and error handling
- Backend integration tests

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Icons | Lucide React |
| Drag and drop | dnd-kit |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Authentication | JWT, bcrypt, HttpOnly cookies |
| Validation | Zod |
| Security | Helmet, CORS, express-rate-limit |
| Testing | Jest, Supertest |
| Local infrastructure | Docker Compose |


## Screenshots

### Dashboard

![Task Dashboard](docs/screenshots/dashboard.png)

### Login

![Login Page](docs/screenshots/login.png)

### Task Details

![Task Details](docs/screenshots/task-detail.png)

### Mobile View

![Mobile Dashboard](docs/screenshots/mobile.png)


## Architecture

The application follows a straightforward three-tier architecture.

```text
+-----------------------------------+
|          React Frontend           |
|                                   |
| Authentication, Dashboard, Tasks  |
| Search, Filters, Drag and Drop    |
+-----------------+-----------------+
                  |
                  | HTTP / REST API
                  | HttpOnly Cookie
                  v
+-----------------------------------+
|          Express Backend          |
|                                   |
| Routes -> Middleware              |
|        -> Controllers             |
|        -> Services                |
|                                   |
| Authentication and Validation     |
+-----------------+-----------------+
                  |
                  | Prisma ORM
                  v
+-----------------------------------+
|            PostgreSQL             |
|                                   |
|         Users and Tasks           |
+-----------------------------------+
```

The frontend communicates with the backend using REST APIs. During development, Vite proxies requests under `/api` to the Express server.

The backend separates routing, validation, authentication, controllers and business logic. Prisma manages database access and schema migrations.

## Project Structure

```text
TodoList/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   └── integration/
│   ├── .env.example
│   ├── .env.test.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── .gitignore
└── README.md
```

Docker Compose configuration is provided at the repository root.

## Prerequisites

The application can be run locally on macOS using:

- Node.js 24
- npm
- Git
- Docker Desktop with Docker Compose

Verify the installed tools:

```bash
node --version
npm --version
git --version
docker --version
docker compose version
```

The project was developed using Node.js 24.

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd TodoList
```

For a private repository, ensure that your GitHub account has been granted access.

### 2. Start PostgreSQL

From the repository root:

```bash
docker compose up -d postgres
```

Verify the container:

```bash
docker compose ps
```

The local database uses port 5432.

### 3. Configure the backend

```bash
cd backend
npm ci
cp .env.example .env
```

Generate a random JWT secret:

```bash
openssl rand -hex 32
```

Update `JWT_SECRET` in `.env` with the generated value.

The default development configuration is:

```dotenv
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://todo_user:todo_dev_password@localhost:5432/todo_db?schema=public
JWT_SECRET=your-generated-secret
FRONTEND_URL=http://localhost:5173
```

The database credentials above are intended for local development only.

### 4. Initialize the database

From the backend directory:

```bash
npx prisma generate
npx prisma migrate deploy
```

These commands generate the Prisma client and apply the committed database migrations.

### 5. Start the backend

```bash
npm run dev
```

The backend will be available at:

http://localhost:3001

Health endpoint:

http://localhost:3001/api/health

### 6. Start the frontend

Open a separate terminal from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open the application in your browser:

http://localhost:5173

Register a new account to begin managing tasks.

No preconfigured user account is required.

## Application Usage

1. Register a new account or sign in.
2. Select **New task** to create a task.
3. Provide a title and optional description, priority and due date.
4. Select an appropriate task status.
5. Use the dashboard checkbox to complete or reopen tasks.
6. Select an existing task to view, edit or delete it.
7. Search tasks using their title or description.
8. Filter tasks by status.
9. Use the drag handle to rearrange tasks.

Task order is saved in PostgreSQL and retained after refreshing the page or signing in again.

Reordering is disabled while search or status filters are active because the reorder endpoint requires the complete task list.

## REST API

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application health |
| GET | `/api/ready` | Database readiness |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/logout` | Clear the authentication cookie |
| GET | `/api/auth/me` | Retrieve the authenticated user |

### Tasks

All task endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | Retrieve the user's tasks |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks/:id` | Retrieve a task |
| PATCH | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |
| PATCH | `/api/tasks/reorder` | Persist task ordering |

The task listing endpoint supports optional `search` and `status` query parameters.

Example:

```http
GET /api/tasks?search=project&status=PENDING
```

### Create Task Request

```json
{
  "title": "Complete project documentation",
  "description": "Write installation instructions",
  "status": "PENDING",
  "priority": "HIGH",
  "dueDate": "2027-01-15T18:00:00.000Z"
}
```

### Update Task Request

```json
{
  "status": "COMPLETED"
}
```

### Reorder Tasks Request

```json
{
  "taskIds": [
    "550e8400-e29b-41d4-a716-446655440003",
    "550e8400-e29b-41d4-a716-446655440001",
    "550e8400-e29b-41d4-a716-446655440002"
  ]
}
```

The UUIDs are illustrative. Actual requests must contain all task IDs belonging to the authenticated user, in the desired order.

### HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successful request without a response body |
| 400 | Invalid request |
| 401 | Authentication required or invalid credentials |
| 404 | Resource not found |
| 409 | Conflict, such as duplicate registration |
| 413 | Request body too large |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |
| 503 | Database readiness check failed |

## Database Design

The database contains two primary entities.

```text
+---------------------+
|        User         |
+---------------------+
| id (PK)             |
| name                |
| email (unique)      |
| passwordHash        |
| createdAt           |
| updatedAt           |
+----------+----------+
           |
           | One-to-many
           |
+----------v----------+
|        Task         |
+---------------------+
| id (PK)             |
| userId (FK)         |
| title               |
| description         |
| status              |
| priority            |
| dueDate             |
| position            |
| version             |
| createdAt           |
| updatedAt           |
+---------------------+
```

Each task belongs to exactly one user.

Task statuses:

- PENDING
- IN_PROGRESS
- COMPLETED

Task priorities:

- LOW
- MEDIUM
- HIGH

The `position` field determines the user's task ordering. Database indexes support user-scoped task retrieval and filtering.

The `version` field tracks task modifications. It is not currently used for optimistic concurrency enforcement.

## Design Decisions

### Simple Architecture

A modular Express backend and React frontend were selected instead of microservices. This reduces deployment complexity and keeps the application easy to understand and maintain.

### PostgreSQL and Prisma

PostgreSQL provides relational integrity, transactions and reliable persistence. Prisma provides type-safe database access and version-controlled schema migrations.

### Authentication

JWT-based authentication uses HttpOnly cookies rather than storing tokens in browser localStorage.

Passwords are hashed using bcrypt. Authentication middleware validates the token before allowing access to protected task endpoints.

### User Isolation

Every task operation is scoped to the authenticated user. Requests for tasks belonging to another user return a not-found response.

### State Management

React Context is used for authentication. Task state is maintained locally within the relevant pages.

A global state-management library was unnecessary for the application's size.

### Search and Filtering

The backend supports search and filtering through query parameters.

The current frontend loads the user's task list and performs search and filtering locally to provide immediate results and maintain consistent dashboard statistics.

Server-side pagination and filtering can be adopted if task volumes increase.

### Persistent Task Ordering

Task order is stored in PostgreSQL rather than browser localStorage.

Task creation, deletion and reordering use transactions and a shared user-row locking strategy to prevent conflicting position changes.

The frontend applies an optimistic reorder and restores the previous order if the API request fails.

### Error Handling

The backend uses centralized error handling and structured request validation.

The frontend displays API errors, loading indicators and retry options where appropriate.

## Security

The application implements:

- Password hashing using bcrypt
- Signed JWT authentication with expiration
- HttpOnly authentication cookies
- Secure cookies in production
- SameSite cookie protection
- Request validation using Zod
- User-scoped authorization
- Authentication rate limiting
- Security headers using Helmet
- Restricted CORS configuration
- Request body size limits
- Environment-based secret configuration
- Parameterized database queries

Production credentials and JWT secrets must not be committed to version control.

## Testing

Backend integration tests use Jest and Supertest with a separate PostgreSQL test database.

The tests cover authentication, task CRUD operations, input validation, user isolation, search, filtering, concurrent task creation and persistent task reordering.

### Configure the test database

From the repository root, with PostgreSQL running:

```bash
docker compose exec postgres psql \
  -U todo_user \
  -d todo_db \
  -c "CREATE DATABASE todo_test_db;"
```

This command is required only once. If the test database already exists, skip it.

Configure the test environment:

```bash
cd backend
cp .env.test.example .env.test
```

Apply migrations to the test database:

```bash
DATABASE_URL="postgresql://todo_user:todo_dev_password@localhost:5432/todo_test_db?schema=public" \
npx prisma migrate deploy
```

Run integration tests:

```bash
npm test
```

Generate coverage:

```bash
npm run test:coverage
```

The tests run sequentially because they share a dedicated test database and reset test data between cases.

Never configure the integration tests to use a development or production database.

### Frontend Verification

Frontend functionality is verified manually across desktop and mobile layouts.

Run static analysis and the production build:

```bash
cd frontend
npm run lint
npm run build
```

Automated frontend and browser end-to-end tests are planned future improvements.

## Production Build

Build the backend:

```bash
cd backend
npm ci
npx prisma generate
npm run build
```

Build the frontend from the repository root:

```bash
cd frontend
npm ci
npm run build
```

The compiled application files are generated in the respective `dist` directories.

## Deployment Considerations

For production deployment:

1. Provision a PostgreSQL database.
2. Configure production environment variables.
3. Apply Prisma migrations using `npx prisma migrate deploy`.
4. Build and run the Express backend.
5. Serve the compiled frontend through a static web server.
6. Route `/api` requests to the backend.
7. Configure HTTPS and the appropriate allowed origin.

Serving the frontend and API through the same public origin is recommended to simplify cookie-based authentication.

The development Vite proxy is not part of the production build. A production reverse proxy or equivalent hosting configuration is required.

Use a strong production JWT secret and database credentials.

## Stopping the Application

Stop the frontend and backend development servers using `Ctrl+C`.

From the repository root:

```bash
docker compose down
```

Database data is retained when using the configured persistent volume.

## Known Limitations

- The application retrieves the complete task list without pagination.
- Authentication uses short-lived access tokens without refresh-token rotation.
- Logout clears the browser cookie but does not revoke previously issued JWTs.
- Concurrent changes from multiple browser tabs are not synchronized in real time.
- Task updates use last-write-wins semantics.
- Authentication rate limiting is maintained in application memory.
- Automated frontend and browser end-to-end tests are not included.

These trade-offs keep the implementation focused on the requirements of a small personal task management application.

## Future Improvements

- Automated frontend and end-to-end testing
- Server-side pagination for large task lists
- Refresh-token rotation and session revocation
- Optimistic concurrency control using task versions
- Password reset and email verification
- Distributed rate limiting for multi-instance deployments
- Task reminders and notifications
- Continuous integration and automated deployment

## Conclusion

This project demonstrates a complete full-stack application with secure authentication, RESTful APIs, relational database persistence, responsive interfaces and backend integration testing.

The implementation prioritizes simplicity, maintainability and reliable functionality while providing a clear foundation for future enhancements.