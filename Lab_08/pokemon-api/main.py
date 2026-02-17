from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import Optional
from contextlib import asynccontextmanager

import models, schemas, crud
from database import engine, get_db, SessionLocal


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    crud.init_sample_data(db)
    db.close()
    yield


app = FastAPI(title="Pokemon API", version="3.0.0", lifespan=lifespan)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Pokemon API with Database", "docs": "/docs"}


@app.post("/pokemon", response_model=schemas.Pokemon, status_code=201)
def create_pokemon(pokemon: schemas.PokemonCreate, db: Session = Depends(get_db)):
    if crud.get_pokemon_by_name(db, pokemon.name):
        raise HTTPException(400, f"Pokemon '{pokemon.name}' already exists")
    return crud.create_pokemon(db, pokemon)


@app.get("/pokemon", response_model=schemas.PokemonList)
def get_all_pokemon(
    pokemon_type: Optional[schemas.PokemonType] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    min_hp: Optional[int] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = None,
    order: str = Query("asc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db)
):
    pokemon_list, total = crud.get_all_pokemon(
        db, skip, limit, pokemon_type.value if pokemon_type else None,
        min_hp, search, sort_by, order
    )
    return {"total": total, "count": len(pokemon_list), "skip": skip, "limit": limit, "pokemon": pokemon_list}


@app.get("/pokemon/{pokemon_id}", response_model=schemas.Pokemon)
def get_pokemon(pokemon_id: int, db: Session = Depends(get_db)):
    pokemon = crud.get_pokemon(db, pokemon_id)
    if not pokemon:
        raise HTTPException(404, "Pokemon not found")
    return pokemon


@app.put("/pokemon/{pokemon_id}", response_model=schemas.Pokemon)
def update_pokemon(pokemon_id: int, pokemon: schemas.PokemonUpdate, db: Session = Depends(get_db)):
    if pokemon.name:
        existing = crud.get_pokemon_by_name(db, pokemon.name)
        if existing and existing.id != pokemon_id:
            raise HTTPException(400, f"Pokemon '{pokemon.name}' already exists")
    updated = crud.update_pokemon(db, pokemon_id, pokemon)
    if not updated:
        raise HTTPException(404, "Pokemon not found")
    return updated


@app.delete("/pokemon/{pokemon_id}", response_model=schemas.Message)
def delete_pokemon(pokemon_id: int, db: Session = Depends(get_db)):
    deleted = crud.delete_pokemon(db, pokemon_id)
    if not deleted:
        raise HTTPException(404, "Pokemon not found")
    return {"message": "Deleted", "detail": f"Deleted: {deleted.name}"}
