from django.contrib import admin
from .models import Store, Service, WorkSession, AnimalEntry, AnimalService, CommissionSettings


class AnimalServiceInline(admin.TabularInline):
    model = AnimalService
    extra = 1


class AnimalEntryInline(admin.StackedInline):
    model = AnimalEntry
    extra = 0
    show_change_link = True


@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ['name', 'owner']
    list_filter = ['owner']


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['name', 'owner']
    list_filter = ['owner']


@admin.register(WorkSession)
class WorkSessionAdmin(admin.ModelAdmin):
    list_display = ['date', 'store', 'groomer']
    list_filter = ['groomer', 'store', 'date']
    inlines = [AnimalEntryInline]


@admin.register(AnimalEntry)
class AnimalEntryAdmin(admin.ModelAdmin):
    list_display = ['animal_name', 'animal_type', 'breed', 'work_session']
    inlines = [AnimalServiceInline]


@admin.register(CommissionSettings)
class CommissionSettingsAdmin(admin.ModelAdmin):
    list_display = ['normal_rate', 'complementary_rate', 'updated_at']
