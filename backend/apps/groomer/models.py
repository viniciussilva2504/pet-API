from decimal import Decimal

from django.db import models
from django.conf import settings


class Store(models.Model):
    name = models.CharField(max_length=100, verbose_name='Nome da Loja')
    # owner kept nullable for backward compat; new stores are system-wide (owner=NULL)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='stores',
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Loja'
        verbose_name_plural = 'Lojas'

    def __str__(self):
        return self.name


class Service(models.Model):
    """System-wide service catalog managed by managers. Price is fixed."""
    name = models.CharField(max_length=100, verbose_name='Nome do Serviço')
    price = models.DecimalField(
        max_digits=8, decimal_places=2, default=0,
        verbose_name='Valor (€)',
    )
    is_active = models.BooleanField(default=True, verbose_name='Activo')
    # owner kept nullable for backward compat; new services are system-wide
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='services',
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Serviço'
        verbose_name_plural = 'Serviços'

    def __str__(self):
        return f'{self.name} ({self.price} €)'


class WorkSession(models.Model):
    date = models.DateField(verbose_name='Data')
    store = models.ForeignKey(
        Store,
        on_delete=models.PROTECT,
        related_name='work_sessions',
        verbose_name='Loja',
    )
    groomer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='work_sessions',
    )
    is_complementary = models.BooleanField(
        default=False,
        verbose_name='Dia Complementar',
        help_text='Feriado ou dia extra — groomer recebe 40% do faturamento',
    )
    notes = models.TextField(blank=True, verbose_name='Observações')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-created_at']
        verbose_name = 'Dia de Trabalho'
        verbose_name_plural = 'Dias de Trabalho'

    def __str__(self):
        return f"{self.date} — {self.store}"


class GroomerStoreAssignment(models.Model):
    """Manager assigns specific stores to each groomer."""
    groomer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='store_assignments',
    )
    store = models.ForeignKey(
        Store,
        on_delete=models.CASCADE,
        related_name='groomer_assignments',
    )
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['groomer', 'store']]
        ordering = ['groomer__username', 'store__name']
        verbose_name = 'Loja do Groomer'
        verbose_name_plural = 'Lojas dos Groomers'

    def __str__(self):
        return f"{self.groomer.username} → {self.store.name}"


class AnimalEntry(models.Model):
    ANIMAL_TYPES = [
        ('dog', 'Cão'),
        ('cat', 'Gato'),
    ]

    work_session = models.ForeignKey(
        WorkSession,
        on_delete=models.CASCADE,
        related_name='animals',
    )
    animal_name = models.CharField(max_length=100, verbose_name='Nome do Animal')
    animal_type = models.CharField(
        max_length=5,
        choices=ANIMAL_TYPES,
        default='dog',
        verbose_name='Tipo',
    )
    breed = models.CharField(max_length=100, blank=True, verbose_name='Raça')
    notes = models.TextField(blank=True, verbose_name='Observações')

    class Meta:
        ordering = ['id']
        verbose_name = 'Animal'
        verbose_name_plural = 'Animais'

    def __str__(self):
        return f"{self.animal_name} ({self.breed or self.animal_type})"


class CommissionSettings(models.Model):
    """Global, manager-editable commission percentages. Singleton (pk=1)."""
    normal_rate = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('0.00'),
        verbose_name='Comissão em Dia Normal (%)',
        help_text='Percentagem do faturamento do dia paga ao groomer em dias normais.',
    )
    complementary_rate = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('40.00'),
        verbose_name='Comissão em Dia Complementar (%)',
        help_text='Percentagem do faturamento do dia paga ao groomer em feriados/dias extra.',
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Configuração de Comissão'
        verbose_name_plural = 'Configuração de Comissão'

    def __str__(self):
        return f'Normal: {self.normal_rate}% · Complementar: {self.complementary_rate}%'

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def rate_for(self, is_complementary):
        return self.complementary_rate if is_complementary else self.normal_rate

    def commission_for(self, total_value, is_complementary):
        rate = self.rate_for(is_complementary)
        return (Decimal(total_value) * rate / Decimal('100')).quantize(Decimal('0.01'))


class AnimalService(models.Model):
    animal_entry = models.ForeignKey(
        AnimalEntry,
        on_delete=models.CASCADE,
        related_name='animal_services',
    )
    service = models.ForeignKey(
        Service,
        on_delete=models.PROTECT,
        related_name='animal_services',
    )
    price = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name='Valor (€)',
    )

    class Meta:
        ordering = ['id']
        verbose_name = 'Serviço do Animal'
        verbose_name_plural = 'Serviços do Animal'

    def __str__(self):
        return f"{self.animal_entry} — {self.service}"
