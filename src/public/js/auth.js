(() => {
  'use strict';

  const TOKEN_STORAGE_KEY = 'unicipher-token';
  const dialog = document.querySelector('#auth-dialog');
  const form = document.querySelector('#auth-form');
  const usernameInput = document.querySelector('#auth-username');
  const passwordInput = document.querySelector('#auth-password');
  const confirmInput = document.querySelector('#auth-confirm-password');
  const submitButton = document.querySelector('#auth-submit');
  const switchButton = document.querySelector('#auth-switch-button');
  const errorMessage = document.querySelector('#auth-error');
  const guestActions = document.querySelector('#guest-actions');
  const memberActions = document.querySelector('#member-actions');
  const profileButton = document.querySelector('#profile-button');
  const profileMenu = document.querySelector('#profile-menu');

  let mode = 'login';
  let accessToken = '';
  let currentUser = null;
  let authRequest = null;
  let restoreRequest = null;
  let expiryTimer = null;

  function closeProfileMenu() {
    profileMenu.hidden = true;
    profileButton.setAttribute('aria-expanded', 'false');
  }

  function renderAccount() {
    guestActions.hidden = currentUser !== null;
    memberActions.hidden = currentUser === null;
    document.querySelector('#profile-username').textContent = currentUser?.username || '';
    profileButton.title = currentUser ? `Logged in as ${currentUser.username}` : 'Profile';
    closeProfileMenu();
  }

  function writeStoredToken(token) {
    try {
      if (token) window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      else window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // The current session still works in memory when browser storage is unavailable.
    }
  }

  function stopRestoringSession() {
    restoreRequest?.abort();
    restoreRequest = null;
  }

  function clearSession() {
    stopRestoringSession();
    window.clearTimeout(expiryTimer);
    expiryTimer = null;
    accessToken = '';
    currentUser = null;
    writeStoredToken('');
    renderAccount();
  }

  function scheduleExpiry(expiresAt) {
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      clearSession();
      return;
    }
    expiryTimer = window.setTimeout(
      () => scheduleExpiry(expiresAt),
      Math.min(remaining, 2147483647),
    );
  }

  function saveSession(token, user) {
    window.clearTimeout(expiryTimer);
    accessToken = token;
    currentUser = user;
    writeStoredToken(token);
    renderAccount();

    // Expiry controls the header only. The backend verifies JWTs on protected requests.
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const claims = JSON.parse(window.atob(payload));
      if (Number.isFinite(claims.exp)) scheduleExpiry(claims.exp * 1000);
    } catch {
      // The profile endpoint has already verified the token's signature and expiry.
    }
  }

  async function requestJson(url, options) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message =
        response.status === 401
          ? 'Invalid username or password.'
          : data.message || data.error || 'Unable to complete the request. Please try again.';
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  async function loadProfile(token, signal) {
    const data = await requestJson('/api/users/me', {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    if (!data.user || typeof data.user.username !== 'string') {
      throw new Error('Unable to load your profile. Please try again.');
    }
    return data.user;
  }

  async function restoreSession() {
    let token;
    try {
      token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return;
    }
    if (!token) return;

    const request = new AbortController();
    restoreRequest = request;
    try {
      const user = await loadProfile(token, request.signal);
      if (restoreRequest !== request) return;
      saveSession(token, user);
    } catch (error) {
      if (restoreRequest !== request || error.name === 'AbortError') return;
      if (error.status === 401) clearSession();
      // A temporary connection failure must not block the public cipher workspace.
    } finally {
      if (restoreRequest === request) restoreRequest = null;
    }
  }

  function clearFormErrors() {
    errorMessage.hidden = true;
    errorMessage.textContent = '';
    [usernameInput, passwordInput, confirmInput].forEach((input) =>
      input.removeAttribute('aria-invalid'),
    );
  }

  function showError(message, input) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
    return null;
  }

  function setFormBusy(busy) {
    form.setAttribute('aria-busy', String(busy));
    submitButton.disabled = busy;
    switchButton.disabled = busy;
    usernameInput.disabled = busy;
    passwordInput.disabled = busy;
    confirmInput.disabled = busy || mode !== 'register';
    submitButton.textContent = busy ? 'Please wait…' : mode === 'register' ? 'Register' : 'Login';
  }

  function setFormMode(nextMode) {
    mode = nextMode;
    const registering = mode === 'register';
    clearFormErrors();
    passwordInput.value = '';
    confirmInput.value = '';
    confirmInput.required = registering;
    confirmInput.disabled = !registering;
    passwordInput.autocomplete = registering ? 'new-password' : 'current-password';
    document.querySelector('#auth-title').textContent = registering ? 'Register' : 'Login';
    document.querySelector('#auth-confirm-field').hidden = !registering;
    document.querySelector('#auth-password-help').hidden = !registering;
    if (registering) passwordInput.setAttribute('aria-describedby', 'auth-password-help');
    else passwordInput.removeAttribute('aria-describedby');
    document.querySelector('#auth-switch-description').textContent = registering
      ? 'Already have an account?'
      : 'New to UniCipher?';
    switchButton.textContent = registering ? 'Login' : 'Register';
    setFormBusy(false);
  }

  function openAuthForm(nextMode) {
    stopRestoringSession();
    closeProfileMenu();
    setFormMode(nextMode);
    if (!dialog.open) dialog.showModal();
    usernameInput.focus();
  }

  function readCredentials() {
    clearFormErrors();
    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    if (!username) return showError('Enter your username.', usernameInput);
    if (mode === 'register' && !/^[a-z0-9_]{3,50}$/.test(username)) {
      return showError(
        'Username must contain 3–50 letters, numbers, or underscores.',
        usernameInput,
      );
    }
    if (!password) return showError('Enter your password.', passwordInput);
    if (
      mode === 'register' &&
      (Array.from(password).length < 12 ||
        !/[0-9]/.test(password) ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[\p{P}\p{S}]/u.test(password))
    ) {
      return showError(
        'Password must contain at least 12 characters, including a number, an uppercase letter, a lowercase letter, and a special character.',
        passwordInput,
      );
    }
    if (new window.TextEncoder().encode(password).length > 72) {
      return showError('Password must contain at most 72 UTF-8 bytes.', passwordInput);
    }
    if (mode === 'register' && confirmInput.value !== password) {
      return showError('Passwords do not match.', confirmInput);
    }
    return { username, password };
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (authRequest) return;
    const data = readCredentials();
    if (!data) return;

    const request = new AbortController();
    authRequest = request;
    setFormBusy(true);
    try {
      const results = await requestJson(`/api/users/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: request.signal,
      });
      if (typeof results.token !== 'string' || !results.token) {
        throw new Error('Unable to start your session. Please try logging in.');
      }
      const user = await loadProfile(results.token, request.signal);
      if (authRequest !== request) return;
      saveSession(results.token, user);
      authRequest = null;
      setFormBusy(false);
      dialog.close();
    } catch (error) {
      if (authRequest !== request || error.name === 'AbortError') return;
      showError(
        error.message === 'Failed to fetch'
          ? 'Unable to reach the server. Please try again.'
          : error.message,
      );
    } finally {
      if (authRequest === request) {
        authRequest = null;
        setFormBusy(false);
      }
    }
  });

  document.querySelectorAll('[data-auth-mode]').forEach((button) => {
    button.addEventListener('click', () => openAuthForm(button.dataset.authMode));
  });
  switchButton.addEventListener('click', () =>
    setFormMode(mode === 'register' ? 'login' : 'register'),
  );
  document.querySelector('#auth-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    // A queued close event must not reset a form that has already been reopened.
    if (dialog.open) return;
    authRequest?.abort();
    authRequest = null;
    form.reset();
    clearFormErrors();
    setFormBusy(false);
  });
  // Only successful authentication or the X button closes this form.
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  [usernameInput, passwordInput, confirmInput].forEach((input) => {
    input.addEventListener('input', clearFormErrors);
  });
  profileButton.addEventListener('click', () => {
    profileMenu.hidden = !profileMenu.hidden;
    profileButton.setAttribute('aria-expanded', String(!profileMenu.hidden));
  });
  document.addEventListener('click', (event) => {
    if (!document.querySelector('#account-controls').contains(event.target)) closeProfileMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !profileMenu.hidden) {
      closeProfileMenu();
      profileButton.focus();
    }
  });
  document.querySelector('#logout-button').addEventListener('click', async () => {
    const token = accessToken;
    clearSession();
    if (!token) return;
    try {
      await fetch('/api/users/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Discarding the local JWT completes logout even if the connection is unavailable.
    }
  });

  renderAccount();
  restoreSession();
})();
