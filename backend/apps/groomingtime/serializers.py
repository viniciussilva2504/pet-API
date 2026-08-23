from django.db.models import Max, Sum
from rest_framework import serializers

from .models import Appointment, Client, Message, Pet


class PetSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source='client.name', read_only=True)

    class Meta:
        model = Pet
        fields = [
            'id', 'client', 'client_name', 'name', 'animal_type', 'breed',
            'birth_date', 'notes', 'created_at',
        ]
        read_only_fields = ['created_at']


class ClientSerializer(serializers.ModelSerializer):
    pets = PetSerializer(many=True, read_only=True)
    pets_count = serializers.SerializerMethodField()
    appointments_count = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()
    last_visit = serializers.SerializerMethodField()

    class Meta:
        model = Client
        fields = [
            'id', 'name', 'phone', 'email', 'notes',
            'pets', 'pets_count', 'appointments_count', 'total_spent', 'last_visit',
            'created_at',
        ]
        read_only_fields = ['created_at']

    def get_pets_count(self, obj):
        return obj.pets.count()

    def get_appointments_count(self, obj):
        return Appointment.objects.filter(pet__client=obj, status='completed').count()

    def get_total_spent(self, obj):
        total = Appointment.objects.filter(pet__client=obj, status='completed').aggregate(t=Sum('price'))['t']
        return str(total or 0)

    def get_last_visit(self, obj):
        return Appointment.objects.filter(
            pet__client=obj, status='completed'
        ).aggregate(m=Max('scheduled_time'))['m']


class AppointmentSerializer(serializers.ModelSerializer):
    pet_name = serializers.CharField(source='pet.name', read_only=True)
    pet_breed = serializers.CharField(source='pet.breed', read_only=True)
    pet_animal_type = serializers.CharField(source='pet.animal_type', read_only=True)
    client_id = serializers.IntegerField(source='pet.client_id', read_only=True)
    client_name = serializers.CharField(source='pet.client.name', read_only=True)
    client_phone = serializers.CharField(source='pet.client.phone', read_only=True)
    store_name = serializers.CharField(source='store.name', read_only=True, default=None)
    groomer_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    step_display = serializers.CharField(source='get_current_step_display', read_only=True)

    class Meta:
        model = Appointment
        fields = [
            'id', 'pet', 'pet_name', 'pet_breed', 'pet_animal_type',
            'client_id', 'client_name', 'client_phone',
            'store', 'store_name', 'groomer', 'groomer_name',
            'scheduled_time', 'estimated_duration', 'price',
            'status', 'status_display', 'current_step', 'step_display',
            'started_at', 'estimated_end_time', 'finished_at',
            'notification_sent', 'notes', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'status', 'current_step', 'started_at', 'estimated_end_time',
            'finished_at', 'notification_sent', 'created_at', 'updated_at',
        ]

    def get_groomer_name(self, obj):
        if not obj.groomer:
            return None
        return obj.groomer.get_full_name() or obj.groomer.username


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    channel_display = serializers.CharField(source='get_channel_display', read_only=True)
    client_name = serializers.CharField(source='client.name', read_only=True)

    class Meta:
        model = Message
        fields = [
            'id', 'client', 'client_name', 'appointment', 'sender', 'sender_name',
            'channel', 'channel_display', 'direction', 'body', 'created_at',
        ]
        read_only_fields = ['sender', 'created_at']

    def get_sender_name(self, obj):
        if not obj.sender:
            return 'Sistema'
        return obj.sender.get_full_name() or obj.sender.username
