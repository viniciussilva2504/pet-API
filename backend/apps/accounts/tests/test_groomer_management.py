"""Testes da gestão de groomers (endpoint exclusivo de gestores)."""
import pytest
from django.contrib.auth import get_user_model

from conftest import PASSWORD

User = get_user_model()

pytestmark = pytest.mark.django_db

GROOMERS_URL = '/api/auth/groomers/'


class TestPermissions:
    def test_requires_auth(self, api_client):
        assert api_client.get(GROOMERS_URL).status_code == 401

    def test_groomer_cannot_list(self, groomer_client):
        assert groomer_client.get(GROOMERS_URL).status_code == 403

    def test_groomer_cannot_create(self, groomer_client):
        resp = groomer_client.post(GROOMERS_URL, {
            'username': 'intruso', 'password': PASSWORD,
        })
        assert resp.status_code == 403
        assert not User.objects.filter(username='intruso').exists()


class TestListing:
    def test_manager_lists_only_active_non_staff(self, manager_client, groomer, manager):
        User.objects.create_user(username='inativo', password=PASSWORD, is_active=False)
        resp = manager_client.get(GROOMERS_URL)
        assert resp.status_code == 200
        usernames = [g['username'] for g in resp.data]
        assert groomer.username in usernames
        assert manager.username not in usernames  # staff fica de fora
        assert 'inativo' not in usernames

    def test_manager_gets_detail(self, manager_client, groomer):
        resp = manager_client.get(f'{GROOMERS_URL}{groomer.pk}/')
        assert resp.status_code == 200
        assert resp.data['username'] == groomer.username
        assert resp.data['full_name'] == 'Ana Silva'

    def test_detail_404_for_staff_user(self, manager_client, manager):
        """Um gestor não aparece como groomer."""
        resp = manager_client.get(f'{GROOMERS_URL}{manager.pk}/')
        assert resp.status_code == 404


class TestCreateAndDeactivate:
    def test_manager_creates_groomer(self, manager_client):
        resp = manager_client.post(GROOMERS_URL, {
            'username': 'diana',
            'email': 'diana@example.com',
            'first_name': 'Diana',
            'last_name': 'Lopes',
            'password': PASSWORD,
        })
        assert resp.status_code == 201
        user = User.objects.get(username='diana')
        assert user.check_password(PASSWORD)
        assert not user.is_staff

    def test_create_rejects_weak_password(self, manager_client):
        resp = manager_client.post(GROOMERS_URL, {
            'username': 'diana', 'password': '12345678',
        })
        assert resp.status_code == 400

    def test_manager_deactivates_groomer(self, manager_client, groomer):
        resp = manager_client.patch(f'{GROOMERS_URL}{groomer.pk}/', {'is_active': False})
        assert resp.status_code == 200
        groomer.refresh_from_db()
        assert groomer.is_active is False

    def test_patch_unknown_groomer_404(self, manager_client):
        resp = manager_client.patch(f'{GROOMERS_URL}99999/', {'is_active': False})
        assert resp.status_code == 404
