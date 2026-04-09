from fastapi import APIRouter, HTTPException
from app.db.postgres import get_connection

router = APIRouter()

@router.get("/")
async def get_movies(page: int = 1, genre: str = "", search: str = "", limit: int = 18):
    try:
        conn = get_connection()
        cur = conn.cursor()
        offset = (page - 1) * limit

        conditions = []
        params = []

        if search:
            conditions.append("title ILIKE %s")
            params.append(f'%{search}%')

        if genre and genre != "All":
            conditions.append("genres ILIKE %s")
            params.append(f'%{genre}%')

        where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

        # Get total count
        cur.execute(f"SELECT COUNT(*) FROM movies {where}", params)
        total = cur.fetchone()[0]

        # Get paginated movies
        cur.execute(
            f"SELECT id, title, genres, year FROM movies {where} ORDER BY id LIMIT %s OFFSET %s",
            params + [limit, offset]
        )
        rows = cur.fetchall()
        conn.close()

        movies = [
            {"movieid": r[0], "title": r[1], "genres": r[2], "year": r[3]}
            for r in rows
        ]
        return {"movies": movies, "total": total, "page": page}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search")
async def search_movies(q: str = ""):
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
        movies = [{"movieid": r[0], "title": r[1], "genres": r[2], "year": r[3]} for r in rows]
        return {"movies": movies}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{movie_id}")
async def get_movie(movie_id: int):
    try:
        conn = get_connection()
        cur = conn.cursor()
        cur.execute("SELECT id, title, genres, year FROM movies WHERE id = %s", (movie_id,))
        row = cur.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="Movie not found")
        return {"movieid": row[0], "title": row[1], "genres": row[2], "year": row[3]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))