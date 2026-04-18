from fastapi import APIRouter, HTTPException, Header
from typing import Optional
from jose import jwt, JWTError

from app.models.schemas import ChatRequest, ChatResponse
from app.services.context_builder import build_user_context, build_system_prompt
from app.services.memory import get_history, save_message, clear_history
from app.chains.chat_chain import run_chat
from app.config import JWT_SECRET

router = APIRouter()


def verify_token(authorization: str) -> str:
    try:
        if not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Invalid auth header")
        token = authorization.split(" ")[1]
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("userId")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id, token
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    authorization: Optional[str] = Header(None)
):
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")

    user_id, token = verify_token(authorization)

    message = request.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    user_context = await build_user_context(token)
    system_prompt = build_system_prompt(user_context)
    history = await get_history(user_id, request.conversation_id)
    reply = await run_chat(system_prompt, history, message)

    await save_message(user_id, request.conversation_id, "user", message)
    await save_message(user_id, request.conversation_id, "assistant", reply)

    return ChatResponse(reply=reply, conversation_id=request.conversation_id)


@router.delete("/chat/{conversation_id}")
async def clear_chat(
    conversation_id: str,
    authorization: Optional[str] = Header(None)
):
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")
    user_id, _ = verify_token(authorization)
    await clear_history(user_id, conversation_id)
    return {"message": "Conversation cleared"}