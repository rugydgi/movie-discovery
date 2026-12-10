-- Run with: psql -d movie_discovery -f database/schema.sql
-- All statements are idempotent and preserve existing data.

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movies (
    id SERIAL PRIMARY KEY,
    api_movie_id INTEGER NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    poster_url TEXT,
    trailer_url TEXT
);

CREATE TABLE IF NOT EXISTS library (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Watching', 'Plan to Watch', 'Watched', 'Dropped')),
    is_favorite BOOLEAN DEFAULT FALSE,
    rating NUMERIC(3, 1) CHECK (rating >= 0 AND rating <= 10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, movie_id)
);

CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS library_user_id_idx ON library(user_id);

-- Widen the rating precision to store the full 0.0-10.0 range.
ALTER TABLE library ALTER COLUMN rating TYPE NUMERIC(3, 1);
