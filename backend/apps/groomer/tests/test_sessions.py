"""Testes de dias de trabalho (WorkSession): criação, isolamento e filtros."""
from datetime import date
from decimal import Decimal

import pytest

from apps.groomer.models import WorkSession

pytestmark = pytest.mark.django_db

SESSIONS_URL = '/api/sessions/'


class TestCreate:
    def test_groomer_creates_session_in_assigned_store(self, groomer_client, store, assignment):
        resp = groomer_client.post(SESSIONS_URL, {'date': '2026-07-10', 'store': store.pk})
        assert resp.status_code == 201
        session = WorkSession.objects.get(pk=resp.data['id'])
        assert session.groomer.username == 'ana'
        assert session.is_complementary is False

    def test_groomer_cannot_use_unassigned_store(self, groomer_client, other_store):
        resp = groomer_client.post(SESSIONS_URL, {'date': '2026-07-10', 'store': other_store.pk})
        assert resp.status_code == 400
        assert 'Não está atribuído' in str(resp.data)

    def test_manager_can_use_any_store(self, manager_client, other_store):
        resp = manager_client.post(SESSIONS_URL, {'date': '2026-07-10', 'store': other_store.pk})
        assert resp.status_code == 201

    def test_complementary_day_flag(self, groomer_client, store, assignment):
        resp = groomer_client.post(SESSIONS_URL, {
            'date': '2026-07-10', 'store': store.pk, 'is_complementary': True,
        })
        assert resp.status_code == 201
        assert WorkSession.objects.get(pk=resp.data['id']).is_complementary is True


class TestIsolation:
    def test_groomer_sees_only_own_sessions(self, other_groomer_client, work_session):
        resp = other_groomer_client.get(SESSIONS_URL)
        assert resp.data['results'] == []

    def test_groomer_cannot_open_others_session(self, other_groomer_client, work_session):
        resp = other_groomer_client.get(f'{SESSIONS_URL}{work_session.pk}/')
        assert resp.status_code == 404

    def test_manager_sees_all_sessions(self, manager_client, work_session):
        resp = manager_client.get(SESSIONS_URL)
        assert len(resp.data['results']) == 1


class TestListAndFilters:
    def test_list_includes_totals(self, groomer_client, work_session, animal):
        resp = groomer_client.get(SESSIONS_URL)
        row = resp.data['results'][0]
        assert row['animal_count'] == 1
        assert Decimal(row['total_value']) == Decimal('15.00')
        assert row['store_name'] == 'Loja Norte'

    def test_detail_includes_animals(self, groomer_client, work_session, animal):
        resp = groomer_client.get(f'{SESSIONS_URL}{work_session.pk}/')
        assert resp.status_code == 200
        assert len(resp.data['animals']) == 1
        assert resp.data['animals'][0]['animal_name'] == 'Rex'
        assert Decimal(resp.data['total_value']) == Decimal('15.00')

    def test_filter_by_date_range(self, groomer_client, groomer, store, assignment):
        WorkSession.objects.create(date=date(2026, 6, 1), store=store, groomer=groomer)
        WorkSession.objects.create(date=date(2026, 7, 15), store=store, groomer=groomer)
        resp = groomer_client.get(SESSIONS_URL, {'start_date': '2026-07-01', 'end_date': '2026-07-31'})
        assert len(resp.data['results']) == 1
        assert resp.data['results'][0]['date'] == '2026-07-15'

    def test_filter_by_store(self, manager_client, work_session, other_store):
        resp = manager_client.get(SESSIONS_URL, {'store': other_store.pk})
        assert resp.data['results'] == []

    def test_invalid_date_filter_returns_400(self, groomer_client, work_session):
        resp = groomer_client.get(SESSIONS_URL, {'start_date': 'nao-e-data'})
        assert resp.status_code == 400


class TestUpdateDelete:
    def test_groomer_updates_own_session(self, groomer_client, work_session):
        resp = groomer_client.patch(f'{SESSIONS_URL}{work_session.pk}/', {'notes': 'Dia calmo'})
        assert resp.status_code == 200
        work_session.refresh_from_db()
        assert work_session.notes == 'Dia calmo'

    def test_groomer_deletes_own_session(self, groomer_client, work_session):
        resp = groomer_client.delete(f'{SESSIONS_URL}{work_session.pk}/')
        assert resp.status_code == 204

    def test_groomer_cannot_delete_others_session(self, other_groomer_client, work_session):
        resp = other_groomer_client.delete(f'{SESSIONS_URL}{work_session.pk}/')
        assert resp.status_code == 404
        assert WorkSession.objects.filter(pk=work_session.pk).exists()
