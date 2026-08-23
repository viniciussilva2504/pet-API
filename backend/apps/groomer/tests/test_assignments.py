"""Testes de atribuição de lojas a groomers."""
import pytest

from apps.groomer.models import GroomerStoreAssignment, Store

pytestmark = pytest.mark.django_db

ASSIGNMENTS_URL = '/api/assignments/'
ADD_STORE_URL = '/api/assignments/add-store/'


class TestVisibility:
    def test_groomer_sees_only_own_assignments(
        self, groomer_client, assignment, other_groomer, other_store
    ):
        GroomerStoreAssignment.objects.create(groomer=other_groomer, store=other_store)
        resp = groomer_client.get(ASSIGNMENTS_URL)
        rows = resp.data['results']
        assert len(rows) == 1
        assert rows[0]['groomer_username'] == 'ana'

    def test_manager_sees_all_and_filters_by_groomer(
        self, manager_client, assignment, other_groomer, other_store
    ):
        GroomerStoreAssignment.objects.create(groomer=other_groomer, store=other_store)
        resp = manager_client.get(ASSIGNMENTS_URL)
        assert len(resp.data['results']) == 2
        resp = manager_client.get(ASSIGNMENTS_URL, {'groomer': other_groomer.pk})
        rows = resp.data['results']
        assert len(rows) == 1
        assert rows[0]['groomer_username'] == 'bruno'


class TestCreate:
    def test_groomer_cannot_assign_via_post(self, groomer_client, groomer, other_store):
        resp = groomer_client.post(ASSIGNMENTS_URL, {
            'groomer': groomer.pk, 'store': other_store.pk,
        })
        assert resp.status_code == 403

    def test_manager_assigns_store(self, manager_client, groomer, store):
        resp = manager_client.post(ASSIGNMENTS_URL, {
            'groomer': groomer.pk, 'store': store.pk,
        })
        assert resp.status_code == 201
        assert GroomerStoreAssignment.objects.filter(groomer=groomer, store=store).exists()


class TestAddStore:
    def test_groomer_self_registers_store(self, groomer_client, groomer):
        resp = groomer_client.post(ADD_STORE_URL, {'name': 'Loja Nova'})
        assert resp.status_code == 201
        store = Store.objects.get(name='Loja Nova')
        assert GroomerStoreAssignment.objects.filter(groomer=groomer, store=store).exists()

    def test_add_store_reuses_existing_store(self, groomer_client, store):
        resp = groomer_client.post(ADD_STORE_URL, {'name': 'Loja Norte'})
        assert resp.status_code == 201
        assert Store.objects.filter(name='Loja Norte').count() == 1

    def test_add_store_duplicate_assignment_400(self, groomer_client, assignment):
        resp = groomer_client.post(ADD_STORE_URL, {'name': 'Loja Norte'})
        assert resp.status_code == 400

    def test_add_store_empty_name_400(self, groomer_client):
        resp = groomer_client.post(ADD_STORE_URL, {'name': '   '})
        assert resp.status_code == 400


class TestDelete:
    def test_groomer_removes_own_assignment(self, groomer_client, assignment):
        resp = groomer_client.delete(f'{ASSIGNMENTS_URL}{assignment.pk}/')
        assert resp.status_code == 204

    def test_groomer_cannot_remove_others_assignment(
        self, other_groomer_client, assignment
    ):
        """A queryset filtra por groomer, portanto o registo nem é visível → 404."""
        resp = other_groomer_client.delete(f'{ASSIGNMENTS_URL}{assignment.pk}/')
        assert resp.status_code == 404
        assert GroomerStoreAssignment.objects.filter(pk=assignment.pk).exists()

    def test_manager_removes_any_assignment(self, manager_client, assignment):
        resp = manager_client.delete(f'{ASSIGNMENTS_URL}{assignment.pk}/')
        assert resp.status_code == 204
