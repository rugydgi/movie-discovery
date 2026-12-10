const pool = require('../db/connection');

const statuses = new Set(['Watching', 'Plan to Watch', 'Watched', 'Dropped']);
const posterPathPattern = /^\/[A-Za-z0-9._/-]+$/;

function parseApiMovieId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function getPosterUrl(posterPath) {
    if (typeof posterPath !== 'string' || !posterPathPattern.test(posterPath) || posterPath.includes('..')) {
        return null;
    }
    return `https://image.tmdb.org/t/p/w500${posterPath}`;
}

function getLocalImageUrl(value) {
    if (typeof value !== 'string') return null;
    const match = value.match(/^https:\/\/i\.ytimg\.com\/vi\/([A-Za-z0-9_-]{11})\/hqdefault\.jpg$/);
    return match ? value : null;
}

function getTrailerUrl(value) {
    if (typeof value !== 'string') return null;
    const match = value.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{11})$/);
    return match ? value : null;
}

async function getLibrary(req, res) {
    try {
        const result = await pool.query(
            `SELECT m.api_movie_id, m.title, m.poster_url, m.trailer_url,
                    l.status, l.is_favorite, l.rating, l.created_at
             FROM library l
             JOIN movies m ON m.id = l.movie_id
             WHERE l.user_id = $1
             ORDER BY l.created_at DESC, m.title ASC`,
            [req.user.id]
        );
        res.json({ success: true, movies: result.rows });
    } catch (error) {
        console.error('Library load failed:', error.message);
        res.status(500).json({ success: false, message: 'Unable to load your library' });
    }
}

async function addToLibrary(req, res) {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const apiMovieId = parseApiMovieId(body.apiMovieId);
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const status = body.status || 'Plan to Watch';
    if (!apiMovieId || !title || title.length > 255 || !statuses.has(status)) {
        return res.status(400).json({ success: false, message: 'A valid movie, title and library status are required' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const movie = await client.query(
            `INSERT INTO movies (api_movie_id, title, poster_url, trailer_url)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (api_movie_id) DO UPDATE
             SET title = EXCLUDED.title,
                 poster_url = COALESCE(EXCLUDED.poster_url, movies.poster_url),
                 trailer_url = COALESCE(EXCLUDED.trailer_url, movies.trailer_url)
             RETURNING id`,
            [apiMovieId, title, getLocalImageUrl(body.posterUrl) || getPosterUrl(body.posterPath), getTrailerUrl(body.trailerUrl)]
        );
        const saved = await client.query(
            `INSERT INTO library (user_id, movie_id, status, is_favorite)
             VALUES ($1, $2, $3, false)
             ON CONFLICT (user_id, movie_id) DO NOTHING`,
            [req.user.id, movie.rows[0].id, status]
        );
        const result = await client.query(
            `SELECT m.api_movie_id, m.title, m.poster_url, m.trailer_url,
                    l.status, l.is_favorite, l.rating, l.created_at
             FROM library l
             JOIN movies m ON m.id = l.movie_id
             WHERE l.user_id = $1 AND m.api_movie_id = $2`,
            [req.user.id, apiMovieId]
        );
        await client.query('COMMIT');
        res.status(saved.rowCount ? 201 : 200).json({
            success: true,
            message: saved.rowCount ? 'Movie added to your library' : 'Movie is already in your library',
            movie: result.rows[0]
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Library add failed:', error.message);
        res.status(500).json({ success: false, message: 'Unable to save this movie' });
    } finally {
        client.release();
    }
}

async function updateLibraryItem(req, res) {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const apiMovieId = parseApiMovieId(req.params.apiMovieId);
    if (!apiMovieId) {
        return res.status(400).json({ success: false, message: 'A valid movie ID is required' });
    }

    const fields = [];
    const values = [req.user.id, apiMovieId];
    if (Object.hasOwn(body, 'status')) {
        if (!statuses.has(body.status)) {
            return res.status(400).json({ success: false, message: 'Choose a valid library status' });
        }
        values.push(body.status);
        fields.push(`status = $${values.length}`);
    }
    if (Object.hasOwn(body, 'isFavorite')) {
        if (typeof body.isFavorite !== 'boolean') {
            return res.status(400).json({ success: false, message: 'Favorite must be true or false' });
        }
        values.push(body.isFavorite);
        fields.push(`is_favorite = $${values.length}`);
    }
    if (Object.hasOwn(body, 'rating')) {
        const rating = body.rating === null || body.rating === '' ? null : Number(body.rating);
        if (rating !== null && (!Number.isFinite(rating) || rating < 0 || rating > 10)) {
            return res.status(400).json({ success: false, message: 'Rating must be between 0 and 10' });
        }
        values.push(rating);
        fields.push(`rating = $${values.length}`);
    }
    if (!fields.length) {
        return res.status(400).json({ success: false, message: 'Provide a status, favorite or rating change' });
    }

    try {
        const result = await pool.query(
            `UPDATE library l
             SET ${fields.join(', ')}
             FROM movies m
             WHERE l.movie_id = m.id
               AND l.user_id = $1
               AND m.api_movie_id = $2
             RETURNING m.api_movie_id, m.title, m.poster_url, l.status, l.is_favorite, l.rating, l.created_at`,
            values
        );
        if (!result.rowCount) {
            return res.status(404).json({ success: false, message: 'Movie not found in your library' });
        }
        res.json({ success: true, movie: result.rows[0] });
    } catch (error) {
        console.error('Library update failed:', error.message);
        res.status(500).json({ success: false, message: 'Unable to update this movie' });
    }
}

async function removeFromLibrary(req, res) {
    const apiMovieId = parseApiMovieId(req.params.apiMovieId);
    if (!apiMovieId) {
        return res.status(400).json({ success: false, message: 'A valid movie ID is required' });
    }
    try {
        const result = await pool.query(
            `DELETE FROM library l
             USING movies m
             WHERE l.movie_id = m.id
               AND l.user_id = $1
               AND m.api_movie_id = $2`,
            [req.user.id, apiMovieId]
        );
        if (!result.rowCount) {
            return res.status(404).json({ success: false, message: 'Movie not found in your library' });
        }
        res.status(204).end();
    } catch (error) {
        console.error('Library removal failed:', error.message);
        res.status(500).json({ success: false, message: 'Unable to remove this movie' });
    }
}

module.exports = { getLibrary, addToLibrary, updateLibraryItem, removeFromLibrary };
