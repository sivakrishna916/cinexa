# 🎬 Cinexa — AI-Powered Movie Recommendation Platform

> A full-stack machine learning platform that learns your taste in movies and recommends what to watch next — with explanations for every suggestion.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://cinexa-hzsy82h16-sivakrishna916s-projects.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Railway-purple?style=for-the-badge&logo=railway)](https://cinexa-production.up.railway.app)
[![ML Engine](https://img.shields.io/badge/ML%20Engine-Railway-purple?style=for-the-badge&logo=railway)](https://glistening-balance-production-bb78.up.railway.app)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/sivakrishna916/cinexa)

---

## 📸 Screenshots

| Dashboard | Browse Movies | Profile |
|-----------|--------------|---------|
| AI recommendations with match % | 9,742 movies with star ratings | Taste profile & rating history |

---

## 🚀 What It Does

- **Rate movies** using a 5-star system
- **AI learns your taste** using hybrid collaborative + content-based filtering
- **Recommends 10 movies** personalized to you with match scores
- **Explains WHY** each movie was recommended ("Because you liked Mad Love")
- **Taste profile radar chart** showing your genre preferences
- **Browse 9,742 movies** with search and genre filters

---

## 🧠 How the AI Works

Cinexa uses a **Hybrid ML Engine** combining two algorithms:

### Collaborative Filtering (60% weight)
Finds users with similar rating patterns using **cosine similarity**. Recommends movies that similar users loved but you haven't seen yet.

### Content-Based Filtering (40% weight)
Uses **TF-IDF vectorization** on movie genres to find movies similar to ones you already liked. "Because you liked X" explanations come from here.

### Dataset
- **MovieLens 100K** dataset — 9,742 movies, 100,836 ratings, 610 users
- Pre-loaded into PostgreSQL for fast querying

---

## 🛠️ Tech Stack

### Frontend
- **React 19** + **Vite 7**
- **React Router** for navigation
- **Axios** for API calls
- Custom dark cinema UI with glassmorphism
- Pure SVG radar chart (no chart library)

### Backend (Node.js)
- **Express.js** REST API
- **JWT** authentication
- **MongoDB** (Atlas) — user data, auth
- **PostgreSQL** (Railway) — movies, ratings, recommendations
- Dual database architecture

### ML Engine (Python)
- **FastAPI** — high-performance async API
- **scikit-learn** — cosine similarity, TF-IDF
- **pandas + numpy** — data processing
- **psycopg2** — PostgreSQL connection
- Hybrid recommendation algorithm

### Deployment
- **Vercel** — React frontend (CDN, auto-deploy)
- **Railway** — Node.js backend + Python ML engine + PostgreSQL
- **MongoDB Atlas** — cloud MongoDB

---

## 📁 Project Structure

```
cinexa/
├── frontend/                 # React + Vite app
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx    # AI recommendations + radar chart
│   │   │   ├── Movies.jsx       # Browse + rate 9742 movies
│   │   │   └── Profile.jsx      # Ratings history + analytics
│   │   ├── api/axios.js         # API layer
│   │   └── context/AuthContext.jsx
│   └── package.json
│
├── backend/                  # Node.js + Express
│   ├── app.js                # Express server
│   ├── controllers/
│   │   └── authController.js # Register + Login + JWT
│   ├── models/User.js        # MongoDB user schema
│   ├── routes/
│   │   ├── auth.js
│   │   └── user.js
│   └── middleware/authMiddleware.js
│
└── ml_engine/                # Python + FastAPI
    ├── app/
    │   ├── main.py           # FastAPI app
    │   ├── routes/
    │   │   ├── movies.py     # Movie browsing endpoints
    │   │   └── recommend.py  # Rating + recommendation endpoints
    │   ├── services/
    │   │   ├── collaborative.py  # Collaborative filtering
    │   │   ├── content_based.py  # Content-based filtering
    │   │   └── hybrid.py         # 60/40 hybrid engine
    │   └── db/postgres.py    # PostgreSQL functions
    └── data/
        ├── movies.csv        # MovieLens 9742 movies
        ├── ratings.csv       # 100K ratings
        └── preprocess.py     # Data loading script
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js 18+
- Python 3.10+
- PostgreSQL
- MongoDB (local or Atlas)

### 1. Clone the repo
```bash
git clone https://github.com/sivakrishna916/cinexa.git
cd cinexa
```

### 2. Backend setup
```bash
cd backend
npm install
```

Create `backend/.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/cinexa
JWT_SECRET=cinexa_super_secret_key_2024
POSTGRES_URL=postgresql://postgres:password@localhost:5432/cinexa
```

```bash
npm run dev
```

### 3. ML Engine setup
```bash
cd ml_engine
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
```

Create `ml_engine/.env`:
```
POSTGRES_URL=postgresql://postgres:password@localhost:5432/cinexa
```

Load MovieLens data:
```bash
python data/preprocess.py
```

Start ML engine:
```bash
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend setup
```bash
cd frontend
npm install
```

Create `frontend/.env`:
```
VITE_NODE_API=http://localhost:5000/api
VITE_ML_API=http://localhost:8000
```

```bash
npm run dev
```

### 5. Start MongoDB
```bash
mongod
```

Open **http://localhost:5173** 🎬

---

## 🗄️ Database Schema

### PostgreSQL
```sql
movies     (id, title, genres, year)
users      (id, mongo_id, email)
ratings    (id, user_id, movie_id, rating, rated_at)
recommendations (id, user_id, movie_id, score, created_at)
```

### MongoDB
```
users (name, email, password, postgresId, favoriteGenres)
```

---

## 🌐 API Endpoints

### Node.js Backend (Auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login + get JWT |
| GET | `/api/auth/me` | Get current user |

### Python ML Engine
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/movies/` | Browse movies (paginated) |
| GET | `/movies/search?q=` | Search movies |
| POST | `/recommend/rate` | Rate a movie |
| GET | `/recommend/recommendations/:id` | Get AI recommendations |
| GET | `/recommend/ratings/:id` | Get user's rated movies |
| GET | `/recommend/taste-profile/:id` | Get genre preferences |

---

## 👨‍💻 About

Built by **Dhuran** — 3rd year BTech CSE (Data Science), LPU

- 🎯 Target: 8-12 LPA placements
- 💻 Other projects: LMS (React + Node + MongoDB)
- 🧩 DSA: 100+ problems solved

---

## 📄 License

MIT License — feel free to use this project for learning!
