import json

from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from .models import Booking, Slot


def booking_payload(booking):
    return {
        "id": booking.id,
        "slot_id": booking.slot_id,
        "patient_name": booking.patient_name,
        "idempotency_key": booking.idempotency_key,
    }


@require_GET
def slot_list(request):
    slots = [
        {"id": slot.id, "starts_at": slot.starts_at.isoformat(), "taken": slot.taken}
        for slot in Slot.objects.order_by("starts_at")
    ]
    return JsonResponse({"slots": slots})


@csrf_exempt
@require_POST
def booking_create(request):
    key = request.headers.get("Idempotency-Key", "").strip()
    if not key:
        return JsonResponse({"error": "Idempotency-Key header is required."}, status=400)

    existing = Booking.objects.filter(idempotency_key=key).select_related("slot").first()
    if existing:
        return JsonResponse(booking_payload(existing), status=200)

    try:
        body = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Send a JSON body."}, status=400)

    slot_id = body.get("slot_id")
    patient_name = str(body.get("patient_name", "")).strip()
    if not slot_id or not patient_name:
        return JsonResponse({"error": "slot_id and patient_name are required."}, status=400)

    try:
        with transaction.atomic():
            slot = Slot.objects.select_for_update().get(pk=slot_id)
            if slot.taken:
                return JsonResponse({"error": "That slot is already booked."}, status=409)
            slot.taken = True
            slot.save(update_fields=["taken"])
            booking = Booking.objects.create(
                slot=slot,
                patient_name=patient_name,
                idempotency_key=key,
            )
    except Slot.DoesNotExist:
        return JsonResponse({"error": "Slot not found."}, status=404)
    except IntegrityError:
        existing = Booking.objects.filter(idempotency_key=key).first()
        if existing:
            return JsonResponse(booking_payload(existing), status=200)
        return JsonResponse({"error": "That slot is already booked."}, status=409)

    return JsonResponse(booking_payload(booking), status=201)
