const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.POSTGRES_URL });

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.register = async (req, res) => {
  try {
    const { name, email, password, favoriteGenres } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email and password' });
    }

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already exists' });

    const user = new User({ name, email, password, favoriteGenres });
    await user.save();

    let postgresId = null;
    try {
      const pgResult = await pool.query(
        'INSERT INTO users (mongo_id, email) VALUES ($1, $2) RETURNING id',
        [user._id.toString(), email]
      );
      postgresId = pgResult.rows[0].id;
      user.postgresId = postgresId;
      await user.save();
    } catch (pgErr) {
      console.error('PostgreSQL error:', pgErr.message);
    }

    res.status(201).json({
      token: generateToken(user._id),
      user: { id: user._id, name, email, favoriteGenres, postgresId }
    });

  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    res.json({
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email, postgresId: user.postgresId, favoriteGenres: user.favoriteGenres }
    });

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: err.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};