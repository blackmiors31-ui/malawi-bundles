const SUPABASE_URL = 'https://tjiupqrgewhxihksfilv.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_1TSBBxPttiV3ab6XHHZEDg_Bq9fakhN';

const accountDialog = document.getElementById('accountDialog');
let supabaseClient = null;
let authReady = false;
let currentUser = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load the secure account service.'));
    document.head.appendChild(script);
  });
}

function setMessage(message, kind = 'info') {
  const target = document.getElementById('accountMessage');
  if (!target) return;
  target.textContent = message;
  target.className = `account-message ${kind}`;
  target.hidden = !message;
}

function showSignedIn(user) {
  currentUser = user;
  ['accountBtn', 'accountBtn2'].forEach(id => {
    const button = document.getElementById(id);
    if (button) button.textContent = 'My account';
  });
  if (!accountDialog || !accountDialog.open) return;
  accountDialog.innerHTML = `
    <div class="account-dialog-head"><div><p class="eyebrow">CUSTOMER ACCOUNT</p><h2>You're signed in</h2></div><button class="account-close" type="button" aria-label="Close">×</button></div>
    <p class="account-muted">Signed in as <strong id="signedInEmail"></strong></p>
    <div class="account-message success">Your account session is active. Private account features will be added as they are completed.</div>
    <button class="account-primary" id="signOutButton" type="button">Sign out</button>`;
  accountDialog.querySelector('#signedInEmail').textContent = user.email || 'Customer';
  accountDialog.querySelector('.account-close').addEventListener('click', () => accountDialog.close());
  accountDialog.querySelector('#signOutButton').addEventListener('click', async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) setMessage(error.message, 'error');
    else renderAccountForm('signedout');
  });
}

function renderAccountForm(mode = 'signin') {
  if (!accountDialog) return;
  currentUser = null;
  accountDialog.innerHTML = `
    <div class="account-dialog-head"><div><p class="eyebrow">CUSTOMER ACCOUNT</p><h2>Account access</h2></div><button class="account-close" type="button" aria-label="Close">×</button></div>
    <div class="account-tabs"><button type="button" data-mode="signin" class="${mode === 'signin' ? 'selected' : ''}">Sign in</button><button type="button" data-mode="signup" class="${mode === 'signup' ? 'selected' : ''}">Create account</button></div>
    <form id="accountForm" class="account-form">
      <label id="nameField" ${mode === 'signup' ? '' : 'hidden'}>Full name <input name="display_name" type="text" maxlength="80" autocomplete="name" placeholder="Your name"></label>
      <label>Email address <input name="email" type="email" required autocomplete="email" placeholder="name@example.com"></label>
      <label>Password <input name="password" type="password" required minlength="12" maxlength="128" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" placeholder="At least 12 characters"></label>
      <button class="account-primary" type="submit">${mode === 'signup' ? 'Create account' : 'Sign in'}</button>
    </form>
    <button type="button" class="account-text-button" id="forgotPassword">Forgot password?</button>
    <div id="accountMessage" class="account-message" hidden></div>
    <p class="account-footnote">Email verification is required for new accounts. Passwords are handled by Supabase Auth and are never stored in this website's database table. Email delivery still needs a verified business SMTP provider before public launch.</p>`;
  accountDialog.querySelector('.account-close').addEventListener('click', () => accountDialog.close());
  accountDialog.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => renderAccountForm(button.dataset.mode)));
  accountDialog.querySelector('#accountForm').addEventListener('submit', handleAccountSubmit);
  accountDialog.querySelector('#forgotPassword').addEventListener('click', handlePasswordReset);
  if (mode === 'signedout') setMessage('You have signed out successfully.', 'success');
}

async function handleAccountSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const email = String(values.get('email') || '').trim().toLowerCase();
  const password = String(values.get('password') || '');
  const isSignup = !!form.querySelector('[name="display_name"]');
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  submit.textContent = 'Please wait…';
  try {
    if (isSignup) {
      const displayName = String(values.get('display_name') || '').trim();
      const { data, error } = await supabaseClient.auth.signUp({
        email, password,
        options: { data: { display_name: displayName }, emailRedirectTo: window.location.href.split('#')[0] }
      });
      if (error) throw error;
      if (data.session && data.user) showSignedIn(data.user);
      else setMessage('Your registration request was received. Check your email for the confirmation link. If no email arrives, the project email service still needs its business SMTP configuration.', 'success');
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      showSignedIn(data.user);
    }
  } catch (error) {
    setMessage(error.message || 'We could not complete that request. Please try again.', 'error');
  } finally {
    const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = false; button.textContent = isSignup ? 'Create account' : 'Sign in'; }
  }
}

async function handlePasswordReset() {
  const email = accountDialog.querySelector('[name="email"]')?.value.trim();
  if (!email) return setMessage('Enter your email address first.', 'error');
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split('#')[0] });
  setMessage(error ? error.message : 'If an account exists for that address, a password-reset email will be sent. Email delivery requires the project SMTP service.', error ? 'error' : 'success');
}

async function openAccount() {
  if (!accountDialog) return;
  if (!authReady) {
    renderAccountForm();
    setMessage('Connecting to the account service…');
    if (!accountDialog.open) accountDialog.showModal();
    return;
  }
  if (currentUser) showSignedIn(currentUser);
  else renderAccountForm();
  if (!accountDialog.open) accountDialog.showModal();
}

async function initialiseAccountService() {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'css/account.css';
  document.head.appendChild(style);
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const { data: { session } } = await supabaseClient.auth.getSession();
    authReady = true;
    if (session?.user) {
      currentUser = session.user;
      ['accountBtn', 'accountBtn2'].forEach(id => { const b = document.getElementById(id); if (b) b.textContent = 'My account'; });
    }
    supabaseClient.auth.onAuthStateChange((_event, sessionNow) => {
      currentUser = sessionNow?.user || null;
      ['accountBtn', 'accountBtn2'].forEach(id => { const b = document.getElementById(id); if (b) b.textContent = currentUser ? 'My account' : 'Sign in'; });
      if (!currentUser && accountDialog?.open) renderAccountForm('signedout');
    });
  } catch (error) {
    authReady = false;
    console.error(error);
  }
}

['accountBtn', 'accountBtn2'].forEach(id => {
  const button = document.getElementById(id);
  if (button) button.addEventListener('click', event => { event.preventDefault(); openAccount(); });
});

if (accountDialog) accountDialog.addEventListener('click', event => {
  if (event.target === accountDialog) accountDialog.close();
});

document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', () => {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  link.classList.add('active');
}));

initialiseAccountService();
