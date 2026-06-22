import requests
from decimal import Decimal
from django.conf import settings
from django.core.cache import cache
from django.db.models import Count, Sum, Value, DecimalField, Max
from django.db.models.functions import Coalesce
from django.http import HttpResponse
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Store, Service, WorkSession, AnimalEntry, AnimalService, GroomerStoreAssignment
from .serializers import (
    StoreSerializer,
    ServiceSerializer,
    WorkSessionListSerializer,
    WorkSessionDetailSerializer,
    WorkSessionCreateSerializer,
    AnimalEntrySerializer,
    GroomerStoreAssignmentSerializer,
)
from .exports import generate_xlsx


def _is_manager(user):
    return user.is_authenticated and user.is_staff


class IsManager(permissions.BasePermission):
    def has_permission(self, request, view):
        return _is_manager(request.user)


class StoreViewSet(viewsets.ModelViewSet):
    serializer_class = StoreSerializer

    def get_queryset(self):
        user = self.request.user
        if _is_manager(user):
            return Store.objects.all()
        assigned_ids = GroomerStoreAssignment.objects.filter(
            groomer=user
        ).values_list('store_id', flat=True)
        return Store.objects.filter(id__in=assigned_ids)

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsManager()]
        return [permissions.IsAuthenticated()]


class ServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer

    def get_queryset(self):
        return Service.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsManager()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(owner=None)


class WorkSessionViewSet(viewsets.ModelViewSet):
    def get_serializer_class(self):
        if self.action == 'list':
            return WorkSessionListSerializer
        if self.action in ('create', 'update', 'partial_update'):
            return WorkSessionCreateSerializer
        return WorkSessionDetailSerializer

    def get_queryset(self):
        user = self.request.user
        if _is_manager(user):
            qs = WorkSession.objects.all().select_related('store', 'groomer')
        else:
            qs = WorkSession.objects.filter(groomer=user).select_related('store')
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

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx

    def perform_create(self, serializer):
        serializer.save(groomer=self.request.user)

    @action(detail=False, methods=['get'])
    def export(self, request):
        if not _is_manager(request.user):
            return Response({'detail': 'Apenas gestores podem exportar.'}, status=403)
        qs = self.get_queryset().prefetch_related('animals__animal_services__service')
        groomer_id = request.query_params.get('groomer')
        if groomer_id:
            qs = qs.filter(groomer_id=groomer_id)
        wb = generate_xlsx(qs, groomer_name=request.query_params.get('groomer_name', ''))
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = 'attachment; filename="listagem-servicos.xlsx"'
        wb.save(response)
        return response


class AnimalEntryViewSet(viewsets.ModelViewSet):
    serializer_class = AnimalEntrySerializer

    def get_queryset(self):
        user = self.request.user
        if _is_manager(user):
            qs = AnimalEntry.objects.all()
        else:
            qs = AnimalEntry.objects.filter(work_session__groomer=user)
        qs = qs.prefetch_related('animal_services__service').select_related('work_session__store')
        session_id = self.request.query_params.get('session')
        if session_id:
            qs = qs.filter(work_session_id=session_id)
        return qs

    def perform_create(self, serializer):
        session_id = self.request.data.get('work_session')
        session = WorkSession.objects.get(id=session_id, groomer=self.request.user)
        serializer.save(work_session=session)


class GroomerStoreAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = GroomerStoreAssignmentSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update'):
            return [IsManager()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = GroomerStoreAssignment.objects.select_related('groomer', 'store')
        if _is_manager(user):
            groomer_id = self.request.query_params.get('groomer')
            if groomer_id:
                qs = qs.filter(groomer_id=groomer_id)
            return qs
        return qs.filter(groomer=user)

    def destroy(self, request, *args, **kwargs):
        obj = self.get_object()
        if not _is_manager(request.user) and obj.groomer != request.user:
            return Response({'detail': 'Não pode remover lojas de outros groomers.'}, status=403)
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['post'], url_path='add-store', permission_classes=[permissions.IsAuthenticated])
    def add_store(self, request):
        name = request.data.get('name', '').strip()
        if not name:
            return Response({'detail': 'Nome da loja é obrigatório.'}, status=status.HTTP_400_BAD_REQUEST)
        store, _ = Store.objects.get_or_create(name=name)
        assignment, created = GroomerStoreAssignment.objects.get_or_create(
            groomer=request.user, store=store
        )
        if not created:
            return Response({'detail': 'Já está atribuído a esta loja.'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = self.get_serializer(assignment)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ServiceAnalyticsView(APIView):
    permission_classes = [IsManager]

    def get(self, request):
        service_name = request.query_params.get('service', '').strip()
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        qs = AnimalService.objects.select_related(
            'service',
            'animal_entry__work_session__groomer',
            'animal_entry__work_session__store',
        )
        if service_name:
            qs = qs.filter(service__name__icontains=service_name)
        if start_date:
            qs = qs.filter(animal_entry__work_session__date__gte=start_date)
        if end_date:
            qs = qs.filter(animal_entry__work_session__date__lte=end_date)

        service_summary = (
            qs.values('service__id', 'service__name', 'service__price')
            .annotate(
                count=Count('id'),
                total_value=Coalesce(
                    Sum('price'), Value(0),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                ),
            ).order_by('-count')
        )

        groomer_rows = (
            qs.values(
                'service__name',
                'animal_entry__work_session__groomer__username',
                'animal_entry__work_session__groomer__first_name',
                'animal_entry__work_session__groomer__last_name',
            )
            .annotate(
                count=Count('id'),
                total_value=Coalesce(
                    Sum('price'), Value(0),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                ),
                last_date=Max('animal_entry__work_session__date'),
            )
            .order_by('service__name', '-count')
        )

        return Response({
            'filters': {'service': service_name, 'start_date': start_date, 'end_date': end_date},
            'services': [
                {
                    'service_id': r['service__id'],
                    'service_name': r['service__name'],
                    'unit_price': str(r['service__price']),
                    'count': r['count'],
                    'total_value': str(r['total_value']),
                }
                for r in service_summary
            ],
            'groomers': [
                {
                    'service_name': r['service__name'],
                    'username': r['animal_entry__work_session__groomer__username'],
                    'full_name': (
                        f"{r['animal_entry__work_session__groomer__first_name']} "
                        f"{r['animal_entry__work_session__groomer__last_name']}"
                    ).strip() or r['animal_entry__work_session__groomer__username'],
                    'count': r['count'],
                    'total_value': str(r['total_value']),
                    'last_date': str(r['last_date']) if r['last_date'] else None,
                }
                for r in groomer_rows
            ],
        })


class BreedsView(APIView):
    _CACHE_TTL = 60 * 60 * 24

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
                    {'detail': 'Servico de racas temporariamente indisponivel.'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        if search:
            sl = search.lower()
            breeds = [b for b in breeds if sl in b['name'].lower()]
        return Response(breeds)


class ManagerMatrixView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not request.user.is_staff:
            return Response({'detail': 'Apenas gestores podem aceder a matriz.'}, status=403)

        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        sessions_qs = WorkSession.objects.select_related('groomer', 'store')
        if start_date:
            sessions_qs = sessions_qs.filter(date__gte=start_date)
        if end_date:
            sessions_qs = sessions_qs.filter(date__lte=end_date)

        groomer_rows = sessions_qs.values(
            'groomer_id', 'groomer__username', 'groomer__first_name', 'groomer__last_name',
        ).annotate(
            sessions_count=Count('id', distinct=True),
            animals_count=Count('animals', distinct=True),
            total_value=Coalesce(
                Sum('animals__animal_services__price'), Value(0),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        ).order_by('groomer__first_name', 'groomer__username')

        session_rows = sessions_qs.values(
            'id', 'date', 'store__name', 'groomer_id', 'is_complementary',
        ).annotate(
            animal_count=Count('animals', distinct=True),
            total_value=Coalesce(
                Sum('animals__animal_services__price'), Value(0),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        ).order_by('-date', '-id')

        sessions_by_groomer = {}
        for row in session_rows:
            gid = row['groomer_id']
            sessions_by_groomer.setdefault(gid, []).append({
                'id': row['id'], 'date': row['date'],
                'store_name': row['store__name'],
                'animal_count': row['animal_count'],
                'total_value': str(row['total_value']),
                'is_complementary': row['is_complementary'],
            })

        groomers = []
        for row in groomer_rows:
            full = f"{row['groomer__first_name']} {row['groomer__last_name']}".strip()
            groomers.append({
                'id': row['groomer_id'],
                'username': row['groomer__username'],
                'full_name': full or row['groomer__username'],
                'sessions_count': row['sessions_count'],
                'animals_count': row['animals_count'],
                'total_value': str(Decimal(str(row['total_value']))),
                'sessions': sessions_by_groomer.get(row['groomer_id'], []),
            })

        total = sum((Decimal(g['total_value']) for g in groomers), Decimal('0'))
        return Response({
            'range': {'start_date': start_date, 'end_date': end_date},
            'summary': {
                'groomers_count': len(groomers),
                'sessions_count': sum(g['sessions_count'] for g in groomers),
                'animals_count': sum(g['animals_count'] for g in groomers),
                'total_value': str(total),
            },
            'groomers': groomers,
        })
