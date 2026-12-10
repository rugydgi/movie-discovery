const movies = [
    { id: 900001, title: 'Inception', release_date: '2010-07-16', genres: ['action', 'adventure', 'scifi'], overview: 'A skilled thief enters people’s dreams to steal secrets and is offered a chance to erase his past.', trailer_key: '8hP9D6kZseM' },
    { id: 900002, title: 'Interstellar', release_date: '2014-11-07', genres: ['adventure', 'drama', 'scifi'], overview: 'A team of explorers travels beyond this galaxy to discover whether mankind has a future among the stars.', trailer_key: 'zSWdZVtXT7E' },
    { id: 900003, title: 'The Dark Knight', release_date: '2008-07-18', genres: ['action', 'drama', 'thriller'], overview: 'Batman faces a criminal mastermind who wants to plunge Gotham into chaos.', trailer_key: 'EXeTwQWrcwY' },
    { id: 900004, title: 'The Matrix', release_date: '1999-03-31', genres: ['action', 'scifi'], overview: 'A computer hacker discovers that the world he knows is a simulation and joins a rebellion against its creators.', trailer_key: 'vKQi3bBA1y8' },
    { id: 900005, title: 'The Batman', release_date: '2022-03-04', genres: ['action', 'drama', 'thriller'], overview: 'Batman investigates a series of crimes that reveal corruption in Gotham City.', trailer_key: 'mqqft2x_Aa4' },
    { id: 900006, title: 'Dune: Part Two', release_date: '2024-03-01', genres: ['action', 'adventure', 'scifi'], overview: 'Paul Atreides joins Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.', trailer_key: 'Way9Dexny3w' },
    { id: 900007, title: 'Oppenheimer', release_date: '2023-07-21', genres: ['drama', 'thriller'], overview: 'The story of J. Robert Oppenheimer and the race to develop the first atomic bomb.', trailer_key: 'bK6ldnjE3Y0' },
    { id: 900008, title: 'Everything Everywhere All at Once', release_date: '2022-03-25', genres: ['action', 'adventure', 'comedy', 'scifi'], overview: 'An exhausted laundromat owner is swept into an adventure across the multiverse.', trailer_key: 'wxN1T1uxQ2g' },
    { id: 900009, title: 'Spider-Man: Across the Spider-Verse', release_date: '2023-06-02', genres: ['action', 'adventure', 'scifi'], overview: 'Miles Morales meets a team of Spider-People protecting the multiverse.', trailer_key: 'cqGjhVJWtEg' },
    { id: 900010, title: 'Barbie', release_date: '2023-07-21', genres: ['adventure', 'comedy', 'romance'], overview: 'Barbie and Ken leave their perfect world and discover the joys and challenges of life in the real world.', trailer_key: 'pBk4NYhWNMM' },
    { id: 900011, title: 'The Grand Budapest Hotel', release_date: '2014-03-28', genres: ['adventure', 'comedy', 'drama'], overview: 'A legendary concierge and his protégé become caught up in the theft of a priceless painting.', trailer_key: '1Fg5iWmQjwk' },
    { id: 900012, title: 'Whiplash', release_date: '2014-10-10', genres: ['drama'], overview: 'A young drummer pushes himself to the limit under the demanding guidance of a renowned instructor.', trailer_key: '7d_jQycdQGo' },
    { id: 900013, title: 'Get Out', release_date: '2017-02-24', genres: ['horror', 'thriller'], overview: 'A weekend visit to meet his girlfriend’s family becomes a disturbing mystery.', trailer_key: 'sRfnevzM9kQ' }
];

const pageSize = 8;
const genres = new Set(['action', 'adventure', 'comedy', 'drama', 'horror', 'romance', 'scifi', 'thriller']);

function parsePage(value) {
    const page = Number(value || 1);
    return Number.isInteger(page) && page >= 1 ? page : null;
}

function formatMovie(movie) {
    return {
        id: movie.id,
        title: movie.title,
        release_date: movie.release_date,
        overview: movie.overview,
        genres: movie.genres,
        poster_url: `https://i.ytimg.com/vi/${movie.trailer_key}/hqdefault.jpg`
    };
}

function sendPage(res, matches, page) {
    const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
    const start = (page - 1) * pageSize;
    res.json({
        success: true,
        page,
        total_pages: totalPages,
        total_results: matches.length,
        results: matches.slice(start, start + pageSize).map(formatMovie)
    });
}

function getPopularMovies(req, res) {
    const page = parsePage(req.query.page);
    if (!page) {
        return res.status(400).json({ success: false, message: 'Page must be a positive whole number' });
    }
    sendPage(res, movies, page);
}

function searchMovies(req, res) {
    const query = typeof req.query.query === 'string' ? req.query.query.trim().toLocaleLowerCase() : '';
    if (!query || query.length > 100) {
        return res.status(400).json({ success: false, message: 'Search query must be between 1 and 100 characters' });
    }
    const page = parsePage(req.query.page);
    if (!page) {
        return res.status(400).json({ success: false, message: 'Page must be a positive whole number' });
    }
    const matches = movies.filter(movie => `${movie.title} ${movie.overview} ${movie.genres.join(' ')}`.toLocaleLowerCase().includes(query));
    sendPage(res, matches, page);
}

function discoverMovies(req, res) {
    const genre = typeof req.query.genre === 'string' ? req.query.genre.toLowerCase() : '';
    if (!genres.has(genre)) {
        return res.status(400).json({ success: false, message: 'A supported movie genre is required' });
    }
    const page = parsePage(req.query.page);
    if (!page) {
        return res.status(400).json({ success: false, message: 'Page must be a positive whole number' });
    }
    sendPage(res, movies.filter(movie => movie.genres.includes(genre)), page);
}

function getMovieTrailer(req, res) {
    const movieId = Number(req.params.movieId);
    const movie = movies.find(item => item.id === movieId);
    if (!Number.isSafeInteger(movieId) || !movie) {
        return res.status(404).json({ success: false, message: 'Movie not found in the local catalogue' });
    }
    res.json({ success: true, trailer: { key: movie.trailer_key, name: `${movie.title} trailer` } });
}

function getMovieDetails(req, res) {
    const movieId = Number(req.params.movieId);
    const movie = movies.find(item => item.id === movieId);
    if (!Number.isSafeInteger(movieId) || !movie) {
        return res.status(404).json({ success: false, message: 'Movie not found in the local catalogue' });
    }
    res.json({ success: true, movie: { ...formatMovie(movie), trailer_key: movie.trailer_key } });
}

module.exports = { getPopularMovies, searchMovies, discoverMovies, getMovieTrailer, getMovieDetails };
