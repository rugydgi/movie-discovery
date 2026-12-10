# Movie Discovery

A responsive movie catalogue with account sessions and a PostgreSQL-backed personal library. The movie catalogue is bundled with the project, so no movie API account or API key is needed.

## Requirements

- Node.js 18 or newer
- PostgreSQL

## Setup

1. Install dependencies with `npm install`.
2. Create `backend/.env` from `backend/.env.example` and set your PostgreSQL username. Keep `backend/.env` local; Git ignores it.
3. Create the `movie_discovery` database, then run `psql -d movie_discovery -f database/schema.sql`. The schema uses `CREATE TABLE IF NOT EXISTS` and does not remove existing rows.
4. Run `npm start` and open `http://localhost:3000`.

## Features

- Registration with bcrypt password hashes, login, 24-hour database sessions and logout.
- A curated local catalogue with title search, genre discovery, and pagination.
- YouTube trailer embeds and video thumbnail images. The catalogue itself works without an API key.
- Personal library entries with status, favorite and rating fields.
- Responsive layouts, accessible form labels, status messages, page titles and descriptions.

## API

- `POST /api/register`, `POST /api/login`, `POST /api/logout`
- `GET /api/profile`
- `GET /api/movies/popular?page=1`
- `GET /api/movies/search?query=...&page=1`
- `GET /api/movies/discover?genre=action&page=1`
- `GET /api/movies/:movieId`
- `GET /api/movies/:movieId/trailer`
- `GET /api/library`, `POST /api/library`
- `PATCH /api/library/:apiMovieId`, `DELETE /api/library/:apiMovieId`

## Checks

- Run unit tests with `npm test`.
- Check the local database with `GET /api/test-db`.

YouTube thumbnails and trailers are loaded from YouTube. The catalogue contains a curated selection; add more entries in `backend/controllers/movieController.js`.
