"""Testes do catálogo de serviços (preço fixo, gerido por gestores)."""
from decimal import Decimal

import pytest

from apps.groomer.models import Service

pytestmark = pytest.mark.django_db

SERVICES_URL = '/api/services/'


class TestListing:
    def test_requires_auth(self, api_client):
        assert api_client.get(SERVICES_URL).status_code == 401

    def test_only_active_services_listed(self, groomer_client, service, inactive_service):
        resp = groomer_client.get(SERVICES_URL)
        names = [s['name'] for s in resp.data['results']]
        assert 'Banho' in names
        assert 'Descontinuado' not in names


class TestManagerCrud:
    def test_groomer_cannot_create(self, groomer_client):
        resp = groomer_client.post(SERVICES_URL, {'name': 'Corte', 'price': '10.00'})
        assert resp.status_code == 403

    def test_manager_creates_service(self, manager_client):
        resp = manager_client.post(SERVICES_URL, {'name': 'Corte de unhas', 'price': '8.50'})
        assert resp.status_code == 201
        svc = Service.objects.get(name='Corte de unhas')
        assert svc.price == Decimal('8.50')
        assert svc.owner is None  # serviços novos são globais

    def test_manager_updates_price(self, manager_client, service):
        resp = manager_client.patch(f'{SERVICES_URL}{service.pk}/', {'price': '17.00'})
        assert resp.status_code == 200
        service.refresh_from_db()
        assert service.price == Decimal('17.00')

    def test_manager_deactivates_service(self, manager_client, service):
        resp = manager_client.patch(f'{SERVICES_URL}{service.pk}/', {'is_active': False})
        assert resp.status_code == 200
        service.refresh_from_db()
        assert service.is_active is False

    def test_manager_deletes_unused_service(self, manager_client, service):
        resp = manager_client.delete(f'{SERVICES_URL}{service.pk}/')
        assert resp.status_code == 204

    def test_delete_service_in_use_returns_4xx(self, manager_client, service, animal):
        resp = manager_client.delete(f'{SERVICES_URL}{service.pk}/')
        assert 400 <= resp.status_code < 500
