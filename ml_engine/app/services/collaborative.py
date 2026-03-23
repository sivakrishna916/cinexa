import pandas as pd
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from app.db.postgres import get_ratings_df, get_movie_details

def collaborative_filtering(user_postgres_id: int, n_recommendations: int = 10):
    """
    Find users similar to current user based on rating patterns.
    Recommend movies those similar users loved.
    """
    try:
        df = get_ratings_df()

        if df.empty:
            return []

        # Create user-movie matrix
        user_movie_matrix = df.pivot_table(
            index='user_id',
            columns='movie_id',
            values='rating'
        ).fillna(0)

        if user_postgres_id not in user_movie_matrix.index:
            return []

        # Calculate cosine similarity between all users
        similarity_matrix = cosine_similarity(user_movie_matrix)
        similarity_df = pd.DataFrame(
            similarity_matrix,
            index=user_movie_matrix.index,
            columns=user_movie_matrix.index
        )

        # Get top 10 most similar users
        similar_users = similarity_df[user_postgres_id].sort_values(
            ascending=False)[1:11].index.tolist()

        # Movies current user already rated
        rated_movies = df[df['user_id'] == user_postgres_id]['movie_id'].tolist()

        # Get movies similar users loved
        recommendations = []
        for similar_user in similar_users:
            user_high_ratings = df[
                (df['user_id'] == similar_user) &
                (df['rating'] >= 4.0) &
                (~df['movie_id'].isin(rated_movies))
            ]
            for _, row in user_high_ratings.iterrows():
                recommendations.append({
                    'movie_id': int(row['movie_id']),
                    'score': float(similarity_df[user_postgres_id][similar_user]),
                    'algorithm': 'collaborative',
                    'reason': 'Users with similar taste rated this highly'
                })

        # Deduplicate and sort by score
        seen = set()
        unique_recs = []
        for r in sorted(recommendations, key=lambda x: x['score'], reverse=True):
            if r['movie_id'] not in seen:
                seen.add(r['movie_id'])
                unique_recs.append(r)

        return unique_recs[:n_recommendations]

    except Exception as e:
        print(f"Collaborative filtering error: {e}")
        return []