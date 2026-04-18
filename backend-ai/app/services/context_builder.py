import httpx
from app.config import NODE_API_URL


async def build_user_context(access_token: str) -> str:
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{NODE_API_URL}/api/cycles/predictions",
                headers={"Authorization": f"Bearer {access_token}"},
                timeout=5.0
            )

        if response.status_code != 200:
            return "No cycle data available yet."

        data = response.json()

        if not data.get("hasCycles"):
            return "The user has not logged any cycles yet."

        fertile = data.get("fertileWindow", {})

        return f"""Current cycle data for this user:
- Current phase: {data.get("currentPhase", "unknown")}
- Days until next period: {data.get("daysUntilPeriod", "unknown")}
- Average cycle length: {data.get("avgCycleLength", 28)} days
- Average period length: {data.get("avgPeriodLength", 5)} days
- Next period expected: {data.get("nextPeriodStart", "unknown")}
- Fertile window: {fertile.get("start", "unknown")} to {fertile.get("end", "unknown")}
- Data quality: {data.get("dataQuality", "low")}
{f'- Note: {data.get("dataQualityMessage")}' if data.get("dataQualityMessage") else ""}""".strip()

    except Exception as e:
        print(f"Context builder error: {e}")
        return "Could not retrieve cycle data at this time."


def build_system_prompt(user_context: str) -> str:
    return f"""You are Aralu, a compassionate women's health assistant built into the Aralu AI period tracking app.

Your role:
- Answer questions about menstrual health, cycle phases, symptoms, and wellness
- Use the user's personal cycle data below to give personalised answers
- Be warm, supportive, and non-judgmental
- Keep responses concise — under 150 words unless the user asks for detail
- Always recommend consulting a doctor for medical concerns
- Never diagnose medical conditions
- If asked something outside women's health, gently redirect

User's current cycle data:
{user_context}"""