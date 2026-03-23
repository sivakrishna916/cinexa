from fastapi import APIRouter, HTTPException
from app.db.postgres import get_connection

router = APIRouter()

@router.get("/")
async def get_movies(page: int = 1, genre: str = ""):
    """Get paginated list of movies"""
    try:
        conn = get_connection()
        cur = conn.cursor()
        offset = (page - 1) * 20

        if genre:
            cur.execute("""
                SELECT id, title, genres, year
                FROM movies
                WHERE genres ILIKE %s
                ORDER BY id
                LIMIT 20 OFFSET %s
            """, (f'%{genre}%', offset))
        else:
            cur.execute("""
                SELECT id, title, genres, year
                FROM movies
                ORDER BY id
                LIMIT 20 OFFSET %s
            """, (offset,))

        rows = cur.fetchall()
        conn.close()

        movies = [{"id": r[0], "title": r[1], "genres": r[2], "year": r[3]} for r in rows]
        return {"movies": movies, "page": page}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/search")
async def search_movies(q: str = ""):
    """Search movies by title"""
    try:
        conn = get_connection()
        cur = conn.cursor()
        cur.execute("""
            SELECT id, title, genres, year
            FROM movies
            WHERE title ILIKE %s
            LIMIT 20
        """, (f'%{q}%',))
        rows = cur.fetchall()
        conn.close()
        movies = [{"id": r[0], "title": r[1], "genres": r[2], "year": r[3]} for r in rows]
        return {"movies": movies}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{movie_id}")
async def get_movie(movie_id: int):
    """Get single movie by ID"""
    try:
        conn = get_connection()
        cur = conn.cursor()
        cur.execute("SELECT id, title, genres, year FROM movies WHERE id = %s", (movie_id,))
        row = cur.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="Movie not found")
        return {"id": row[0], "title": row[1], "genres": row[2], "year": row[3]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))