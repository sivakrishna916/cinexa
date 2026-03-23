from app.services.collaborative import collaborative_filtering
from app.services.content_based import content_based_filtering
from app.db.postgres import get_movie_details

def hybrid_recommendations(user_postgres_id: int, n_recommendations: int = 10):
    """
    Combine both algorithms for best results.
    Collaborative: 60% weight
    Content based: 40% weight
    """
    try:
        collab_recs = collaborative_filtering(user_postgres_id, n_recommendations * 2)
        content_recs = content_based_filtering(user_postgres_id, n_recommendations * 2)

        # Combine scores with weights
        scores = {}

        for rec in collab_recs:
            mid = rec['movie_id']
            scores[mid] = {
                'score': rec['score'] * 0.6,
                'reason': rec['reason'],
                'algorithm': 'hybrid'
            }

        for rec in content_recs:
            mid = rec['movie_id']
            if mid in scores:
                scores[mid]['score'] += rec['score'] * 0.4
                scores[mid]['reason'] = rec['reason']
            else:
                scores[mid] = {
                    'score': rec['score'] * 0.4,
                    'reason': rec['reason'],
                    'algorithm': 'hybrid'
                }

        # Sort by final score
        sorted_recs = sorted(
            scores.items(), key=lambda x: x[1]['score'], reverse=True)

        # Fetch full movie details
        final_recommendations = []
        for movie_id, data in sorted_recs[:n_recommendations]:
            movie = get_movie_details(movie_id)
            if movie:
                final_recommendations.append({
                    **movie,
                    'score': round(data['score'], 4),
                    'reason': data['reason'],
                    'algorithm': data['algorithm']
                })

        return final_recommendations

    except Exception as e:
        print(f"Hybrid recommendations error: {e}")
        return []