from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.hybrid import hybrid_recommendations
from app.db.postgres import save_rating, get_user_ratings

router = APIRouter()

class RatingInput(BaseModel):
    user_postgres_id: int
    movie_id: int
    rating: float

@router.post("/rate")
async def rate_movie(data: RatingInput):
    """User rates a movie"""
    try:
        save_rating(data.user_postgres_id, data.movie_id, data.rating)
        return {"message": "Rating saved", "status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/recommendations/{user_postgres_id}")
async def get_recommendations(user_postgres_id: int, limit: int = 10):
    """Get personalized recommendations for user"""
    try:
        recs = hybrid_recommendations(user_postgres_id, limit)
        return {"recommendations": recs, "count": len(recs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/ratings/{user_postgres_id}")
async def get_user_ratings_route(user_postgres_id: int):
    """Get all movies user has rated"""
    try:
        ratings = get_user_ratings(user_postgres_id)
        return {"ratings": ratings}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/taste-profile/{user_postgres_id}")
async def get_taste_profile(user_postgres_id: int):
    """Get user genre preferences"""
    try:
        ratings = get_user_ratings(user_postgres_id)
        genre_counts = {}
        for r in ratings:
            if r['rating'] >= 3.5 and r.get('genres'):
                for genre in r['genres'].split(', '):
                    genre = genre.strip()
                    if genre:
                        genre_counts[genre] = genre_counts.get(genre, 0) + 1
        sorted_genres = sorted(
            genre_counts.items(), key=lambda x: x[1], reverse=True)
        return {
            "taste_profile": [{"genre": g, "count": c} for g, c in sorted_genres]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))