from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    StoreViewSet,
    ServiceViewSet,
    WorkSessionViewSet,
    AnimalEntryViewSet,
    GroomerStoreAssignmentViewSet,
    ServiceAnalyticsView,
    BreedsView,
    ManagerMatrixView,
    CommissionSettingsView,
)

router = DefaultRouter()
router.register(r'stores', StoreViewSet, basename='store')
router.register(r'services', ServiceViewSet, basename='service')
router.register(r'sessions', WorkSessionViewSet, basename='session')
router.register(r'animals', AnimalEntryViewSet, basename='animal')
router.register(r'assignments', GroomerStoreAssignmentViewSet, basename='assignment')

urlpatterns = [
    path('', include(router.urls)),
    path('breeds/', BreedsView.as_view(), name='breeds'),
    path('matrix/', ManagerMatrixView.as_view(), name='manager-matrix'),
    path('analytics/services/', ServiceAnalyticsView.as_view(), name='service-analytics'),
    path('commission-settings/', CommissionSettingsView.as_view(), name='commission-settings'),
]
