from fastapi import APIRouter
from fastapi.responses import StreamingResponse
import asyncio
import json
from datetime import datetime

router = APIRouter(prefix="/stream", tags=["realtime"])

STREAM_REVIEWS = [
    "Battery drains too fast. Not happy.",
    "Awesome sound quality! Worth the price.",
    "पैकेजिंग बिल्कुल खराब थी, product टूटा हुआ आया",
    "The fit is perfect. Very comfortable.",
    "Charges quickly but battery life is average.",
    "Oh great, another damaged packaging. Wonderful."
]

@router.get("/feed")
async def realtime_feed():
    async def event_generator():
        for review in STREAM_REVIEWS * 2:
            event = {
                "type": "new_review",
                "timestamp": datetime.now().isoformat(),
                "review_text": review,
                "source": "api_feed"
            }
            yield f"data: {json.dumps(event)}\n\n"
            await asyncio.sleep(2)
        yield f"data: {json.dumps({'type': 'complete'})}\n\n"
    return StreamingResponse(event_generator(), media_type="text/event-stream")