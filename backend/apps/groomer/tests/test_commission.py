"""Testes de comissão: configuração global e cálculo em sessões/matrix/export."""
from datetime import date
from decimal import Decimal

import pytest

from apps.groomer.models import AnimalEntry, AnimalService, CommissionSettings, WorkSession

pytestmark = pytest.mark.django_db

SETTINGS_URL = '/api/commission-settings/'
SESSIONS_URL = '/api/sessions/'
MATRIX_URL = '/api/matrix/'


class TestCommissionSettings:
    def test_default_rates(self, groomer_client):
        resp = groomer_client.get(SETTINGS_URL)
        assert resp.status_code == 200
        assert Decimal(resp.data['normal_rate']) == Decimal('0.00')
        assert Decimal(resp.data['complementary_rate']) == Decimal('40.00')

    def test_requires_auth(self, api_client):
        assert api_client.get(SETTINGS_URL).status_code == 401

    def test_manager_updates_rates(self, manager_client):
        resp = manager_client.patch(SETTINGS_URL, {'normal_rate': '20.00'})
        assert resp.status_code == 200
        assert Decimal(resp.data['normal_rate']) == Decimal('20.00')
        assert CommissionSettings.get_solo().normal_rate == Decimal('20.00')

    def test_groomer_cannot_update_rates(self, groomer_client):
        resp = groomer_client.patch(SETTINGS_URL, {'normal_rate': '99.00'})
        assert resp.status_code == 403
        assert CommissionSettings.get_solo().normal_rate == Decimal('0.00')

    def test_settings_are_singleton(self, manager_client):
        manager_client.patch(SETTINGS_URL, {'normal_rate': '15.00'})
        manager_client.patch(SETTINGS_URL, {'complementary_rate': '45.00'})
        assert CommissionSettings.objects.count() == 1
        obj = CommissionSettings.get_solo()
        assert obj.normal_rate == Decimal('15.00')
        assert obj.complementary_rate == Decimal('45.00')


class TestSessionCommissionFields:
    def test_normal_day_uses_normal_rate(self, manager_client, groomer_client, work_session, animal):
        manager_client.patch(SETTINGS_URL, {'normal_rate': '20.00'})
        resp = groomer_client.get(f'{SESSIONS_URL}{work_session.pk}/')
        assert resp.status_code == 200
        assert resp.data['commission_rate'] == '20.00'
        # animal fixture = Banho a 15.00 €; 20% => 3.00
        assert Decimal(resp.data['commission_value']) == Decimal('3.00')

    def test_complementary_day_uses_complementary_rate(self, groomer_client, store, groomer, assignment, service):
        session = WorkSession.objects.create(
            date=date(2026, 7, 4), store=store, groomer=groomer, is_complementary=True,
        )
        entry = AnimalEntry.objects.create(work_session=session, animal_name='Nina', animal_type='cat')
        AnimalService.objects.create(animal_entry=entry, service=service, price=service.price)

        resp = groomer_client.get(f'{SESSIONS_URL}{session.pk}/')
        assert resp.data['commission_rate'] == '40.00'
        # 15.00 € * 40% = 6.00
        assert Decimal(resp.data['commission_value']) == Decimal('6.00')

    def test_commission_fields_in_list(self, groomer_client, work_session, animal):
        resp = groomer_client.get(SESSIONS_URL)
        row = resp.data['results'][0]
        assert 'commission_rate' in row
        assert 'commission_value' in row


class TestMatrixCommission:
    def test_matrix_includes_commission_totals(self, manager_client, work_session, animal, groomer):
        manager_client.patch(SETTINGS_URL, {'normal_rate': '20.00'})
        resp = manager_client.get(MATRIX_URL)
        assert resp.status_code == 200
        assert resp.data['commission_rates']['normal_rate'] == '20.00'
        assert Decimal(resp.data['summary']['total_commission']) == Decimal('3.00')
        row = resp.data['groomers'][0]
        assert Decimal(row['total_commission']) == Decimal('3.00')
        session_row = row['sessions'][0]
        assert session_row['commission_rate'] == '20.00'
        assert Decimal(session_row['commission_value']) == Decimal('3.00')
