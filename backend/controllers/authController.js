const bcrypt = require('bcrypt');
const crypto = require('crypto');
const pool = require('../db/connection');
const { getSessionToken } = require('../middleware/authMiddleware');

function setSessionCookie(res, token, maxAge) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader(
        'Set-Cookie',
        `session_token=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`
    );
}

async function registerUser(req, res) {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !email || !password) {
        return res.status(400).json({ success: false, message: 'Username, email and password are required' });
    }
    if (username.length < 3 || username.length > 50 || !/^[\p{L}\p{N}_-]+$/u.test(username)) {
        return res.status(400).json({ success: false, message: 'Username must be 3-50 letters, numbers, underscores or hyphens' });
    }
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    }
    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters and no more than 72 bytes' });
    }

    try {
        const existingUser = await pool.query(
            'SELECT id FROM users WHERE username = $1 OR email = $2',
            [username, email]
        );
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ success: false, message: 'Username or email already exists' });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const result = await pool.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, username, email, created_at`,
            [username, email, passwordHash]
        );
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            user: result.rows[0]
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ success: false, message: 'Username or email already exists' });
        }
        console.error('Registration failed:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
}

async function loginUser(req, res) {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    try {
        const result = await pool.query(
            'SELECT id, username, email, password_hash FROM users WHERE email = $1',
            [email]
        );
        if (result.rows.length === 0 || !await bcrypt.compare(password, result.rows[0].password_hash)) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const user = result.rows[0];
        const sessionToken = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await pool.query(
            `INSERT INTO sessions (user_id, session_token, expires_at)
             VALUES ($1, $2, $3)`,
            [user.id, sessionToken, expiresAt]
        );
        setSessionCookie(res, sessionToken, 86400);
        res.json({
            success: true,
            message: 'Login successful',
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (error) {
        console.error('Login failed:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
}

async function logoutUser(req, res) {
    try {
        const sessionToken = getSessionToken(req.headers.cookie);
        if (sessionToken) {
            await pool.query('DELETE FROM sessions WHERE session_token = $1', [sessionToken]);
        }
        setSessionCookie(res, '', 0);
        res.json({ success: true, message: 'Logout successful' });
    } catch (error) {
        console.error('Logout failed:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
}

module.exports = { registerUser, loginUser, logoutUser };
