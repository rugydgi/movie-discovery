const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getSessionToken } = require('../backend/middleware/authMiddleware');

test('session token parser handles cookie lists and URL decoding', () => {
    assert.equal(getSessionToken('theme=dark; session_token=abc%2F123; lang=en'), 'abc/123');
});

test('session token parser ignores similarly named cookies', () => {
    assert.equal(getSessionToken('session_token_extra=wrong; theme=dark'), null);
});

test('session token parser safely rejects invalid encoding and missing cookies', () => {
    assert.equal(getSessionToken('session_token=%E0%A4%A'), null);
    assert.equal(getSessionToken(), null);
});
