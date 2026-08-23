from django.db.models import Q, Sum
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Appointment, Client, Message, Pet
from .serializers import (
    AppointmentSerializer,
    ClientSerializer,
    MessageSerializer,
    PetSerializer,
)

# Modelos de mensagem rápida, usados pelo botão "Notificar Cliente".
MESSAGE_TEMPLATES = {
    'ready_soon': 'Olá! O(a) {pet} está quase pronto(a). Faltam aproximadamente 5 minutos.',
    'ready': 'Olá! O(a) {pet} já está pronto(a) para ser buscado(a). 🐾',
    'started': 'Olá! O atendimento do(a) {pet} acabou de começar.',
    'reminder': 'Olá! Lembrete do agendamento do(a) {pet} para {when}.',
}


class ClientViewSet(viewsets.ModelViewSet):
    serializer_class = ClientSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Client.objects.all().prefetch_related('pets')
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(phone__icontains=search)
                | Q(pets__name__icontains=search)
            ).distinct()
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class PetViewSet(viewsets.ModelViewSet):
    serializer_class = PetSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Pet.objects.select_related('client').all()
        client_id = self.request.query_params.get('client')
        if client_id:
            qs = qs.filter(client_id=client_id)
        return qs


class AppointmentViewSet(viewsets.ModelViewSet):
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Appointment.objects.select_related('pet__client', 'store', 'groomer')
        status_param = self.request.query_params.get('status')
        client_id = self.request.query_params.get('client')
        pet_id = self.request.query_params.get('pet')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if status_param:
            qs = qs.filter(status=status_param)
        if client_id:
            qs = qs.filter(pet__client_id=client_id)
        if pet_id:
            qs = qs.filter(pet_id=pet_id)
        if start_date:
            qs = qs.filter(scheduled_time__date__gte=start_date)
        if end_date:
            qs = qs.filter(scheduled_time__date__lte=end_date)
        return qs

    def perform_create(self, serializer):
        groomer = serializer.validated_data.get('groomer') or self.request.user
        serializer.save(groomer=groomer)

    def _forbid_if_locked(self, appointment):
        if appointment.status in ('completed', 'cancelled'):
            raise ValidationError({'detail': 'Este atendimento já está fechado.'})

    def perform_update(self, serializer):
        self._forbid_if_locked(self.get_object())
        serializer.save()

    @action(detail=True, methods=['post'])
    def start(self, request, pk=None):
        appointment = self.get_object()
        if appointment.status != 'pending':
            return Response({'detail': 'Este atendimento já foi iniciado ou concluído.'}, status=400)
        minutes = request.data.get('estimated_duration')
        try:
            minutes = int(minutes) if minutes not in (None, '') else None
        except (TypeError, ValueError):
            raise ValidationError({'estimated_duration': 'Duração inválida.'})
        appointment.start(estimated_minutes=minutes)
        return Response(self.get_serializer(appointment).data)

    @action(detail=True, methods=['post'], url_path='set-step')
    def set_step(self, request, pk=None):
        appointment = self.get_object()
        if appointment.status != 'in_progress':
            return Response({'detail': 'Este atendimento não está em andamento.'}, status=400)
        step = request.data.get('step')
        if step not in dict(Appointment.STEP_CHOICES):
            raise ValidationError({'step': 'Etapa inválida.'})
        appointment.current_step = step
        appointment.save(update_fields=['current_step', 'updated_at'])
        return Response(self.get_serializer(appointment).data)

    @action(detail=True, methods=['post'])
    def finish(self, request, pk=None):
        appointment = self.get_object()
        if appointment.status != 'in_progress':
            return Response({'detail': 'Este atendimento não está em andamento.'}, status=400)
        appointment.finish()
        return Response(self.get_serializer(appointment).data)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        appointment = self.get_object()
        self._forbid_if_locked(appointment)
        appointment.status = 'cancelled'
        appointment.save(update_fields=['status', 'updated_at'])
        return Response(self.get_serializer(appointment).data)

    @action(detail=True, methods=['post'])
    def notify(self, request, pk=None):
        """Regista (e simula o envio de) uma mensagem para o tutor — usado no painel de controlo."""
        appointment = self.get_object()
        template_key = request.data.get('template', 'ready_soon')
        custom_body = request.data.get('body', '').strip()
        when = appointment.scheduled_time.strftime('%d/%m %H:%M')
        body = custom_body or MESSAGE_TEMPLATES.get(
            template_key, MESSAGE_TEMPLATES['ready_soon']
        ).format(pet=appointment.pet.name, when=when)

        message = Message.objects.create(
            client=appointment.pet.client,
            appointment=appointment,
            sender=request.user,
            channel=request.data.get('channel', 'whatsapp'),
            direction='outbound',
            body=body,
        )
        appointment.notification_sent = True
        appointment.save(update_fields=['notification_sent', 'updated_at'])
        return Response({
            'appointment': self.get_serializer(appointment).data,
            'message': MessageSerializer(message).data,
        })


class MessageViewSet(viewsets.ModelViewSet):
    """Histórico de mensageria com o cliente — registo é apenas leitura/criação (append-only)."""
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        qs = Message.objects.select_related('client', 'sender', 'appointment__pet')
        client_id = self.request.query_params.get('client')
        if client_id:
            qs = qs.filter(client_id=client_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)


class SummaryView(APIView):
    """Painel consolidado: totais, próximos atendimentos, em curso e histórico recente."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        appointments = Appointment.objects.select_related('pet__client', 'store', 'groomer')
        completed = appointments.filter(status='completed')
        revenue_total = completed.aggregate(t=Sum('price'))['t'] or 0

        upcoming = appointments.filter(status='pending').order_by('scheduled_time')[:10]
        in_progress = appointments.filter(status='in_progress').order_by('started_at')
        recent_history = completed.order_by('-finished_at')[:15]

        return Response({
            'totals': {
                'clients': Client.objects.count(),
                'pets': Pet.objects.count(),
                'appointments': appointments.count(),
                'completed': completed.count(),
                'revenue_total': str(revenue_total),
            },
            'upcoming': AppointmentSerializer(upcoming, many=True).data,
            'in_progress': AppointmentSerializer(in_progress, many=True).data,
            'recent_history': AppointmentSerializer(recent_history, many=True).data,
        })
