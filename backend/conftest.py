"""Fixtures partilhadas por toda a suite de testes."""
from datetime import date
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.groomer.models import (
    AnimalEntry,
    AnimalService,
    GroomerStoreAssignment,
    Service,
    Store,
    WorkSession,
)

User = get_user_model()

PASSWORD = 'S3nh@forte-2026'


@pytest.fixture(autouse=True)
def fast_password_hasher(settings):
    """PBKDF2 é lento de propósito; nos testes usamos MD5 para velocidade."""
    settings.PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']


# ---------------------------------------------------------------- utilizadores

@pytest.fixture
def groomer(db):
    return User.objects.create_user(
        username='ana', password=PASSWORD,
        first_name='Ana', last_name='Silva', email='ana@example.com',
    )


@pytest.fixture
def other_groomer(db):
    return User.objects.create_user(
        username='bruno', password=PASSWORD,
        first_name='Bruno', last_name='Costa', email='bruno@example.com',
    )


@pytest.fixture
def manager(db):
    return User.objects.create_user(
        username='gestor', password=PASSWORD,
        first_name='Carla', last_name='Gestora', is_staff=True,
    )


# -------------------------------------------------------------------- clientes

@pytest.fixture
def api_client():
    """Cliente anónimo (sem autenticação)."""
    return APIClient()


@pytest.fixture
def groomer_client(groomer):
    client = APIClient()
    client.force_authenticate(groomer)
    return client


@pytest.fixture
def other_groomer_client(other_groomer):
    client = APIClient()
    client.force_authenticate(other_groomer)
    return client


@pytest.fixture
def manager_client(manager):
    client = APIClient()
    client.force_authenticate(manager)
    return client


# ----------------------------------------------------------------------- dados

@pytest.fixture
def store(db):
    return Store.objects.create(name='Loja Norte')


@pytest.fixture
def other_store(db):
    return Store.objects.create(name='Loja Sul')


@pytest.fixture
def service(db):
    return Service.objects.create(name='Banho', price=Decimal('15.00'))


@pytest.fixture
def other_service(db):
    return Service.objects.create(name='Tosquia', price=Decimal('25.00'))


@pytest.fixture
def inactive_service(db):
    return Service.objects.create(name='Descontinuado', price=Decimal('5.00'), is_active=False)


@pytest.fixture
def assignment(groomer, store):
    return GroomerStoreAssignment.objects.create(groomer=groomer, store=store)


@pytest.fixture
def work_session(groomer, store, assignment):
    return WorkSession.objects.create(date=date(2026, 7, 1), store=store, groomer=groomer)


@pytest.fixture
def animal(work_session, service):
    """Animal com um serviço (Banho, 15 €) associado à sessão da Ana."""
    entry = AnimalEntry.objects.create(
        work_session=work_session,
        animal_name='Rex', animal_type='dog', breed='Labrador Retriever',
    )
    AnimalService.objects.create(animal_entry=entry, service=service, price=service.price)
    return entry
