"""Testes da matriz do gestor e analytics de serviços."""
from datetime import date
from decimal import Decimal

import pytest

from apps.groomer.models import AnimalEntry, AnimalService, WorkSession

pytestmark = pytest.mark.django_db

MATRIX_URL = '/api/matrix/'
ANALYTICS_URL = '/api/analytics/services/'


class TestPermissions:
    @pytest.mark.parametrize('url', [MATRIX_URL, ANALYTICS_URL])
    def test_requires_auth(self, api_client, url):
        assert api_client.get(url).status_code == 401

    @pytest.mark.parametrize('url', [MATRIX_URL, ANALYTICS_URL])
    def test_groomer_forbidden(self, groomer_client, url):
        assert groomer_client.get(url).status_code == 403


class TestMatrix:
    def test_aggregates_per_groomer(self, manager_client, work_session, animal, groomer):
        resp = manager_client.get(MATRIX_URL)
        assert resp.status_code == 200
        summary = resp.data['summary']
        assert summary['groomers_count'] == 1
        assert summary['sessions_count'] == 1
        assert summary['animals_count'] == 1
        assert Decimal(summary['total_value']) == Decimal('15.00')
        row = resp.data['groomers'][0]
        assert row['username'] == 'ana'
        assert row['full_name'] == 'Ana Silva'
        assert Decimal(row['total_value']) == Decimal('15.00')
        assert len(row['sessions']) == 1
        assert row['sessions'][0]['store_name'] == 'Loja Norte'

    def test_date_filter_excludes_out_of_range(self, manager_client, work_session, animal):
        resp = manager_client.get(MATRIX_URL, {'start_date': '2026-08-01'})
        assert resp.data['summary']['sessions_count'] == 0
        assert resp.data['groomers'] == []

    def test_session_without_animals_counts_zero(self, manager_client, groomer, store, assignment):
        WorkSession.objects.create(date=date(2026, 7, 2), store=store, groomer=groomer)
        resp = manager_client.get(MATRIX_URL)
        row = resp.data['groomers'][0]
        assert row['animals_count'] == 0
        assert row['total_value'] == '0'


class TestServiceAnalytics:
    @pytest.fixture
    def dataset(self, groomer, other_groomer, store, service, other_service):
        """Ana: 2x Banho; Bruno: 1x Banho + 1x Tosquia."""
        s1 = WorkSession.objects.create(date=date(2026, 7, 1), store=store, groomer=groomer)
        s2 = WorkSession.objects.create(date=date(2026, 7, 5), store=store, groomer=other_groomer)
        for session, services in ((s1, [service, service]), (s2, [service, other_service])):
            entry = AnimalEntry.objects.create(
                work_session=session, animal_name='Pet', animal_type='dog',
            )
            for svc in services:
                AnimalService.objects.create(animal_entry=entry, service=svc, price=svc.price)

    def test_service_summary(self, manager_client, dataset):
        resp = manager_client.get(ANALYTICS_URL)
        assert resp.status_code == 200
        by_name = {s['service_name']: s for s in resp.data['services']}
        assert by_name['Banho']['count'] == 3
        assert Decimal(by_name['Banho']['total_value']) == Decimal('45.00')
        assert by_name['Tosquia']['count'] == 1

    def test_groomer_breakdown(self, manager_client, dataset):
        resp = manager_client.get(ANALYTICS_URL, {'service': 'banho'})
        groomers = {g['username']: g for g in resp.data['groomers']}
        assert groomers['ana']['count'] == 2
        assert groomers['bruno']['count'] == 1
        # o filtro por nome não deve trazer outros serviços
        assert all(g['service_name'] == 'Banho' for g in resp.data['groomers'])

    def test_date_filter(self, manager_client, dataset):
        resp = manager_client.get(ANALYTICS_URL, {'start_date': '2026-07-04'})
        by_name = {s['service_name']: s for s in resp.data['services']}
        assert by_name['Banho']['count'] == 1  # só a sessão do Bruno
