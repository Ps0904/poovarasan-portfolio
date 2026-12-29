from django.db import models


class Slot(models.Model):
    starts_at = models.DateTimeField()
    taken = models.BooleanField(default=False)

    def __str__(self):
        return self.starts_at.isoformat()


class Booking(models.Model):
    slot = models.OneToOneField(Slot, on_delete=models.PROTECT, related_name="booking")
    patient_name = models.CharField(max_length=120)
    idempotency_key = models.CharField(max_length=80, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
