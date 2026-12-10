const pool = require('../db/connection');

function getSessionToken(cookieHeader = '') {
    const match = cookieHeader.match(/(?:^|;)\s*session_token=([^;]+)/);
    if (!match) return null;

    try {
        return decodeURIComponent(match[1]);
    } catch (error) {
        return null;
    }
}

async function requireAuth(req, res, next) {
    const sessionToken = getSessionToken(req.headers.cookie);
    if (!sessionToken) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    try {
        const result = await pool.query(
            `SELECT u.id, u.username, u.email
             FROM sessions s
             JOIN users u ON s.user_id = u.id
             WHERE s.session_token = $1
             AND s.expires_at > CURRENT_TIMESTAMP`,
            [sessionToken]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired session'
            });
        }

        req.user = result.rows[0];
        next();
    } catch (error) {
        console.error('Authentication lookup failed:', error.message);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
}

module.exports = { requireAuth, getSessionToken };
