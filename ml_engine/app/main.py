from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import movies
from app.routes.recommend import router as recommend_router
from app.routes import movies as movies_router

app = FastAPI(title="Cinexa ML Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://localhost:5174",
    "https://cinexa-hzsy82h16-sivakrishna916s-projects.vercel.app"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recommend_router, tags=["Recommendations"])
app.include_router(movies_router.router, prefix="/movies", tags=["Movies"])

@app.get("/")
def root():
    return {"message": "Cinexa ML Engine running 🎬"}