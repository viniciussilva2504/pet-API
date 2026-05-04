from django.db import models
from django.conf import settings


class Store(models.Model):
    name = models.CharField(max_length=100, verbose_name='Nome da Loja')
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='stores',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Loja'
        verbose_name_plural = 'Lojas'

    def __str__(self):
        return self.name


class Service(models.Model):
    name = models.CharField(max_length=100, verbose_name='Nome do Serviço')
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='services',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Serviço'
        verbose_name_plural = 'Serviços'

    def __str__(self):
        return self.name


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
    notes = models.TextField(blank=True, verbose_name='Observações')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-created_at']
        verbose_name = 'Dia de Trabalho'
        verbose_name_plural = 'Dias de Trabalho'

    def __str__(self):
        return f"{self.date} — {self.store}"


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
