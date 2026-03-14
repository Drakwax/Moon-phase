from fastapi import FastAPI, APIRouter, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List
import uuid
from datetime import datetime, timezone
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

class BibleVerse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    phase: str
    verse: str
    reference: str

class AudioMetadata(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

BIBLE_VERSES = [
    {"phase": "New Moon", "verse": "In the beginning God created the heavens and the earth.", "reference": "Genesis 1:1"},
    {"phase": "Waxing Crescent", "verse": "The heavens declare the glory of God; the skies proclaim the work of his hands.", "reference": "Psalm 19:1"},
    {"phase": "First Quarter", "verse": "God made two great lights—the greater light to govern the day and the lesser light to govern the night.", "reference": "Genesis 1:16"},
    {"phase": "Waxing Gibbous", "verse": "When I consider your heavens, the work of your fingers, the moon and the stars, which you have set in place.", "reference": "Psalm 8:3"},
    {"phase": "Full Moon", "verse": "The moon marks off the seasons, and the sun knows when to go down.", "reference": "Psalm 104:19"},
    {"phase": "Waning Gibbous", "verse": "He made the moon to mark the seasons; the sun knows its time for setting.", "reference": "Psalm 104:19"},
    {"phase": "Last Quarter", "verse": "By day the Lord directs his love, at night his song is with me.", "reference": "Psalm 42:8"},
    {"phase": "Waning Crescent", "verse": "The night is nearly over; the day is almost here.", "reference": "Romans 13:12"},
    {"phase": "Eclipse", "verse": "The sun will be turned to darkness and the moon to blood before the coming of the great and glorious day of the Lord.", "reference": "Acts 2:20"}
]

@app.on_event("startup")
async def init_db():
    count = await db.bible_verses.count_documents({})
    if count == 0:
        for verse_data in BIBLE_VERSES:
            await db.bible_verses.insert_one(verse_data)
        logging.info("Initialized Bible verses in database")

@api_router.get("/")
async def root():
    return {"message": "Lunar Calendar API"}

@api_router.get("/verses", response_model=List[BibleVerse])
async def get_verses():
    verses = await db.bible_verses.find({}, {"_id": 0}).to_list(100)
    return verses

@api_router.get("/verses/{phase}")
async def get_verse_by_phase(phase: str):
    verse = await db.bible_verses.find_one({"phase": phase}, {"_id": 0})
    if verse:
        return verse
    return {"phase": phase, "verse": "Verse not found", "reference": ""}

@api_router.post("/audio-metadata")
async def save_audio_metadata(filename: str):
    metadata = AudioMetadata(filename=filename)
    doc = metadata.model_dump()
    doc['uploaded_at'] = doc['uploaded_at'].isoformat()
    await db.audio_metadata.insert_one(doc)
    return {"success": True, "id": metadata.id}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()