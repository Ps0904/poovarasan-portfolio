import json
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from .models import Booking, Slot


class BookingApiTests(TestCase):
    def setUp(self):
        self.slot = Slot.objects.create(starts_at=timezone.now() + timedelta(days=1))

    def book(self, key, name="Alex Rivera", slot_id=None):
        return self.client.post(
            "/api/bookings/",
            data=json.dumps({"slot_id": slot_id or self.slot.id, "patient_name": name}),
            content_type="application/json",
            headers={"Idempotency-Key": key},
        )

    def test_lists_open_slots(self):
        response = self.client.get("/api/slots/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["slots"][0]["taken"], False)

    def test_books_a_free_slot(self):
        response = self.book("key-1")
        self.assertEqual(response.status_code, 201)
        self.slot.refresh_from_db()
        self.assertTrue(self.slot.taken)
        self.assertEqual(Booking.objects.count(), 1)

    def test_second_patient_cannot_take_the_same_slot(self):
        self.assertEqual(self.book("key-1").status_code, 201)
        response = self.book("key-2", name="Nora Blake")
        self.assertEqual(response.status_code, 409)
        self.assertEqual(Booking.objects.count(), 1)

    def test_retry_with_the_same_key_returns_the_original_booking(self):
        first = self.book("key-1")
        second = self.book("key-1")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["id"], second.json()["id"])
        self.assertEqual(Booking.objects.count(), 1)

    def test_missing_idempotency_key_is_rejected(self):
        response = self.client.post(
            "/api/bookings/",
            data=json.dumps({"slot_id": self.slot.id, "patient_name": "Alex Rivera"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Booking.objects.count(), 0)
