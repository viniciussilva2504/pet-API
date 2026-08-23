"""Testes de registo, login JWT e endpoint /me."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

from conftest import PASSWORD

User = get_user_model()

pytestmark = pytest.mark.django_db

REGISTER_URL = '/api/auth/register/'
TOKEN_URL = '/api/auth/token/'
REFRESH_URL = '/api/auth/token/refresh/'
ME_URL = '/api/auth/me/'


class TestRegister:
    def _payload(self, **overrides):
        data = {
            'username': 'novo_groomer',
            'email': 'novo@example.com',
            'first_name': 'Novo',
            'last_name': 'Groomer',
            'password': PASSWORD,
            'password2': PASSWORD,
        }
        data.update(overrides)
        return data

    def test_register_success(self, api_client):
        resp = api_client.post(REGISTER_URL, self._payload())
        assert resp.status_code == 201
        user = User.objects.get(username='novo_groomer')
        assert user.check_password(PASSWORD)
        assert not user.is_staff

    def test_register_password_not_returned(self, api_client):
        resp = api_client.post(REGISTER_URL, self._payload())
        assert 'password' not in resp.data
        assert 'password2' not in resp.data

    def test_register_password_mismatch(self, api_client):
        resp = api_client.post(REGISTER_URL, self._payload(password2='Outra-senha-123'))
        assert resp.status_code == 400
        assert not User.objects.filter(username='novo_groomer').exists()

    def test_register_weak_password(self, api_client):
        resp = api_client.post(REGISTER_URL, self._payload(password='123', password2='123'))
        assert resp.status_code == 400

    def test_register_duplicate_username(self, api_client, groomer):
        resp = api_client.post(REGISTER_URL, self._payload(username=groomer.username))
        assert resp.status_code == 400


class TestJWT:
    def test_token_obtain(self, api_client, groomer):
        resp = api_client.post(TOKEN_URL, {'username': groomer.username, 'password': PASSWORD})
        assert resp.status_code == 200
        assert 'access' in resp.data
        assert 'refresh' in resp.data

    def test_token_wrong_password(self, api_client, groomer):
        resp = api_client.post(TOKEN_URL, {'username': groomer.username, 'password': 'errada'})
        assert resp.status_code == 401

    def test_token_refresh(self, api_client, groomer):
        tokens = api_client.post(
            TOKEN_URL, {'username': groomer.username, 'password': PASSWORD}
        ).data
        resp = api_client.post(REFRESH_URL, {'refresh': tokens['refresh']})
        assert resp.status_code == 200
        assert 'access' in resp.data

    def test_access_token_authenticates(self, api_client, groomer):
        tokens = api_client.post(
            TOKEN_URL, {'username': groomer.username, 'password': PASSWORD}
        ).data
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        resp = api_client.get(ME_URL)
        assert resp.status_code == 200
        assert resp.data['username'] == groomer.username


class TestMe:
    def test_me_requires_auth(self, api_client):
        assert api_client.get(ME_URL).status_code == 401

    def test_me_returns_profile(self, groomer_client, groomer):
        resp = groomer_client.get(ME_URL)
        assert resp.status_code == 200
        assert resp.data['username'] == 'ana'
        assert resp.data['email'] == 'ana@example.com'

    def test_me_patch_updates_name(self, groomer_client, groomer):
        resp = groomer_client.patch(ME_URL, {'first_name': 'Mariana'})
        assert resp.status_code == 200
        groomer.refresh_from_db()
        assert groomer.first_name == 'Mariana'

    def test_me_includes_is_staff(self, manager_client):
        resp = manager_client.get(ME_URL)
        assert 'is_staff' in resp.data
        assert resp.data['is_staff'] is True
