// BoostPanel dedicated auth pages (/login, /register).
// Uses only the real backend endpoints in routes/auth.js:
//   POST /auth/login, POST /auth/register.
// There is NO Google OAuth and NO OTP endpoint — neither is faked here.

function nextUrl() {
  const p = new URLSearchParams(location.search).get('next');
  return p && p.startsWith('/') && !p.startsWith('//') ? p : '/dashboard';
}

function showAuthError(text) {
  const el = document.getElementById('authErrorMsg');
  if (!el) return;
  el.textContent = text;
  el.style.display = 'block';
}

document.addEventListener('DOMContentLoaded', () => {
  // Password show/hide toggles.
  document.querySelectorAll('.bp-pw-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
      btn.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
    });
  });

  // Strip spaces from username as you type (smmrx behaviour, same rule as backend).
  const regUser = document.getElementById('regUsername');
  if (regUser) regUser.addEventListener('input', () => { regUser.value = regUser.value.replace(/\s+/g, ''); });

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('loginSubmitBtn');
      btn.disabled = true;
      try {
        const res = await fetch('/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: document.getElementById('loginUsername').value.trim(),
            password: document.getElementById('loginPassword').value,
            remember_me: document.getElementById('loginRemember').checked
          })
        });
        const data = await res.json();
        if (!res.ok) { showAuthError(data.error || 'Login failed'); return; }
        location.href = nextUrl();
      } catch (err) {
        showAuthError('Connection error. Please try again.');
      } finally {
        btn.disabled = false;
      }
    });
  }

  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = document.getElementById('regPassword').value;
      const confirm = document.getElementById('regConfirm').value;
      if (password !== confirm) { showAuthError('Passwords do not match.'); return; }
      const btn = document.getElementById('registerSubmitBtn');
      btn.disabled = true;
      try {
        const res = await fetch('/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: document.getElementById('regUsername').value.trim(),
            email: document.getElementById('regEmail').value.trim(),
            password
          })
        });
        const data = await res.json();
        if (!res.ok) { showAuthError(data.error || 'Registration failed'); return; }
        location.href = nextUrl();
      } catch (err) {
        showAuthError('Connection error. Please try again.');
      } finally {
        btn.disabled = false;
      }
    });
  }
});
