import axios from 'axios';

const NODE_API = axios.create({
  baseURL: import.meta.env.VITE_NODE_API || 'http://localhost:5000/api'
});

const ML_API = axios.create({
  baseURL: import.meta.env.VITE_ML_API || 'http://localhost:8000'
});

// Auto attach JWT token to every Node API request
NODE_API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const registerUser = (data) => NODE_API.post('/auth/register', data);
export const loginUser = (data) => NODE_API.post('/auth/login', data);
export const getMe = () => NODE_API.get('/auth/me');

// Movies
export const getMovies = (page = 1, genre = '', search = '') =>
  ML_API.get(`/movies/?page=${page}&genre=${genre}&search=${search}&limit=18`);
export const searchMovies = (query) =>
  ML_API.get(`/movies/search?q=${query}`);
export const getMovie = (id) =>
  ML_API.get(`/movies/${id}`);

// Ratings and Recommendations
export const rateMovie = (data) =>
  ML_API.post('/ratings', data);
export const getRecommendations = (postgresId) =>
  ML_API.get(`/recommend/${postgresId}`);
export const getUserRatings = (postgresId) =>
  ML_API.get(`/recommend/ratings/${postgresId}`);
export const getTasteProfile = (postgresId) =>
  ML_API.get(`/recommend/taste-profile/${postgresId}`);