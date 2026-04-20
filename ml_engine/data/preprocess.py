import pandas as pd
import psycopg2
from dotenv import load_dotenv
import os

load_dotenv()

POSTGRES_URL = os.getenv("POSTGRES_URL")

def load_data():
    # Load CSV files
    movies_df = pd.read_csv('data/movies.csv')
    ratings_df = pd.read_csv('data/ratings.csv')
    
    print(f"Movies loaded: {len(movies_df)}")
    print(f"Ratings loaded: {len(ratings_df)}")
    print(f"Unique users: {ratings_df['userId'].nunique()}")
    
    return movies_df, ratings_df

def clean_movies(movies_df):
    # Extract year from title
    movies_df['year'] = movies_df['title'].str.extract(r'\((\d{4})\)')
    # Remove year from title
    movies_df['title'] = movies_df['title'].str.replace(r'\s*\(\d{4}\)', '', regex=True).str.strip()
    # Replace pipe with comma in genres
    movies_df['genres'] = movies_df['genres'].str.replace('|', ', ')
    print("Movies cleaned ✅")
    return movies_df

def insert_movies(movies_df):
    conn = psycopg2.connect(POSTGRES_URL)
    cur = conn.cursor()
    count = 0
    for _, row in movies_df.iterrows():
        try:
            cur.execute(
                "INSERT INTO movies (id, title, genres, year) VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (int(row['movieId']), str(row['title']), str(row['genres']), 
                 int(row['year']) if pd.notna(row.get('year')) else None)
            )
            count += 1
        except Exception as e:
            print(f"Error inserting movie {row['movieId']}: {e}")
    conn.commit()
    cur.close()
    conn.close()
    print(f"Movies inserted: {count} ✅")
def insert_ratings(ratings_df):
    conn = psycopg2.connect(POSTGRES_URL)
    cur = conn.cursor()
    for _, row in ratings_df.iterrows():
        cur.execute(
            "INSERT INTO ratings (user_id, movie_id, rating) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
            (int(row['userId']), int(row['movieId']), float(row['rating']))
        )
    conn.commit()
    cur.close()
    conn.close()
    print("Ratings inserted ✅")
if __name__ == "__main__":
    print("Starting data preprocessing...")
    movies_df, ratings_df = load_data()
    movies_df = clean_movies(movies_df)
    insert_movies(movies_df)
    print("Done! Movies loaded into PostgreSQL ✅") 