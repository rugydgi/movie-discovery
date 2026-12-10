const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT) || 5432,
    database: process.env.PGDATABASE || 'movie_discovery',
    user: process.env.PGUSER || process.env.USER,
    password: process.env.PGPASSWORD || undefined,
    connectionTimeoutMillis: 5000
});

module.exports = pool;
