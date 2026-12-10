const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const pool = require('./db/connection');
const { registerUser, loginUser, logoutUser } = require('./controllers/authController');
const { getPopularMovies, searchMovies, discoverMovies, getMovieTrailer, getMovieDetails } = require('./controllers/movieController');
const { getLibrary, addToLibrary, updateLibraryItem, removeFromLibrary } = require('./controllers/libraryController');
const { requireAuth } = require('./middleware/authMiddleware');

const app = express();
app.disable('x-powered-by');
const PORT = Number(process.env.PORT) || 3000;

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://i.ytimg.com https://image.tmdb.org; connect-src 'self'; frame-src https://www.youtube-nocookie.com; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");
    next();
});
app.use(express.json({ limit: '32kb' }));
app.post('/api/register', registerUser);
app.post('/api/login', loginUser);
app.post('/api/logout', logoutUser);
app.get('/api/movies/popular', getPopularMovies);
app.get('/api/movies/search', searchMovies);
app.get('/api/movies/discover', discoverMovies);
app.get('/api/movies/:movieId', getMovieDetails);
app.get('/api/movies/:movieId/trailer', getMovieTrailer);
app.get('/api/profile', requireAuth, (req, res) => {
    res.json({ success: true, user: req.user });
});
app.get('/api/library', requireAuth, getLibrary);
app.post('/api/library', requireAuth, addToLibrary);
app.patch('/api/library/:apiMovieId', requireAuth, updateLibraryItem);
app.delete('/api/library/:apiMovieId', requireAuth, removeFromLibrary);
app.get('/api/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ success: true, databaseTime: result.rows[0].now });
    } catch (error) {
        console.error('Database check failed:', error.message);
        res.status(500).json({ success: false, message: 'Database connection failed' });
    }
});

app.use(express.static(path.join(__dirname, '../frontend')));
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('Request failed:', error.message);
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
    res.status(status).json({
        success: false,
        message: status === 413
            ? 'Request body is too large'
            : status === 400
                ? 'Invalid request'
                : 'Server error'
    });
});

async function startServer() {
    if (process.env.DATABASE_URL) {
        try {
            const schemaPath = path.join(__dirname, '../database/schema.sql');
            const schema = fs.readFileSync(schemaPath, 'utf8');
            await pool.query(schema);
            console.log('Database schema is ready');
        } catch (error) {
            console.error('Database initialization failed. Check DATABASE_URL and schema.');
            process.exitCode = 1;
            return;
        }
    }

    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

startServer();
