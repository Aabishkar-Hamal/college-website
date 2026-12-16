/**
 * Lumbini ICT Campus — Login Portal Interactions & Client-Side Validation
 */
(() => {
  'use strict';

  const STORAGE_KEYS = {
    theme: 'lictc_theme',
    rememberedUser: 'lictc_remembered_user',
  };

  const ROLE_CONFIG = {
    student: {
      label: 'Student ID or Campus Email',
      placeholder: 'e.g. LICT-2080-042 or name@lict.edu.np',
      hint: 'Use your assigned Campus Roll ID or @lict.edu.np address.',
      cta: 'Sign In as Student',
    },
    faculty: {
      label: 'Faculty ID or Campus Email',
      placeholder: 'e.g. FAC-104 or faculty@lict.edu.np',
      hint: 'Use your Faculty Code or institutional @lict.edu.np email.',
      cta: 'Sign In as Faculty',
    },
    admin: {
      label: 'Administrator Username or Email',
      placeholder: 'e.g. admin.office@lict.edu.np',
      hint: 'Restricted to authorized Lumbini ICT Campus administration staff.',
      cta: 'Sign In to Admin Console',
    },
  };

  const ALERT_ICONS = {
    error:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    success:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    info:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };

  // DOM References
  const themeToggleBtn = document.getElementById('theme-toggle');
  const roleButtons = Array.from(document.querySelectorAll('.role-btn'));
  const roleInput = document.getElementById('role-input');

  const loginForm = document.getElementById('login-form');
  const identifierInput = document.getElementById('identifier');
  const identifierLabel = document.getElementById('identifier-label');
  const identifierHint = document.getElementById('identifier-hint');
  const identifierError = document.getElementById('identifier-error');

  const passwordInput = document.getElementById('password');
  const passwordError = document.getElementById('password-error');
  const togglePasswordBtn = document.getElementById('toggle-password');
  const capsWarning = document.getElementById('caps-warning');

  const rememberCheckbox = document.getElementById('remember-me');
  const submitBtn = document.getElementById('submit-btn');
  const submitLabel = submitBtn.querySelector('.btn-label');
  const ssoBtn = document.getElementById('sso-btn');

  const formAlert = document.getElementById('form-alert');
  const alertTitle = document.getElementById('alert-title');
  const alertMessage = document.getElementById('alert-message');

  // Password Reset Dialog Elements
  const forgotPasswordBtn = document.getElementById('forgot-password-btn');
  const resetDialog = document.getElementById('reset-dialog');
  const closeResetDialogBtn = document.getElementById('close-reset-dialog');
  const cancelResetBtn = document.getElementById('cancel-reset-btn');
  const resetForm = document.getElementById('reset-form');
  const resetIdentifierInput = document.getElementById('reset-identifier');
  const resetError = document.getElementById('reset-error');
  const resetFeedback = document.getElementById('reset-feedback');
  const resetFeedbackTitle = document.getElementById('reset-feedback-title');
  const resetFeedbackMsg = document.getElementById('reset-feedback-msg');

  const currentYearEl = document.getElementById('current-year');

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  function setAlert(container, titleEl, msgEl, type, title, message) {
    container.className = `alert alert--${type}`;
    container.querySelector('.alert__icon').innerHTML = ALERT_ICONS[type] || ALERT_ICONS.info;
    titleEl.textContent = title;
    msgEl.textContent = message;
    container.hidden = false;
  }

  function clearAlert(container) {
    container.hidden = true;
  }

  function setFieldError(input, errorEl, message) {
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function validateIdentifier(value) {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Please enter your Campus ID or email address.';
    }
    if (trimmed.includes('@')) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailPattern.test(trimmed)) {
        return 'Please enter a valid email address (e.g. name@lict.edu.np).';
      }
    } else if (trimmed.length < 4) {
      return 'Campus ID must be at least 4 characters long.';
    }
    return '';
  }

  function validatePassword(value) {
    if (!value) {
      return 'Please enter your password.';
    }
    if (value.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return '';
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle('is-loading', isLoading);
    ssoBtn.disabled = isLoading;
  }

  // --------------------------------------------------------------------------
  // Theme Management
  // --------------------------------------------------------------------------

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch (_) {
      // Ignore storage errors in restricted browsing modes
    }
  }

  // --------------------------------------------------------------------------
  // Role Selection
  // --------------------------------------------------------------------------

  function selectRole(role) {
    const config = ROLE_CONFIG[role] || ROLE_CONFIG.student;
    roleInput.value = role;

    roleButtons.forEach((btn) => {
      const active = btn.dataset.role === role;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
      btn.tabIndex = active ? 0 : -1;
    });

    identifierLabel.textContent = config.label;
    identifierInput.placeholder = config.placeholder;
    identifierHint.textContent = config.hint;
    submitLabel.textContent = config.cta;
    clearAlert(formAlert);
  }

  function handleRoleKeydown(event) {
    const index = roleButtons.indexOf(event.currentTarget);
    if (index === -1) return;

    let nextIndex = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % roleButtons.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + roleButtons.length) % roleButtons.length;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetBtn = roleButtons[nextIndex];
      selectRole(targetBtn.dataset.role);
      targetBtn.focus();
    }
  }

  // --------------------------------------------------------------------------
  // Password Visibility & Caps Lock
  // --------------------------------------------------------------------------

  function togglePasswordVisibility() {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePasswordBtn.setAttribute('aria-pressed', String(isHidden));
    togglePasswordBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    passwordInput.focus();
  }

  function updateCapsLockWarning(event) {
    if (typeof event.getModifierState === 'function') {
      capsWarning.hidden = !event.getModifierState('CapsLock');
    }
  }

  // --------------------------------------------------------------------------
  // Remembered Device State (Stores Role + Identifier only, never passwords)
  // --------------------------------------------------------------------------

  function restoreRememberedUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.rememberedUser);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.role && ROLE_CONFIG[data.role]) {
        selectRole(data.role);
      }
      if (data.identifier) {
        identifierInput.value = data.identifier;
        rememberCheckbox.checked = true;
      }
    } catch (_) {
      // Ignore malformed stored state
    }
  }

  function persistRememberedUser(role, identifier) {
    try {
      if (rememberCheckbox.checked) {
        localStorage.setItem(
          STORAGE_KEYS.rememberedUser,
          JSON.stringify({ role, identifier: identifier.trim() })
        );
      } else {
        localStorage.removeItem(STORAGE_KEYS.rememberedUser);
      }
    } catch (_) {
      // Ignore storage errors
    }
  }

  // --------------------------------------------------------------------------
  // Authentication & Reset Submission
  // --------------------------------------------------------------------------

  async function handleLoginSubmit(event) {
    event.preventDefault();
    clearAlert(formAlert);

    const idError = validateIdentifier(identifierInput.value);
    const pwError = validatePassword(passwordInput.value);

    setFieldError(identifierInput, identifierError, idError);
    setFieldError(passwordInput, passwordError, pwError);

    if (idError) {
      identifierInput.focus();
      return;
    }
    if (pwError) {
      passwordInput.focus();
      return;
    }

    const role = roleInput.value;
    const identifier = identifierInput.value.trim();

    persistRememberedUser(role, identifier);
    setLoading(true);

    try {
      // Replace this simulated delay with your campus authentication API call:
      // const response = await fetch('/api/auth/login', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ role, identifier, password: passwordInput.value }),
      // });
      await new Promise((resolve) => setTimeout(resolve, 900));

      const roleTitle = role.charAt(0).toUpperCase() + role.slice(1);
      setAlert(
        formAlert,
        alertTitle,
        alertMessage,
        'success',
        'Credentials verified (Demo Mode)',
        `Signed in as ${roleTitle} (${identifier}). Connect this form to your campus backend endpoint to redirect to the dashboard.`
      );
    } catch (err) {
      setAlert(
        formAlert,
        alertTitle,
        alertMessage,
        'error',
        'Sign in failed',
        'Unable to reach the authentication service. Please try again or contact the ICT Cell.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSsoSignIn() {
    clearAlert(formAlert);
    setAlert(
      formAlert,
      alertTitle,
      alertMessage,
      'info',
      'Campus Google Workspace SSO',
      'Redirecting to @lict.edu.np OAuth2 endpoint (configure your Google Client ID to enable live SSO).'
    );
  }

  function openResetDialog() {
    clearAlert(resetFeedback);
    setFieldError(resetIdentifierInput, resetError, '');
    resetIdentifierInput.value = identifierInput.value.trim();

    if (typeof resetDialog.showModal === 'function') {
      resetDialog.showModal();
    } else {
      resetDialog.setAttribute('open', '');
    }
    resetIdentifierInput.focus();
  }

  function closeResetDialog() {
    if (typeof resetDialog.close === 'function') {
      resetDialog.close();
    } else {
      resetDialog.removeAttribute('open');
    }
    forgotPasswordBtn.focus();
  }

  function handleResetSubmit(event) {
    event.preventDefault();
    clearAlert(resetFeedback);

    const err = validateIdentifier(resetIdentifierInput.value);
    setFieldError(resetIdentifierInput, resetError, err);
    if (err) {
      resetIdentifierInput.focus();
      return;
    }

    setAlert(
      resetFeedback,
      resetFeedbackTitle,
      resetFeedbackMsg,
      'success',
      'Reset request queued',
      `If an account matches "${resetIdentifierInput.value.trim()}", password recovery instructions will be sent to your registered @lict.edu.np email.`
    );
  }

  // --------------------------------------------------------------------------
  // Initialization & Event Wiring
  // --------------------------------------------------------------------------

  function init() {
    if (currentYearEl) {
      currentYearEl.textContent = String(new Date().getFullYear());
    }

    themeToggleBtn.addEventListener('click', toggleTheme);

    roleButtons.forEach((btn) => {
      btn.addEventListener('click', () => selectRole(btn.dataset.role));
      btn.addEventListener('keydown', handleRoleKeydown);
    });

    identifierInput.addEventListener('input', () => {
      if (identifierInput.getAttribute('aria-invalid') === 'true') {
        setFieldError(identifierInput, identifierError, validateIdentifier(identifierInput.value));
      }
    });

    passwordInput.addEventListener('input', () => {
      if (passwordInput.getAttribute('aria-invalid') === 'true') {
        setFieldError(passwordInput, passwordError, validatePassword(passwordInput.value));
      }
    });

    passwordInput.addEventListener('keydown', updateCapsLockWarning);
    passwordInput.addEventListener('keyup', updateCapsLockWarning);
    passwordInput.addEventListener('blur', () => {
      capsWarning.hidden = true;
    });

    togglePasswordBtn.addEventListener('click', togglePasswordVisibility);
    loginForm.addEventListener('submit', handleLoginSubmit);
    ssoBtn.addEventListener('click', handleSsoSignIn);

    forgotPasswordBtn.addEventListener('click', openResetDialog);
    closeResetDialogBtn.addEventListener('click', closeResetDialog);
    cancelResetBtn.addEventListener('click', closeResetDialog);
    resetForm.addEventListener('submit', handleResetSubmit);

    // Close modal when clicking the backdrop outside the dialog surface
    resetDialog.addEventListener('click', (event) => {
      if (event.target === resetDialog) {
        closeResetDialog();
      }
    });

    selectRole('student');
    restoreRememberedUser();
  }

  init();
})();
