from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.groomer.models import Store


class Client(models.Model):
    """Tutor/cliente — cadastro central, partilhado por todos os groomers."""
    name = models.CharField(max_length=150, verbose_name='Nome')
    phone = models.CharField(max_length=30, verbose_name='Telefone')
    email = models.EmailField(blank=True, verbose_name='E-mail')
    notes = models.TextField(blank=True, verbose_name='Observações')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='groomingtime_clients',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Cliente'
        verbose_name_plural = 'Clientes'

    def __str__(self):
        return self.name


class Pet(models.Model):
    ANIMAL_TYPES = [
        ('dog', 'Cão'),
        ('cat', 'Gato'),
    ]

    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='pets')
    name = models.CharField(max_length=100, verbose_name='Nome')
    animal_type = models.CharField(max_length=5, choices=ANIMAL_TYPES, default='dog', verbose_name='Tipo')
    breed = models.CharField(max_length=100, blank=True, verbose_name='Raça')
    birth_date = models.DateField(null=True, blank=True, verbose_name='Data de Nascimento')
    notes = models.TextField(blank=True, verbose_name='Observações')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Pet'
        verbose_name_plural = 'Pets'

    def __str__(self):
        return f'{self.name} ({self.client.name})'


class Appointment(models.Model):
    """Um atendimento agendado/realizado — controlo em tempo real + historiografia."""
    STATUS_CHOICES = [
        ('pending', 'Pendente'),
        ('in_progress', 'Em Atendimento'),
        ('completed', 'Concluído'),
        ('cancelled', 'Cancelado'),
    ]
    STEP_CHOICES = [
        ('waiting', 'Aguardando'),
        ('preparation', 'Preparo'),
        ('bath', 'Banho'),
        ('drying', 'Secagem'),
        ('brushing', 'Escovagem'),
        ('cutting', 'Tosquia'),
        ('finishing', 'Finalização'),
        ('completed', 'Concluído'),
    ]

    pet = models.ForeignKey(Pet, on_delete=models.CASCADE, related_name='appointments')
    store = models.ForeignKey(
        Store, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='groomingtime_appointments', verbose_name='Loja',
    )
    groomer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='groomingtime_appointments', verbose_name='Groomer',
    )
    scheduled_time = models.DateTimeField(verbose_name='Horário Agendado')
    estimated_duration = models.PositiveIntegerField(default=60, verbose_name='Duração Estimada (min)')
    price = models.DecimalField(max_digits=8, decimal_places=2, default=0, verbose_name='Valor (€)')
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='pending')
    current_step = models.CharField(max_length=12, choices=STEP_CHOICES, default='waiting')
    started_at = models.DateTimeField(null=True, blank=True)
    estimated_end_time = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    notification_sent = models.BooleanField(default=False)
    notes = models.TextField(blank=True, verbose_name='Observações')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-scheduled_time']
        verbose_name = 'Atendimento'
        verbose_name_plural = 'Atendimentos'

    def __str__(self):
        return f'{self.pet.name} — {self.scheduled_time:%d/%m/%Y %H:%M}'

    def start(self, estimated_minutes=None):
        now = timezone.now()
        duration = estimated_minutes or self.estimated_duration
        self.estimated_duration = duration
        self.status = 'in_progress'
        self.current_step = 'preparation'
        self.started_at = now
        self.estimated_end_time = now + timezone.timedelta(minutes=duration)
        self.notification_sent = False
        self.save()

    def finish(self):
        self.status = 'completed'
        self.current_step = 'completed'
        self.finished_at = timezone.now()
        self.save()


class Message(models.Model):
    """Registo de mensageria com o cliente (WhatsApp/SMS/telefone/etc.), dentro do sistema."""
    CHANNEL_CHOICES = [
        ('whatsapp', 'WhatsApp'),
        ('sms', 'SMS'),
        ('phone', 'Telefone'),
        ('email', 'E-mail'),
        ('in_person', 'Presencial'),
        ('other', 'Outro'),
    ]
    DIRECTION_CHOICES = [
        ('outbound', 'Enviada'),
        ('inbound', 'Recebida'),
    ]

    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='messages')
    appointment = models.ForeignKey(
        Appointment, on_delete=models.SET_NULL, null=True, blank=True, related_name='messages',
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='groomingtime_messages',
    )
    channel = models.CharField(max_length=10, choices=CHANNEL_CHOICES, default='whatsapp')
    direction = models.CharField(max_length=8, choices=DIRECTION_CHOICES, default='outbound')
    body = models.TextField(verbose_name='Mensagem')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Mensagem'
        verbose_name_plural = 'Mensagens'

    def __str__(self):
        return f'{self.client.name} — {self.created_at:%d/%m %H:%M}'
