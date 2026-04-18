import redis.asyncio as aioredis
import json
from app.config import REDIS_URL

redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)

MAX_HISTORY = 10
TTL_SECONDS = 7 * 24 * 60 * 60


async def get_history(user_id: str, conversation_id: str) -> list:
    key = f"chat:{user_id}:{conversation_id}"
    try:
        data = await redis_client.get(key)
        return json.loads(data) if data else []
    except Exception as e:
        print(f"Redis get error: {e}")
        return []


async def save_message(user_id: str, conversation_id: str, role: str, content: str):
    key = f"chat:{user_id}:{conversation_id}"
    try:
        history = await get_history(user_id, conversation_id)
        history.append({"role": role, "content": content})
        history = history[-MAX_HISTORY:]
        await redis_client.setex(key, TTL_SECONDS, json.dumps(history))
    except Exception as e:
        print(f"Redis save error: {e}")


async def clear_history(user_id: str, conversation_id: str):
    key = f"chat:{user_id}:{conversation_id}"
    await redis_client.delete(key)