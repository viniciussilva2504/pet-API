from django.contrib import admin

from .models import Appointment, Client, Message, Pet


class PetInline(admin.TabularInline):
    model = Pet
    extra = 0


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ['name', 'phone', 'email', 'created_at']
    search_fields = ['name', 'phone', 'email']
    inlines = [PetInline]


@admin.register(Pet)
class PetAdmin(admin.ModelAdmin):
    list_display = ['name', 'client', 'animal_type', 'breed']
    list_filter = ['animal_type']
    search_fields = ['name', 'client__name']


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ['pet', 'scheduled_time', 'status', 'current_step', 'groomer', 'store']
    list_filter = ['status', 'current_step', 'store']
    search_fields = ['pet__name', 'pet__client__name']


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ['client', 'channel', 'direction', 'sender', 'created_at']
    list_filter = ['channel', 'direction']
    search_fields = ['client__name', 'body']
