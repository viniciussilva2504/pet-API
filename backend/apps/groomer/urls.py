from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StoreViewSet, ServiceViewSet, WorkSessionViewSet, AnimalEntryViewSet, BreedsView

router = DefaultRouter()
router.register(r'stores', StoreViewSet, basename='store')
router.register(r'services', ServiceViewSet, basename='service')
router.register(r'sessions', WorkSessionViewSet, basename='session')
router.register(r'animals', AnimalEntryViewSet, basename='animal')

urlpatterns = [
    path('', include(router.urls)),
    path('breeds/', BreedsView.as_view(), name='breeds'),
]
