# Local Development Using Docker Compose

## Requirements

- Docker Desktop
- Docker Compose
- Git

## Environment Configuration

Create a root `.env` file based on `.env.example`.

Use random hex values of at least 32 bytes for both variables. Never commit .env.
From PowerShell, run `node scripts/setup-local.cjs` to create the root file if absent.
Run `node scripts/test-isolated.cjs` for a separate temporary PostgreSQL instance and the API tests.
The backend image resolves the missing lock entries before npm ci. For the repository, run
`npm.cmd install --package-lock-only --ignore-scripts` in backend and review and commit package-lock.json with the authentication change before merging.

## Start the Application

```bash
docker compose up --build -d --wait
docker compose exec backend npm run db:seed
docker compose ps
```

## Application URLs

- Frontend: http://localhost:5173
- Backend: http://localhost:3000/api/v1
- Health: http://localhost:3000/api/v1/health

## Stop the Application

```bash
docker compose down
```

Database data is stored in a named Docker volume.
