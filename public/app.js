const userLine = document.querySelector('#userLine');
const logoutButton = document.querySelector('#logoutButton');
const taskForm = document.querySelector('#taskForm');
const taskInput = document.querySelector('#taskInput');
const taskList = document.querySelector('#taskList');
const taskCount = document.querySelector('#taskCount');
const emptyState = document.querySelector('#emptyState');

let tasks = [];

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  if (response.status === 401) {
    window.location.href = '/';
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }

  return data;
}

function renderTasks() {
  taskList.innerHTML = '';
  emptyState.classList.toggle('hidden', tasks.length > 0);
  taskCount.textContent = `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`;

  tasks.forEach((task) => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => updateTask(task._id, { completed: checkbox.checked }));

    const title = document.createElement('span');
    title.textContent = task.title;

    const deleteButton = document.createElement('button');
    deleteButton.className = 'icon-button';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => deleteTask(task._id));

    item.append(checkbox, title, deleteButton);
    taskList.append(item);
  });
}

async function loadApp() {
  const session = await api('/api/me');

  if (!session || !session.user) {
    window.location.href = '/';
    return;
  }

  userLine.textContent = session.user.email;
  const data = await api('/api/tasks');
  tasks = data.tasks;
  renderTasks();
}

async function addTask(title) {
  const data = await api('/api/tasks', {
    method: 'POST',
    body: JSON.stringify({ title })
  });

  tasks.unshift(data.task);
  renderTasks();
}

async function updateTask(id, updates) {
  const data = await api(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates)
  });

  tasks = tasks.map((task) => (task._id === id ? data.task : task));
  renderTasks();
}

async function deleteTask(id) {
  await api(`/api/tasks/${id}`, { method: 'DELETE' });
  tasks = tasks.filter((task) => task._id !== id);
  renderTasks();
}

taskForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();

  if (!title) {
    return;
  }

  await addTask(title);
  taskInput.value = '';
  taskInput.focus();
});

logoutButton.addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  window.location.href = '/';
});

loadApp().catch((error) => {
  alert(error.message);
});
