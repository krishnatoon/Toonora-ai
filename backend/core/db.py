"""MongoDB client + shared db handle + logger."""
import logging
from motor.motor_asyncio import AsyncIOMotorClient
from .config import MONGO_URL, DB_NAME

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("toonora")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]
