from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.hybrid import hybrid_recommendations
from app.db.postgres import save_rating, get_user_ratings

router = APIRouter()

class RatingInput(BaseModel):
    user_id: int
    movie_id: int
    rating: float

@router.post("/ratings")
async def rate_movie(data: RatingInput):
    try:
        save_rating(data.user_id, data.movie_id, data.rating)
        return {"message": "Rating saved", "status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/recommend/{user_postgres_id}")
async def get_recommendations(user_postgres_id: int, limit: int = 10):
    try:
        recs = hybrid_recommendations(user_postgres_id, limit)
        return {"recommendations": recs, "count": len(recs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/recommend/ratings/{user_postgres_id}")
async def get_user_ratings_route(user_postgres_id: int):
    try:
        ratings = get_user_ratings(user_postgres_id)
        return {"ratings": ratings}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/recommend/taste-profile/{user_postgres_id}")
async def get_taste_profile(user_postgres_id: int):
    try:
        ratings = get_user_ratings(user_postgres_id)
        genre_counts = {}
        for r in ratings:
            if r['rating'] >= 3.5 and r.get('genres'):
                for genre in r['genres'].split('|'):
                    genre = genre.strip()
                    if genre:
                        genre_counts[genre] = genre_counts.get(genre, 0) + 1
        return {"genre_preferences": genre_counts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))