const authForm = document.querySelector('#authForm');
const message = document.querySelector('#message');
const nameField = document.querySelector('#nameField');
const submitButton = document.querySelector('#submitButton');
const tabs = document.querySelectorAll('.tab');

let mode = 'login';

async function checkSession() {
  const response = await fetch('/api/me');
  const data = await response.json();

  if (data.user) {
    window.location.href = '/app';
  }
}

function setMode(nextMode) {
  mode = nextMode;
  const isRegister = mode === 'register';

  nameField.classList.toggle('hidden', !isRegister);
  nameField.querySelector('input').required = isRegister;
  submitButton.textContent = isRegister ? 'Create account' : 'Login';
  message.textContent = '';

  tabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';

  const formData = new FormData(authForm);
  const payload = Object.fromEntries(formData.entries());

  const response = await fetch(`/api/${mode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    message.textContent = data.message || 'Please try again.';
    return;
  }

  window.location.href = '/app';
});

checkSession();
