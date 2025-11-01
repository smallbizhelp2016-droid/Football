from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import base64
import shutil
import asyncio
from zoneinfo import ZoneInfo

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
AUDIO_DIR = UPLOADS_DIR / "audio"
ARTWORK_DIR = UPLOADS_DIR / "artwork"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
ARTWORK_DIR.mkdir(parents=True, exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'ceol-ti-radio-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# Models
class AdminLogin(BaseModel):
    username: str
    password: str

class AdminResponse(BaseModel):
    token: str
    username: str

class DJSet(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    dj_name: str
    description: str
    genre: str
    duration: str
    artwork_url: Optional[str] = None
    audio_data: Optional[str] = None  # Base64 encoded audio
    audio_url: Optional[str] = None  # Direct URL to audio file
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    is_active: bool = False

class DJSetCreate(BaseModel):
    title: str
    dj_name: str
    description: str
    genre: str
    duration: str
    artwork_url: Optional[str] = None
    audio_data: Optional[str] = None
    audio_url: Optional[str] = None

class NowPlaying(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    dj_set_id: str
    title: str
    dj_name: str
    description: str
    artwork_url: Optional[str] = None
    audio_data: Optional[str] = None
    audio_url: Optional[str] = None
    status: str = "ON AIR"
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    message: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ChatMessageCreate(BaseModel):
    username: str
    message: str

class Event(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    date: str
    time: str
    location: str
    price: str
    image_url: Optional[str] = None
    is_popular: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class EventCreate(BaseModel):
    title: str
    description: str
    date: str
    time: str
    location: str
    price: str
    image_url: Optional[str] = None
    is_popular: bool = False

class Schedule(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    dj_set_id: str
    dj_set_title: str
    dj_set_dj_name: str
    scheduled_datetime: str  # ISO format with UK timezone
    is_played: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ScheduleCreate(BaseModel):
    dj_set_id: str
    scheduled_datetime: str  # ISO format

# Auth functions
def create_token(username: str) -> str:
    payload = {
        'sub': username,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload['sub']
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired",
            headers={"WWW-Authenticate": "Bearer"}
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"}
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"}
        )

# Routes
@api_router.post("/auth/login", response_model=AdminResponse)
async def login(credentials: AdminLogin):
    admin_user = os.environ.get('ADMIN_USERNAME', 'admin')
    admin_pass = os.environ.get('ADMIN_PASSWORD', 'admin123')
    
    if credentials.username == admin_user and credentials.password == admin_pass:
        token = create_token(credentials.username)
        return AdminResponse(token=token, username=credentials.username)
    
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

# DJ Sets
@api_router.post("/dj-sets", response_model=DJSet, status_code=status.HTTP_201_CREATED)
async def create_dj_set(dj_set: DJSetCreate, username: str = Depends(verify_token)):
    dj_set_obj = DJSet(**dj_set.model_dump())
    doc = dj_set_obj.model_dump()
    await db.dj_sets.insert_one(doc)
    return dj_set_obj

@api_router.post("/upload-audio")
async def upload_audio(file: UploadFile = File(...), username: str = Depends(verify_token)):
    """Upload audio file and return URL"""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    # Generate unique filename
    file_ext = Path(file.filename).suffix
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = AUDIO_DIR / unique_filename
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return URL path
    audio_url = f"/uploads/audio/{unique_filename}"
    return {"audio_url": audio_url, "filename": file.filename}

@api_router.post("/upload-artwork")
async def upload_artwork(file: UploadFile = File(...), username: str = Depends(verify_token)):
    """Upload artwork image and return URL"""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    # Generate unique filename
    file_ext = Path(file.filename).suffix
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = ARTWORK_DIR / unique_filename
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return URL path
    artwork_url = f"/uploads/artwork/{unique_filename}"
    return {"artwork_url": artwork_url, "filename": file.filename}

@api_router.get("/dj-sets", response_model=List[DJSet])
async def get_dj_sets():
    sets = await db.dj_sets.find({}, {"_id": 0}).to_list(1000)
    return sets

@api_router.get("/dj-sets/{set_id}", response_model=DJSet)
async def get_dj_set(set_id: str):
    dj_set = await db.dj_sets.find_one({"id": set_id}, {"_id": 0})
    if not dj_set:
        raise HTTPException(status_code=404, detail="DJ set not found")
    return dj_set

@api_router.put("/dj-sets/{set_id}", response_model=DJSet)
async def update_dj_set(set_id: str, dj_set: DJSetCreate, username: str = Depends(verify_token)):
    existing = await db.dj_sets.find_one({"id": set_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="DJ set not found")
    
    # Update with new data
    update_data = dj_set.model_dump()
    update_data["id"] = set_id
    update_data["created_at"] = existing.get("created_at")
    
    await db.dj_sets.replace_one({"id": set_id}, update_data)
    
    # Update now playing if this set is currently playing
    now_playing = await db.now_playing.find_one({}, {"_id": 0})
    if now_playing and now_playing.get("dj_set_id") == set_id:
        await db.now_playing.update_one(
            {"dj_set_id": set_id},
            {"$set": {
                "title": update_data["title"],
                "dj_name": update_data["dj_name"],
                "description": update_data["description"],
                "artwork_url": update_data.get("artwork_url"),
                "audio_data": update_data.get("audio_data"),
                "audio_url": update_data.get("audio_url")
            }}
        )
    
    return DJSet(**update_data)

@api_router.delete("/dj-sets/{set_id}")
async def delete_dj_set(set_id: str, username: str = Depends(verify_token)):
    # Get DJ set to find audio file
    dj_set = await db.dj_sets.find_one({"id": set_id}, {"_id": 0})
    if not dj_set:
        raise HTTPException(status_code=404, detail="DJ set not found")
    
    # Delete associated audio file if it exists
    if dj_set.get('audio_url') and '/api/uploads/audio/' in dj_set['audio_url']:
        filename = dj_set['audio_url'].split('/')[-1]
        file_path = AUDIO_DIR / filename
        if file_path.exists():
            file_path.unlink()
            logger.info(f"Deleted audio file: {filename}")
    
    # Delete from database
    result = await db.dj_sets.delete_one({"id": set_id})
    return {"message": "DJ set and audio file deleted"}

@api_router.delete("/dj-sets/{set_id}/audio")
async def delete_dj_set_audio(set_id: str, username: str = Depends(verify_token)):
    """Delete only the audio file, keep the DJ set metadata"""
    dj_set = await db.dj_sets.find_one({"id": set_id}, {"_id": 0})
    if not dj_set:
        raise HTTPException(status_code=404, detail="DJ set not found")
    
    # Delete audio file if it exists
    if dj_set.get('audio_url') and '/api/uploads/audio/' in dj_set['audio_url']:
        filename = dj_set['audio_url'].split('/')[-1]
        file_path = AUDIO_DIR / filename
        if file_path.exists():
            file_path.unlink()
            logger.info(f"Deleted audio file: {filename}")
            
            # Update database to remove audio reference
            await db.dj_sets.update_one(
                {"id": set_id},
                {"$set": {"audio_url": None, "audio_data": None}}
            )
            return {"message": "Audio file deleted, DJ set metadata preserved"}
    
    return {"message": "No audio file to delete"}

@api_router.get("/storage-stats")
async def get_storage_stats(username: str = Depends(verify_token)):
    """Get disk usage statistics"""
    total_size = 0
    audio_files = []
    
    # Calculate audio files
    for file_path in AUDIO_DIR.glob("*"):
        if file_path.is_file():
            size = file_path.stat().st_size
            total_size += size
            audio_files.append({
                "filename": file_path.name,
                "size_bytes": size,
                "size_mb": round(size / (1024 * 1024), 2)
            })
    
    # Calculate artwork files
    artwork_size = 0
    for file_path in ARTWORK_DIR.glob("*"):
        if file_path.is_file():
            artwork_size += file_path.stat().st_size
    
    return {
        "audio_total_mb": round(total_size / (1024 * 1024), 2),
        "artwork_total_mb": round(artwork_size / (1024 * 1024), 2),
        "total_mb": round((total_size + artwork_size) / (1024 * 1024), 2),
        "audio_files_count": len(audio_files),
        "audio_files": audio_files
    }

# Now Playing
@api_router.post("/now-playing")
async def set_now_playing(dj_set_id: str, username: str = Depends(verify_token)):
    dj_set = await db.dj_sets.find_one({"id": dj_set_id}, {"_id": 0})
    if not dj_set:
        raise HTTPException(status_code=404, detail="DJ set not found")
    
    # Clear previous now playing
    await db.now_playing.delete_many({})
    
    now_playing = NowPlaying(
        dj_set_id=dj_set_id,
        title=dj_set['title'],
        dj_name=dj_set['dj_name'],
        description=dj_set['description'],
        artwork_url=dj_set.get('artwork_url'),
        audio_data=dj_set.get('audio_data'),
        audio_url=dj_set.get('audio_url')
    )
    
    doc = now_playing.model_dump()
    await db.now_playing.insert_one(doc)
    return now_playing

@api_router.delete("/now-playing")
async def stop_now_playing(username: str = Depends(verify_token)):
    """Stop/clear the currently playing DJ set"""
    await db.now_playing.delete_many({})
    return {"message": "Now playing stopped"}

@api_router.get("/now-playing", response_model=Optional[NowPlaying])
async def get_now_playing():
    now_playing = await db.now_playing.find_one({}, {"_id": 0})
    return now_playing

# Chat
@api_router.post("/chat", response_model=ChatMessage, status_code=status.HTTP_201_CREATED)
async def send_message(message: ChatMessageCreate):
    chat_msg = ChatMessage(**message.model_dump())
    doc = chat_msg.model_dump()
    await db.chat_messages.insert_one(doc)
    return chat_msg

@api_router.get("/chat", response_model=List[ChatMessage])
async def get_messages():
    messages = await db.chat_messages.find({}, {"_id": 0}).sort("timestamp", -1).limit(50).to_list(50)
    return list(reversed(messages))

# Events
@api_router.post("/events", response_model=Event, status_code=status.HTTP_201_CREATED)
async def create_event(event: EventCreate, username: str = Depends(verify_token)):
    event_obj = Event(**event.model_dump())
    doc = event_obj.model_dump()
    await db.events.insert_one(doc)
    return event_obj

@api_router.get("/events", response_model=List[Event])
async def get_events():
    events = await db.events.find({}, {"_id": 0}).to_list(1000)
    return events

@api_router.put("/events/{event_id}", response_model=Event)
async def update_event(event_id: str, event: EventCreate, username: str = Depends(verify_token)):
    existing = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Update with new data
    update_data = event.model_dump()
    update_data["id"] = event_id
    update_data["created_at"] = existing.get("created_at")
    
    await db.events.replace_one({"id": event_id}, update_data)
    return Event(**update_data)

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, username: str = Depends(verify_token)):
    result = await db.events.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event deleted"}

# Schedules
@api_router.post("/schedules", response_model=Schedule, status_code=status.HTTP_201_CREATED)
async def create_schedule(schedule: ScheduleCreate, username: str = Depends(verify_token)):
    dj_set = await db.dj_sets.find_one({"id": schedule.dj_set_id}, {"_id": 0})
    if not dj_set:
        raise HTTPException(status_code=404, detail="DJ set not found")
    
    schedule_obj = Schedule(
        dj_set_id=schedule.dj_set_id,
        dj_set_title=dj_set['title'],
        dj_set_dj_name=dj_set['dj_name'],
        scheduled_datetime=schedule.scheduled_datetime
    )
    doc = schedule_obj.model_dump()
    await db.schedules.insert_one(doc)
    return schedule_obj

@api_router.get("/schedules", response_model=List[Schedule])
async def get_schedules():
    schedules = await db.schedules.find({}, {"_id": 0}).sort("scheduled_datetime", 1).to_list(1000)
    return schedules

@api_router.delete("/schedules/{schedule_id}")
async def delete_schedule(schedule_id: str, username: str = Depends(verify_token)):
    result = await db.schedules.delete_one({"id": schedule_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return {"message": "Schedule deleted"}

# Serve uploaded files with proper CORS headers via /api/ prefix
@api_router.head("/uploads/audio/{filename}")
@api_router.get("/uploads/audio/{filename}")
async def serve_audio(filename: str):
    file_path = AUDIO_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(
        path=str(file_path),
        media_type="audio/mpeg",
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Expose-Headers": "*",
            "Cache-Control": "public, max-age=3600",
            "Cross-Origin-Resource-Policy": "cross-origin"
        }
    )

@api_router.head("/uploads/artwork/{filename}")
@api_router.get("/uploads/artwork/{filename}")
async def serve_artwork(filename: str):
    file_path = ARTWORK_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(
        path=str(file_path),
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "*",
            "Cross-Origin-Resource-Policy": "cross-origin"
        }
    )

app.include_router(api_router)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Background scheduler task
scheduler_task = None

async def check_schedules():
    """Background task to check and play scheduled DJ sets"""
    while True:
        try:
            # Get current time in UK timezone
            uk_tz = ZoneInfo("Europe/London")
            now = datetime.now(uk_tz)
            
            # Find schedules that should be playing now (within last minute)
            schedules = await db.schedules.find({"is_played": False}, {"_id": 0}).to_list(1000)
            
            for schedule in schedules:
                scheduled_dt = datetime.fromisoformat(schedule['scheduled_datetime'])
                
                # Check if it's time to play (within last minute)
                time_diff = (now - scheduled_dt).total_seconds()
                if 0 <= time_diff <= 60:
                    # Set this DJ set as now playing
                    dj_set = await db.dj_sets.find_one({"id": schedule['dj_set_id']}, {"_id": 0})
                    if dj_set:
                        # Clear previous now playing
                        await db.now_playing.delete_many({})
                        
                        # Set new now playing
                        now_playing = NowPlaying(
                            dj_set_id=schedule['dj_set_id'],
                            title=dj_set['title'],
                            dj_name=dj_set['dj_name'],
                            description=dj_set['description'],
                            artwork_url=dj_set.get('artwork_url'),
                            audio_data=dj_set.get('audio_data'),
                            audio_url=dj_set.get('audio_url')
                        )
                        doc = now_playing.model_dump()
                        await db.now_playing.insert_one(doc)
                        
                        # Mark schedule as played
                        await db.schedules.update_one(
                            {"id": schedule['id']},
                            {"$set": {"is_played": True}}
                        )
                        
                        logger.info(f"Auto-started: {dj_set['dj_name']} - {dj_set['title']}")
        
        except Exception as e:
            logger.error(f"Scheduler error: {e}")
        
        # Check every 30 seconds
        await asyncio.sleep(30)

@app.on_event("startup")
async def startup_event():
    global scheduler_task
    scheduler_task = asyncio.create_task(check_schedules())
    logger.info("Scheduler started - checking every 30 seconds")

@app.on_event("shutdown")
async def shutdown_db_client():
    global scheduler_task
    if scheduler_task:
        scheduler_task.cancel()
    client.close()