# Booking API demo

This is a small independent Django API. It is not the source code of the clinic products on the portfolio. It shows one backend approach: book a free slot once, and treat a repeated request as the same booking.

## What it does

- `GET /api/slots/` lists appointment slots.
- `POST /api/bookings/` books one slot.
- The request must send an `Idempotency-Key` header.
- The slot row is locked while the booking is saved, so two patients cannot take the same slot.
- If the same key is sent again, the API returns the original booking instead of creating another one.

## Setup

```bash
cd demo/booking-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py shell -c "from bookings.models import Slot; from django.utils import timezone; from datetime import timedelta; Slot.objects.create(starts_at=timezone.now()+timedelta(days=1))"
python manage.py runserver
```

## Try it

```bash
curl http://127.0.0.1:8000/api/slots/
curl -X POST http://127.0.0.1:8000/api/bookings/ \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: demo-1" \
  -d '{"slot_id": 1, "patient_name": "Alex Rivera"}'
```

Send the same `POST` again with `Idempotency-Key: demo-1`. The second response returns the same booking. A different key for that slot returns `409`.

## Tests

```bash
python manage.py test
```

The tests cover listing slots, a successful booking, a second patient being refused, a retry with the same key, and a missing key.

## Tradeoff

The lock makes the second request wait until the first booking finishes. That short wait is the cost of refusing a double booking.
