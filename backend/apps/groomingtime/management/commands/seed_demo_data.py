"""Seeds a small, idempotent demo dataset — used to regenerate the README
screenshots/GIF (see docs/screenshots/README.md) and handy for manual
exploration of the app. Safe to run repeatedly (uses get_or_create /
update_or_create throughout).

    python manage.py seed_demo_data
"""
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.groomer.models import (
    AnimalEntry, AnimalService, GroomerStoreAssignment, Service, Store, WorkSession,
)
from apps.groomingtime.models import Appointment, Client, Message, Pet

User = get_user_model()
DEMO_PASSWORD = 'Demo12345!'


class Command(BaseCommand):
    help = 'Seeds demo accounts, stores, services, work sessions and GroomingTime data.'

    def handle(self, *args, **options):
        manager = self._user('demo_manager', is_staff=True, first_name='Carla', last_name='Gestora')
        groomer = self._user('demo_groomer', is_staff=False, first_name='Ana', last_name='Silva')

        store, _ = Store.objects.get_or_create(name='Loja Centro')
        Store.objects.get_or_create(name='Loja Norte')
        GroomerStoreAssignment.objects.get_or_create(groomer=groomer, store=store)

        svc_banho, _ = Service.objects.get_or_create(name='Banho', defaults={'price': Decimal('15.00')})
        Service.objects.get_or_create(name='Tosquia', defaults={'price': Decimal('25.00')})
        svc_completo, _ = Service.objects.get_or_create(name='Banho + Tosquia', defaults={'price': Decimal('35.00')})

        animals = [
            ('Rex', 'dog', 'Golden Retriever'), ('Bella', 'dog', 'Poodle'), ('Max', 'dog', 'Labrador'),
            ('Luna', 'cat', 'Siames'), ('Thor', 'dog', 'Yorkshire Terrier'),
        ]
        today = date.today()
        for i in range(5):
            d = today - timedelta(days=i)
            ws, created = WorkSession.objects.get_or_create(date=d, store=store, groomer=groomer)
            if created:
                name, atype, breed = animals[i % len(animals)]
                entry = AnimalEntry.objects.create(work_session=ws, animal_name=name, animal_type=atype, breed=breed)
                AnimalService.objects.create(animal_entry=entry, service=svc_completo, price=svc_completo.price)

        clients_data = [
            ('Joao Silva', '+351 912 345 678', 'joao.silva@email.com', 'Rex', 'dog', 'Golden Retriever'),
            ('Maria Santos', '+351 923 456 789', 'maria.santos@email.com', 'Bella', 'dog', 'Poodle'),
            ('Pedro Costa', '+351 934 567 890', '', 'Max', 'dog', 'Labrador Retriever'),
        ]
        pets = []
        for name, phone, email, pname, ptype, breed in clients_data:
            c, _ = Client.objects.update_or_create(
                name=name, defaults={'phone': phone, 'email': email, 'created_by': manager},
            )
            pet, _ = Pet.objects.get_or_create(client=c, name=pname, defaults={'animal_type': ptype, 'breed': breed})
            pets.append(pet)
        rex, bella, max_pet = pets

        now = timezone.now()
        for offset, (pet, price) in enumerate([(rex, '35.00'), (bella, '45.00'), (max_pet, '30.00')]):
            appt, _ = Appointment.objects.get_or_create(
                pet=pet, store=store, groomer=groomer,
                scheduled_time=now - timedelta(days=offset + 1, hours=2),
                defaults={'estimated_duration': 60, 'price': Decimal(price)},
            )
            if appt.status == 'pending':
                appt.start(estimated_minutes=60)
                appt.finish()

        # Histórico mais longo (últimos ~5 meses) — para o gráfico mensal da
        # aba "Dados de Atendimento" do GroomingTime ter vários meses para mostrar.
        monthly_seed = [
            (5, rex, '35.00'), (5, bella, '40.00'),
            (4, max_pet, '30.00'), (4, rex, '35.00'), (4, bella, '45.00'),
            (3, bella, '45.00'), (3, max_pet, '30.00'),
            (2, rex, '35.00'), (2, rex, '35.00'), (2, bella, '40.00'),
            (1, max_pet, '30.00'), (1, bella, '45.00'), (1, rex, '35.00'),
        ]
        for months_ago, pet, price in monthly_seed:
            scheduled = now - timedelta(days=months_ago * 30, hours=3)
            appt, _ = Appointment.objects.get_or_create(
                pet=pet, store=store, groomer=groomer, scheduled_time=scheduled,
                defaults={'estimated_duration': 60, 'price': Decimal(price)},
            )
            if appt.status == 'pending':
                appt.start(estimated_minutes=60)
                appt.finish()
                appt.finished_at = scheduled
                appt.save(update_fields=['finished_at'])

        in_progress, _ = Appointment.objects.get_or_create(
            pet=bella, store=store, groomer=groomer,
            scheduled_time=now - timedelta(minutes=20),
            defaults={'estimated_duration': 90, 'price': Decimal('45.00')},
        )
        if in_progress.status == 'pending':
            in_progress.start(estimated_minutes=90)
            in_progress.current_step = 'bath'
            in_progress.save()

        for i, (pet, price) in enumerate([(max_pet, '30.00'), (rex, '35.00')]):
            Appointment.objects.get_or_create(
                pet=pet, store=store, groomer=groomer,
                scheduled_time=now + timedelta(hours=i + 1),
                defaults={'estimated_duration': 60, 'price': Decimal(price)},
            )

        client_joao = Client.objects.get(name='Joao Silva')
        if not Message.objects.filter(client=client_joao).exists():
            Message.objects.create(
                client=client_joao, sender=manager, channel='whatsapp', direction='outbound',
                body='Ola! O Rex esta agendado para amanha as 15h. Ate ja!',
            )
            Message.objects.create(
                client=client_joao, sender=None, channel='whatsapp', direction='inbound',
                body='Perfeito, obrigado! Vou levar um pouco mais cedo.',
            )
            Message.objects.create(
                client=client_joao, sender=manager, channel='whatsapp', direction='outbound',
                body='Ola! O Rex esta quase pronto(a). Faltam aproximadamente 5 minutos.',
            )

        self.stdout.write(self.style.SUCCESS('Demo data ready.'))
        self.stdout.write(f'  Manager: demo_manager / {DEMO_PASSWORD}')
        self.stdout.write(f'  Groomer: demo_groomer / {DEMO_PASSWORD}')

    @staticmethod
    def _user(username, is_staff, first_name, last_name):
        user, _ = User.objects.update_or_create(
            username=username,
            defaults=dict(is_staff=is_staff, first_name=first_name, last_name=last_name),
        )
        user.set_password(DEMO_PASSWORD)
        user.save()
        return user
