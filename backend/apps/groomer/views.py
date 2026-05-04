import requests
from django.conf import settings
from django.core.cache import cache
from django.http import HttpResponse
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Store, Service, WorkSession, AnimalEntry
from .serializers import (
    StoreSerializer,
    ServiceSerializer,
    WorkSessionListSerializer,
    WorkSessionDetailSerializer,
    WorkSessionCreateSerializer,
    AnimalEntrySerializer,
)
from .exports import generate_xlsx


class StoreViewSet(viewsets.ModelViewSet):
    serializer_class = StoreSerializer

    def get_queryset(self):
        return Store.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer

    def get_queryset(self):
        return Service.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class WorkSessionViewSet(viewsets.ModelViewSet):
    def get_serializer_class(self):
        if self.action == 'list':
            return WorkSessionListSerializer
        if self.action in ('create', 'update', 'partial_update'):
            return WorkSessionCreateSerializer
        return WorkSessionDetailSerializer

    def get_queryset(self):
        qs = WorkSession.objects.filter(groomer=self.request.user).select_related('store')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        store = self.request.query_params.get('store')
        if start_date:
            qs = qs.filter(date__gte=start_date)
        if end_date:
            qs = qs.filter(date__lte=end_date)
        if store:
            qs = qs.filter(store_id=store)
        return qs

    def perform_create(self, serializer):
        serializer.save(groomer=self.request.user)

    @action(detail=False, methods=['get'])
    def export(self, request):
        qs = self.get_queryset().prefetch_related(
            'animals__animal_services__service'
        )
        wb = generate_xlsx(qs, groomer_name=request.user.get_full_name() or request.user.username)
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = 'attachment; filename="listagem-servicos.xlsx"'
        wb.save(response)
        return response


class AnimalEntryViewSet(viewsets.ModelViewSet):
    serializer_class = AnimalEntrySerializer

    def get_queryset(self):
        qs = AnimalEntry.objects.filter(
            work_session__groomer=self.request.user
        ).prefetch_related('animal_services__service').select_related('work_session__store')
        session_id = self.request.query_params.get('session')
        if session_id:
            qs = qs.filter(work_session_id=session_id)
        return qs

    def perform_create(self, serializer):
        session_id = self.request.data.get('work_session')
        session = WorkSession.objects.get(id=session_id, groomer=self.request.user)
        serializer.save(work_session=session)


class BreedsView(APIView):
    _CACHE_TTL = 60 * 60 * 24  # 24 horas

    def get(self, request):
        animal_type = request.query_params.get('type', 'dog')
        search = request.query_params.get('q', '')

        if animal_type == 'dog':
            url = 'https://api.thedogapi.com/v1/breeds'
            api_key = settings.DOG_API_KEY
        else:
            url = 'https://api.thecatapi.com/v1/breeds'
            api_key = settings.CAT_API_KEY

        cache_key = f'breeds_{animal_type}'
        breeds = cache.get(cache_key)

        if breeds is None:
            headers = {'x-api-key': api_key} if api_key else {}
            try:
                response = requests.get(url, headers=headers, timeout=10)
                response.raise_for_status()
                breeds = [{'id': b['id'], 'name': b['name']} for b in response.json()]
                cache.set(cache_key, breeds, self._CACHE_TTL)
            except requests.RequestException:
                return Response(
                    {'detail': 'Serviço de raças temporariamente indisponível.'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        if search:
            search_lower = search.lower()
            breeds = [b for b in breeds if search_lower in b['name'].lower()]

        return Response(breeds)
