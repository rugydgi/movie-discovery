const registerForm = document.getElementById('registerForm');
const registerMessage = document.getElementById('registerMessage');

registerForm.addEventListener('submit', async event => {
    event.preventDefault();
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    registerMessage.textContent = 'Creating account…';

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, email, password })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Registration failed.');
        registerMessage.textContent = 'Account created successfully. You can now log in.';
        registerForm.reset();
        window.location.href = 'login.html';
    } catch (error) {
        registerMessage.textContent = error.message || 'Unable to connect to the server.';
    }
});
