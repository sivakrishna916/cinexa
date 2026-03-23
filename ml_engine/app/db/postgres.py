import psycopg2
import pandas as pd
from dotenv import load_dotenv
import os

load_dotenv()

POSTGRES_URL = os.getenv("POSTGRES_URL")

def get_connection():
    return psycopg2.connect(POSTGRES_URL)

def get_ratings_df():
    """Get all ratings as a pandas DataFrame"""
    conn = get_connection()
    df = pd.read_sql("SELECT user_id, movie_id, rating FROM ratings", conn)
    conn.close()
    return df

def get_movies_df():
    """Get all movies as a pandas DataFrame"""
    conn = get_connection()
    df = pd.read_sql("SELECT id, title, genres FROM movies", conn)
    conn.close()
    return df

def get_user_ratings(user_postgres_id: int):
    """Get all ratings for a specific user"""
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        SELECT r.movie_id, r.rating, m.title, m.genres
        FROM ratings r
        JOIN movies m ON r.movie_id = m.id
        WHERE r.user_id = %s
    """, (user_postgres_id,))
    rows = cur.fetchall()
    conn.close()
    return [{"movie_id": r[0], "rating": float(r[1]), "title": r[2], "genres": r[3]} for r in rows]

def get_movie_details(movie_id: int):
    """Get single movie details"""
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id, title, genres FROM movies WHERE id = %s", (movie_id,))
    row = cur.fetchone()
    conn.close()
    if row:
        return {"id": row[0], "title": row[1], "genres": row[2]}
    return None

def save_rating(user_id: int, movie_id: int, rating: float):
    """Save or update a rating"""
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO ratings (user_id, movie_id, rating)
        VALUES (%s, %s, %s)
        ON CONFLICT (user_id, movie_id)
        DO UPDATE SET rating = EXCLUDED.rating, rated_at = NOW()
    """, (user_id, movie_id, rating))
    conn.commit()
    conn.close()