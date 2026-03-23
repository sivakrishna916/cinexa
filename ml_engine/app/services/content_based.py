import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.db.postgres import get_movies_df, get_user_ratings

def content_based_filtering(user_postgres_id: int, n_recommendations: int = 10):
    """
    Recommend movies similar to movies the user already liked.
    Based on genres — not other users.
    """
    try:
        movies_df = get_movies_df()

        if movies_df.empty:
            return []

        # Fill missing genres
        movies_df['genres'] = movies_df['genres'].fillna('')

        # TF-IDF on genres
        tfidf = TfidfVectorizer(stop_words='english')
        tfidf_matrix = tfidf.fit_transform(movies_df['genres'])

        # Cosine similarity between all movies
        movie_similarity = cosine_similarity(tfidf_matrix, tfidf_matrix)

        # Get movies user rated highly
        user_ratings = get_user_ratings(user_postgres_id)
        liked_movies = [r['movie_id'] for r in user_ratings if r['rating'] >= 4.0]

        if not liked_movies:
            return []

        recommendations = []
        movie_ids = movies_df['id'].tolist()

        for liked_movie_id in liked_movies:
            if liked_movie_id not in movie_ids:
                continue

            idx = movie_ids.index(liked_movie_id)
            liked_movie_title = movies_df.iloc[idx]['title']

            # Get similar movies
            similarity_scores = list(enumerate(movie_similarity[idx]))
            similarity_scores = sorted(
                similarity_scores, key=lambda x: x[1], reverse=True)[1:6]

            for movie_idx, score in similarity_scores:
                movie_id = int(movies_df.iloc[movie_idx]['id'])
                if movie_id not in liked_movies:
                    recommendations.append({
                        'movie_id': movie_id,
                        'score': float(score),
                        'algorithm': 'content',
                        'reason': f'Because you liked {liked_movie_title}'
                    })

        return sorted(
            recommendations, key=lambda x: x['score'], reverse=True)[:n_recommendations]

    except Exception as e:
        print(f"Content based filtering error: {e}")
        return []