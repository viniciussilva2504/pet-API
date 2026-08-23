"""Testes de lojas: visibilidade por atribuição e permissões de gestor."""
import pytest

from apps.groomer.models import Store

pytestmark = pytest.mark.django_db

STORES_URL = '/api/stores/'


class TestVisibility:
    def test_requires_auth(self, api_client):
        assert api_client.get(STORES_URL).status_code == 401

    def test_groomer_sees_only_assigned_stores(self, groomer_client, store, other_store, assignment):
        resp = groomer_client.get(STORES_URL)
        assert resp.status_code == 200
        names = [s['name'] for s in resp.data['results']]
        assert names == ['Loja Norte']

    def test_manager_sees_all_stores(self, manager_client, store, other_store):
        resp = manager_client.get(STORES_URL)
        names = [s['name'] for s in resp.data['results']]
        assert names == ['Loja Norte', 'Loja Sul']


class TestManagerCrud:
    def test_groomer_cannot_create(self, groomer_client):
        resp = groomer_client.post(STORES_URL, {'name': 'Loja Pirata'})
        assert resp.status_code == 403
        assert not Store.objects.filter(name='Loja Pirata').exists()

    def test_manager_creates_store(self, manager_client):
        resp = manager_client.post(STORES_URL, {'name': 'Loja Centro'})
        assert resp.status_code == 201
        assert Store.objects.filter(name='Loja Centro').exists()

    def test_manager_renames_store(self, manager_client, store):
        resp = manager_client.patch(f'{STORES_URL}{store.pk}/', {'name': 'Loja Norte 2'})
        assert resp.status_code == 200
        store.refresh_from_db()
        assert store.name == 'Loja Norte 2'

    def test_manager_deletes_empty_store(self, manager_client, store):
        resp = manager_client.delete(f'{STORES_URL}{store.pk}/')
        assert resp.status_code == 204
        assert not Store.objects.filter(pk=store.pk).exists()

    def test_delete_store_with_sessions_returns_4xx(self, manager_client, store, work_session):
        resp = manager_client.delete(f'{STORES_URL}{store.pk}/')
        assert 400 <= resp.status_code < 500
