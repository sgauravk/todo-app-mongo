require('dotenv').config();

const path = require('path');
const bcrypt = require('bcryptjs');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');

const Task = require('./Task');
const User = require('./User');

const app = express();
const port = process.env.PORT || 3000;
const host = process.env.HOST || '127.0.0.1';
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/todo_login_app';
const sessionSecret = process.env.SESSION_SECRET || 'development-secret-change-me';

mongoose
  .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: mongoUri }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24
    }
  })
);

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Please log in first.' });
  }

  return next();
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email
  };
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/app', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(express.static(path.join(__dirname, 'public'), { index: false }));

app.get('/api/me', async (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  const user = await User.findById(req.session.userId);
  if (!user) {
    req.session.destroy(() => {});
    return res.json({ user: null });
  }

  return res.json({ user: publicUser(user) });
});

app.post('/api/register', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ message: 'Name, email, and a 6+ character password are required.' });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({ message: 'An account already exists for that email.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  req.session.userId = user._id.toString();

  return res.status(201).json({ user: publicUser(user) });
});

app.post('/api/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  req.session.userId = user._id.toString();
  return res.json({ user: publicUser(user) });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ message: 'Could not log out. Please try again.' });
    }

    res.clearCookie('connect.sid');
    return res.json({ message: 'Logged out.' });
  });
});

app.get('/api/tasks', requireAuth, async (req, res) => {
  const tasks = await Task.find({ user: req.session.userId }).sort({ createdAt: -1 });
  return res.json({ tasks });
});

app.post('/api/tasks', requireAuth, async (req, res) => {
  const title = String(req.body.title || '').trim();

  if (!title) {
    return res.status(400).json({ message: 'Task title is required.' });
  }

  const task = await Task.create({
    title,
    user: req.session.userId
  });

  return res.status(201).json({ task });
});

app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
  const updates = {};

  if (typeof req.body.title === 'string') {
    updates.title = req.body.title.trim();
  }

  if (typeof req.body.completed === 'boolean') {
    updates.completed = req.body.completed;
  }

  if (updates.title === '') {
    return res.status(400).json({ message: 'Task title cannot be empty.' });
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.session.userId },
    updates,
    { new: true }
  );

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  return res.json({ task });
});

app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.session.userId });

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  return res.json({ message: 'Task deleted.' });
});

app.use((error, req, res, next) => {
  console.error(error);
  return res.status(500).json({ message: 'Something went wrong.' });
});

app.listen(port, host, () => {
  console.log(`Todo app running at http://${host}:${port}`);
});
