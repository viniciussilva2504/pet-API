from rest_framework import serializers
from .models import Store, Service, WorkSession, AnimalEntry, AnimalService


class StoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = ['id', 'name', 'created_at']
        read_only_fields = ['created_at']


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ['id', 'name', 'created_at']
        read_only_fields = ['created_at']


class AnimalServiceSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source='service.name', read_only=True)

    class Meta:
        model = AnimalService
        fields = ['id', 'service', 'service_name', 'price']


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
            AnimalService.objects.create(animal_entry=animal_entry, **svc_data)
        return animal_entry

    def update(self, instance, validated_data):
        animal_services_data = validated_data.pop('animal_services', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if animal_services_data is not None:
            instance.animal_services.all().delete()
            for svc_data in animal_services_data:
                AnimalService.objects.create(animal_entry=instance, **svc_data)
        return instance


class WorkSessionListSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source='store.name', read_only=True)
    animal_count = serializers.SerializerMethodField()

    class Meta:
        model = WorkSession
        fields = ['id', 'date', 'store', 'store_name', 'notes', 'animal_count', 'created_at']
        read_only_fields = ['created_at']

    def get_animal_count(self, obj):
        return obj.animals.count()


class WorkSessionDetailSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source='store.name', read_only=True)
    animals = AnimalEntrySerializer(many=True, read_only=True)

    class Meta:
        model = WorkSession
        fields = ['id', 'date', 'store', 'store_name', 'notes', 'animals', 'created_at']
        read_only_fields = ['created_at']


class WorkSessionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkSession
        fields = ['id', 'date', 'store', 'notes']
