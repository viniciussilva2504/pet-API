from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AppointmentViewSet, ClientViewSet, MessageViewSet, PerformanceView, PetViewSet, SummaryView,
)

router = DefaultRouter()
# A 2nd DRF router in the same process would try to re-register the
# '.<format>' suffix URL converter and crash with "already registered"
# (apps.groomer.urls already registers it) — this router doesn't need it.
router.include_format_suffixes = False
router.register(r'clients', ClientViewSet, basename='gt-client')
router.register(r'pets', PetViewSet, basename='gt-pet')
router.register(r'appointments', AppointmentViewSet, basename='gt-appointment')
router.register(r'messages', MessageViewSet, basename='gt-message')

urlpatterns = [
    path('groomingtime/summary/', SummaryView.as_view(), name='gt-summary'),
    path('groomingtime/performance/', PerformanceView.as_view(), name='gt-performance'),
    path('groomingtime/', include(router.urls)),
]
