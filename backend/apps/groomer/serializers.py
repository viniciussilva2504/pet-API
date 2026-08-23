from rest_framework import serializers
from .models import (
    Store, Service, WorkSession, AnimalEntry, AnimalService,
    GroomerStoreAssignment, CommissionSettings,
)


class StoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = ['id', 'name', 'created_at']
        read_only_fields = ['created_at']


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ['id', 'name', 'price', 'is_active', 'created_at']
        read_only_fields = ['created_at']


class AnimalServiceSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source='service.name', read_only=True)

    class Meta:
        model = AnimalService
        fields = ['id', 'service', 'service_name', 'price']
        read_only_fields = ['price']  # auto-filled from Service.price


class AnimalEntrySerializer(serializers.ModelSerializer):
    animal_services = AnimalServiceSerializer(many=True)

    class Meta:
        model = AnimalEntry
        fields = ['id', 'work_session', 'animal_name', 'animal_type', 'breed', 'notes', 'animal_services']
        read_only_fields = ['work_session']

    def create(self, validated_data):
        animal_services_data = validated_data.pop('animal_services')
        animal_entry = AnimalEntry.objects.create(**validated_data)
        for svc_data in animal_services_data:
            service = svc_data['service']
            AnimalService.objects.create(
                animal_entry=animal_entry,
                service=service,
                price=service.price,
            )
        return animal_entry

    def update(self, instance, validated_data):
        animal_services_data = validated_data.pop('animal_services', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if animal_services_data is not None:
            instance.animal_services.all().delete()
            for svc_data in animal_services_data:
                service = svc_data['service']
                AnimalService.objects.create(
                    animal_entry=instance,
                    service=service,
                    price=service.price,
                )
        return instance


def _session_total_value(obj):
    from django.db.models import Sum
    from decimal import Decimal
    return obj.animals.aggregate(t=Sum('animal_services__price'))['t'] or Decimal('0')


class CommissionFieldsMixin:
    """Adds commission_rate/commission_value, computed from the global CommissionSettings."""

    def get_commission_rate(self, obj):
        return str(CommissionSettings.get_solo().rate_for(obj.is_complementary))

    def get_commission_value(self, obj):
        settings_obj = CommissionSettings.get_solo()
        total = _session_total_value(obj)
        return str(settings_obj.commission_for(total, obj.is_complementary))


class WorkSessionListSerializer(CommissionFieldsMixin, serializers.ModelSerializer):
    store_name = serializers.CharField(source='store.name', read_only=True)
    animal_count = serializers.SerializerMethodField()
    total_value = serializers.SerializerMethodField()
    commission_rate = serializers.SerializerMethodField()
    commission_value = serializers.SerializerMethodField()

    class Meta:
        model = WorkSession
        fields = [
            'id', 'date', 'store', 'store_name', 'notes', 'is_complementary',
            'animal_count', 'total_value', 'commission_rate', 'commission_value', 'created_at',
        ]
        read_only_fields = ['created_at']

    def get_animal_count(self, obj):
        return obj.animals.count()

    def get_total_value(self, obj):
        return str(_session_total_value(obj))


class WorkSessionDetailSerializer(CommissionFieldsMixin, serializers.ModelSerializer):
    store_name = serializers.CharField(source='store.name', read_only=True)
    animals = AnimalEntrySerializer(many=True, read_only=True)
    total_value = serializers.SerializerMethodField()
    commission_rate = serializers.SerializerMethodField()
    commission_value = serializers.SerializerMethodField()

    class Meta:
        model = WorkSession
        fields = [
            'id', 'date', 'store', 'store_name', 'notes', 'is_complementary',
            'animals', 'total_value', 'commission_rate', 'commission_value', 'created_at',
        ]
        read_only_fields = ['created_at']

    def get_total_value(self, obj):
        return str(_session_total_value(obj))


class CommissionSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommissionSettings
        fields = ['normal_rate', 'complementary_rate', 'updated_at']
        read_only_fields = ['updated_at']


class WorkSessionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkSession
        fields = ['id', 'date', 'store', 'notes', 'is_complementary']

    def validate_store(self, store):
        user = self.context['request'].user
        if user.is_staff:
            return store
        if not GroomerStoreAssignment.objects.filter(groomer=user, store=store).exists():
            raise serializers.ValidationError('Não está atribuído a esta loja.')
        return store


class GroomerStoreAssignmentSerializer(serializers.ModelSerializer):
    groomer_username = serializers.CharField(source='groomer.username', read_only=True)
    groomer_full_name = serializers.SerializerMethodField()
    store_name = serializers.CharField(source='store.name', read_only=True)

    class Meta:
        model = GroomerStoreAssignment
        fields = ['id', 'groomer', 'groomer_username', 'groomer_full_name', 'store', 'store_name', 'assigned_at']
        read_only_fields = ['assigned_at']

    def get_groomer_full_name(self, obj):
        return obj.groomer.get_full_name() or obj.groomer.username
