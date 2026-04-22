# Node Mongo Todo App

A simple todo list web app with user registration, login, session auth, and MongoDB persistence.

## Setup

```bash
npm install
cp .env.example .env
npm start
```

Open `http://127.0.0.1:3000`.

## MongoDB

The default database URL is:

```text
mongodb://127.0.0.1:27017/todo_login_app
```

Change `MONGO_URI` in `.env` if your MongoDB server runs somewhere else.
