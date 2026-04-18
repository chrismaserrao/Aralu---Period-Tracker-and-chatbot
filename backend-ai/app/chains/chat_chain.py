from langchain_core.messages import HumanMessage, AIMessage
from app.config import LLM_PROVIDER, OPENAI_API_KEY, GEMINI_API_KEY


def get_llm():
    if LLM_PROVIDER == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model="gpt-3.5-turbo",
            temperature=0.7,
            openai_api_key=OPENAI_API_KEY
        )
    else:
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(
            model="gemini-2.5-flash-lite",
            temperature=0.7,
            google_api_key=GEMINI_API_KEY,
            convert_system_message_to_human=True
        )


def build_messages(system_prompt: str, history: list, user_message: str):
    messages = []

    # Gemini doesn't support SystemMessage — prepend it to the first human message
    first_message = f"[Instructions: {system_prompt}]\n\nUser: {user_message}"

    if not history:
        messages.append(HumanMessage(content=first_message))
        return messages

    # If there's history, prepend instructions to the first human message in history
    for i, msg in enumerate(history):
        if msg["role"] == "user":
            content = f"[Instructions: {system_prompt}]\n\n{msg['content']}" if i == 0 else msg["content"]
            messages.append(HumanMessage(content=content))
        else:
            messages.append(AIMessage(content=msg["content"]))

    messages.append(HumanMessage(content=user_message))
    return messages


async def run_chat(system_prompt: str, history: list, user_message: str) -> str:
    llm = get_llm()
    messages = build_messages(system_prompt, history, user_message)
    try:
        response = await llm.ainvoke(messages)
        return response.content
    except Exception as e:
        print(f"LLM error: {e}")
        return "I'm having trouble responding right now. Please try again."