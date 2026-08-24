# PetGroom Log

**Pet grooming management system** — daily logging of appointments,
billing and commissions, team management, analytics, and a dedicated
module (**GroomingTime**) for real-time appointment control, client/pet
records and messaging — all consolidated in a single application.

![PetGroom Log demo](docs/demo.gif)

[![Django](https://img.shields.io/badge/Django-4.2-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/Django%20REST%20Framework-3.15-A30000?logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tests](https://img.shields.io/badge/backend%20tests-119%20passing-4CAF50)](backend)

---

## Table of contents

- [About the project](#about-the-project)
- [Features](#features)
  - [Work day logging](#work-day-logging)
  - [GroomingTime — control, client management and messaging](#groomingtime--control-client-management-and-messaging)
  - [Management and analytics (manager profile)](#management-and-analytics-manager-profile)
- [Tech stack](#tech-stack)
- [Architecture and project structure](#architecture-and-project-structure)
- [Running locally](#running-locally)
- [Environment variables](#environment-variables)
- [Tests](#tests)
- [Screenshots and demo GIF](#screenshots-and-demo-gif)
- [Production deployment](#production-deployment)
- [API reference](#api-reference)
- [License](#license)

---

## About the project

**PetGroom Log** was born to solve a real problem for a pet groomer:
replacing spreadsheets with a single application where every work day,
every animal seen, every service performed and every communication with
the client are recorded consistently — with automatic billing and
commission calculations, and a consolidated view for whoever manages a
team of multiple groomers and stores.

It has two user profiles:

- **Groomer** — logs their own work days, the animals seen, the services
  performed, and uses GroomingTime to run an appointment from start to
  finish.
- **Manager** — sees everything the team's groomers log, manages stores
  and the service catalog, sets commissions, and has consolidated
  analytics (Groomer Matrix, Service Analytics).

## Features

### Work day logging

Each groomer logs their work days per store, with the animals seen and
the services performed on each one. The total amount and the commission
are calculated automatically, with export to XLSX.

![Dashboard — Work Days](docs/screenshots/dashboard.png)

### GroomingTime — control, client management and messaging

A module dedicated to the lifecycle of an appointment, accessible via the
**GroomingTime** button in the sidebar (below Settings), with five areas:

**Panel** — real-time appointment control: timer, step-by-step progress
(Prep → Bath → Drying → Brushing → Trimming → Finishing), automatic
warning in the last 5 minutes, and appointment completion.

![GroomingTime — Panel](docs/screenshots/groomingtime-painel.png)

**Clients** — client (owner) and pet records, with search and
per-client stats (number of pets, appointments, total spent, last
visit).

![GroomingTime — Clients](docs/screenshots/groomingtime-cadastro.png)

**Messages** — communication history with each client (WhatsApp, SMS,
phone, e-mail or in person), with an automatic "almost ready" notice sent
from the Panel and manual message composition.

![GroomingTime — Messages](docs/screenshots/groomingtime-mensagens.png)

**History** — consolidated data: total clients, pets, completed
appointments and revenue, with the full appointment history list.

![GroomingTime — History](docs/screenshots/groomingtime-historico.png)

**Performance Data** — the professional's monthly performance (a bar
chart of appointments or revenue per month) and the daily breakdown by
date; a manager can filter by professional, a groomer only sees their own
performance.

![GroomingTime — Performance Data](docs/screenshots/groomingtime-performance.png)

### Management and analytics (manager profile)

- **Settings** — store and service catalog (fixed prices), commission
  percentages for regular/complementary days.
- **Groomers** — creating and managing groomer accounts, store
  assignment.
- **Matrix** — consolidated view of sessions, animals, revenue and
  commission per groomer, on a single screen.
- **Service Analytics** — performance by service type and by groomer.

<table>
<tr>
<td><img src="docs/screenshots/settings.png" alt="Settings" /></td>
<td><img src="docs/screenshots/matrix.png" alt="Groomer Matrix" /></td>
</tr>
<tr>
<td colspan="2"><img src="docs/screenshots/analytics.png" alt="Service Analytics" /></td>
</tr>
</table>

## Tech stack

**Backend**
- [Django](https://www.djangoproject.com/) + [Django REST Framework](https://www.django-rest-framework.org/)
- [Simple JWT](https://django-rest-framework-simplejwt.readthedocs.io/) — token authentication
- SQLite in development · PostgreSQL in production (via `DATABASE_URL`)
- [pytest](https://pytest.org) + `pytest-django` — 119 automated tests
- `openpyxl` — Excel report export

**Frontend**
- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vitejs.dev/)
- [TanStack Query](https://tanstack.com/query) — data-fetching and cache
- [React Hook Form](https://react-hook-form.com/) — forms
- [React Router](https://reactrouter.com/) — routing
- [Zustand](https://zustand-demo.pmnd.rs/) — authentication state (persisted)
- [Tailwind CSS](https://tailwindcss.com/) — a bespoke design system ("Bauhaus": black-and-white base, near-square corners, Helvetica-style typography, small Bauhaus-red/blue/yellow accents)
- [Lucide](https://lucide.dev/) — iconography

## Architecture and project structure

```
pet-API/
├── backend/
│   ├── config/                  # settings, urls, wsgi (Django project)
│   └── apps/
│       ├── accounts/             # users, JWT, groomer management
│       ├── groomer/               # stores, services, work days,
│       │                          #  animals, commissions, matrix, analytics
│       └── groomingtime/          # clients, pets, appointments, messages
├── frontend/
│   └── src/
│       ├── api/                   # HTTP clients per domain (axios)
│       ├── components/            # shared components + groomingtime/
│       ├── pages/                 # one page per route
│       ├── store/                 # global state (auth)
│       └── types/                 # shared TypeScript types
├── docs/                          # screenshots and GIF used in this README
└── scripts/capture/                # Playwright script that generates the screenshots/GIF
```

Each Django app exposes its own `urls.py`/`viewsets.py`/`serializers.py`,
following the same pattern across the whole codebase: permissions by
profile (`IsAuthenticated` / `IsManager`), querysets filtered by the
authenticated user, and DRF `@action`s for operations that aren't plain
CRUD (starting an appointment, changing step, notifying the client,
exporting to XLSX...).

## Running locally

Prerequisites: Python 3.11+, Node.js 18+, npm.

```bash
# 1. Backend
cd backend
python -m venv venv
venv\Scripts\activate          # Windows — on Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env           # adjust if needed (works with the defaults)
python manage.py migrate
python manage.py runserver     # http://localhost:8000

# 2. Frontend (in another terminal)
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

On Windows, the `start.ps1` script at the repository root starts both
servers at once and opens the browser automatically:

```powershell
.\start.ps1
```

## Environment variables

Defined in `backend/.env` (see `backend/.env.example`):

| Variable | Description | Dev default |
|---|---|---|
| `SECRET_KEY` | Django secret key | development key (change in production) |
| `DEBUG` | Debug mode | `True` |
| `ALLOWED_HOSTS` | Allowed hosts, comma-separated | `localhost,127.0.0.1` |
| `CORS_ALLOWED_ORIGINS` | Allowed CORS origins | `http://localhost:5173` |
| `DATABASE_URL` | Database URL (Postgres) — see [Production deployment](#production-deployment) | not set → local SQLite |
| `DOG_API_KEY` / `CAT_API_KEY` | Optional keys for [thedogapi.com](https://thedogapi.com)/[thecatapi.com](https://thecatapi.com) (breed list) | empty (works without, with lower rate limits) |

## Tests

```bash
cd backend
python -m pytest
```

119 tests covering authentication, data isolation between groomers,
commission business rules, exports, and the entire GroomingTime lifecycle
(client records, appointment control, messaging, consolidated history).

## Screenshots and demo GIF

The images in `docs/screenshots/` and `docs/demo.gif` in this README are
generated automatically by a [Playwright](https://playwright.dev) script
— they are not edited by hand. With the backend and frontend running
locally:

```bash
cd backend && python manage.py seed_demo_data   # idempotent demo data
cd scripts/capture
npm install
npm run capture
```

The script logs in as `demo_manager`, navigates through every main
screen (including the five GroomingTime areas), takes a screenshot of
each one into `docs/screenshots/`, records video of the whole session
and converts it to `docs/demo.gif` (via `ffmpeg`, required on the
`PATH`). See `scripts/capture/capture.mjs` for details and
`docs/screenshots/README.md` for the list of generated files.

## Production deployment

By default, the app uses SQLite (a local file — suitable only for
development). For production, set the `DATABASE_URL` environment
variable and Django automatically switches to PostgreSQL, with no code
changes required:

```
DATABASE_URL=postgres://user:password@host:5432/db_name
```

Checklist before publishing:

- [ ] `DEBUG=False`
- [ ] `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` set to the real domain
- [ ] `SECRET_KEY` generated from scratch (not the development one)
- [ ] `DATABASE_URL` pointing to a managed PostgreSQL instance
- [ ] `python manage.py migrate` run against that database
- [ ] `npm run build` in the frontend, and serve the static content from `frontend/dist/`

## API reference

All endpoints require JWT authentication (`Authorization: Bearer <token>`),
except login/register.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/token/` | Login (get access/refresh token) |
| `POST` | `/api/auth/token/refresh/` | Refresh the access token |
| `POST` | `/api/auth/register/` | Create a groomer account |
| `GET` | `/api/auth/me/` | Authenticated user's profile |
| `GET/POST` | `/api/auth/groomers/` | List/create groomers *(manager)* |
| `GET/POST` | `/api/stores/` · `/api/services/` | Stores and service catalog |
| `GET/POST` | `/api/sessions/` | Work days |
| `GET` | `/api/sessions/export/` | Export work days to XLSX |
| `GET/POST` | `/api/animals/` | Animals seen in a work day |
| `GET` | `/api/matrix/` | Consolidated matrix per groomer *(manager)* |
| `GET` | `/api/analytics/services/` | Analysis by service *(manager)* |
| `GET/PATCH` | `/api/commission-settings/` | Commission percentages |
| `GET/POST` | `/api/groomingtime/clients/` · `/pets/` | Client and pet records |
| `GET/POST` | `/api/groomingtime/appointments/` | Appointments |
| `POST` | `/api/groomingtime/appointments/{id}/start/` | Start an appointment |
| `POST` | `/api/groomingtime/appointments/{id}/set-step/` | Advance the service step |
| `POST` | `/api/groomingtime/appointments/{id}/notify/` | Notify the client (logs a message) |
| `POST` | `/api/groomingtime/appointments/{id}/finish/` | Complete the appointment |
| `GET/POST` | `/api/groomingtime/messages/` | Message history |
| `GET` | `/api/groomingtime/summary/` | Totals and consolidated history |

## License

Not yet defined — to be decided by the project's author.
