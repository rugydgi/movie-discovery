const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getPopularMovies, searchMovies, discoverMovies, getMovieTrailer, getMovieDetails } = require('../backend/controllers/movieController');

function response() {
    return {
        statusCode: 200,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; }
    };
}

async function run(handler, query = {}, params = {}) {
    const res = response();
    await handler({ query, params, body: {} }, res);
    return res;
}

test('popular movies are served from the local catalogue without credentials', async () => {
    const result = await run(getPopularMovies);
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.success, true);
    assert.equal(result.body.total_results, 13);
    assert.equal(result.body.results.length, 8);
    assert.match(result.body.results[0].poster_url, /^https:\/\/i\.ytimg\.com\/vi\//);
});

test('movie search finds titles case-insensitively', async () => {
    const result = await run(searchMovies, { query: 'dUnE' });
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.results[0].title, 'Dune: Part Two');
});

test('movie search rejects an empty query', async () => {
    const result = await run(searchMovies, { query: '   ' });
    assert.equal(result.statusCode, 400);
    assert.match(result.body.message, /query/i);
});

test('genre discovery filters the local catalogue', async () => {
    const result = await run(discoverMovies, { genre: 'scifi' });
    assert.equal(result.statusCode, 200);
    assert.ok(result.body.results.length > 0);
    assert.ok(result.body.results.every(movie => movie.genres.includes('scifi')));
});

test('genre discovery rejects unsupported genres', async () => {
    const result = await run(discoverMovies, { genre: 'made-up' });
    assert.equal(result.statusCode, 400);
});

test('movie endpoints reject invalid pages', async () => {
    const result = await run(getPopularMovies, { page: '0' });
    assert.equal(result.statusCode, 400);
});

test('movie results paginate the local catalogue', async () => {
    const result = await run(getPopularMovies, { page: '2' });
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.page, 2);
    assert.equal(result.body.results.length, 5);
});

test('trailer endpoint returns the matching YouTube video', async () => {
    const result = await run(getMovieTrailer, {}, { movieId: '900006' });
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.trailer.key, 'Way9Dexny3w');
});

test('trailer endpoint rejects movies outside the local catalogue', async () => {
    const result = await run(getMovieTrailer, {}, { movieId: '123' });
    assert.equal(result.statusCode, 404);
});

test('movie details endpoint returns the synopsis, genres, image and trailer', async () => {
    const result = await run(getMovieDetails, {}, { movieId: '900006' });
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.movie.title, 'Dune: Part Two');
    assert.match(result.body.movie.overview, /Fremen/);
    assert.ok(result.body.movie.genres.includes('scifi'));
    assert.equal(result.body.movie.trailer_key, 'Way9Dexny3w');
    assert.match(result.body.movie.poster_url, /i\.ytimg\.com/);
});

test('movie details endpoint rejects IDs outside the local catalogue', async () => {
    const result = await run(getMovieDetails, {}, { movieId: '123' });
    assert.equal(result.statusCode, 404);
});
