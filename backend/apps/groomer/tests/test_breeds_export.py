"""Testes do proxy de raças (APIs externas mockadas) e exportação XLSX."""
from io import BytesIO
from unittest.mock import Mock, patch

import pytest
import requests as requests_lib
from django.core.cache import cache
from openpyxl import load_workbook

pytestmark = pytest.mark.django_db

BREEDS_URL = '/api/breeds/'
EXPORT_URL = '/api/sessions/export/'


@pytest.fixture(autouse=True)
def clear_cache():
    """A view de raças usa cache local — limpar entre testes."""
    cache.clear()
    yield
    cache.clear()


def _mock_response(payload):
    resp = Mock()
    resp.json.return_value = payload
    resp.raise_for_status.return_value = None
    return resp


class TestBreeds:
    BREEDS = [{'id': 1, 'name': 'Labrador Retriever'}, {'id': 2, 'name': 'Poodle'}]

    def test_requires_auth(self, api_client):
        assert api_client.get(BREEDS_URL).status_code == 401

    @patch('apps.groomer.views.requests.get')
    def test_returns_simplified_breed_list(self, mock_get, groomer_client):
        mock_get.return_value = _mock_response(self.BREEDS)
        resp = groomer_client.get(BREEDS_URL, {'type': 'dog'})
        assert resp.status_code == 200
        assert resp.data == self.BREEDS
        assert 'thedogapi' in mock_get.call_args.args[0]

    @patch('apps.groomer.views.requests.get')
    def test_cat_type_uses_cat_api(self, mock_get, groomer_client):
        mock_get.return_value = _mock_response([])
        groomer_client.get(BREEDS_URL, {'type': 'cat'})
        assert 'thecatapi' in mock_get.call_args.args[0]

    @patch('apps.groomer.views.requests.get')
    def test_search_filters_by_name(self, mock_get, groomer_client):
        mock_get.return_value = _mock_response(self.BREEDS)
        resp = groomer_client.get(BREEDS_URL, {'type': 'dog', 'q': 'poo'})
        assert resp.data == [{'id': 2, 'name': 'Poodle'}]

    @patch('apps.groomer.views.requests.get')
    def test_second_call_hits_cache(self, mock_get, groomer_client):
        mock_get.return_value = _mock_response(self.BREEDS)
        groomer_client.get(BREEDS_URL, {'type': 'dog'})
        groomer_client.get(BREEDS_URL, {'type': 'dog'})
        assert mock_get.call_count == 1

    @patch('apps.groomer.views.requests.get')
    def test_external_api_down_returns_503(self, mock_get, groomer_client):
        mock_get.side_effect = requests_lib.ConnectionError()
        resp = groomer_client.get(BREEDS_URL, {'type': 'dog'})
        assert resp.status_code == 503


class TestExport:
    def test_groomer_cannot_export(self, groomer_client):
        assert groomer_client.get(EXPORT_URL).status_code == 403

    def test_manager_exports_valid_xlsx(self, manager_client, work_session, animal):
        resp = manager_client.get(EXPORT_URL, {'groomer_name': 'Ana Silva'})
        assert resp.status_code == 200
        assert resp['Content-Type'].endswith('spreadsheetml.sheet')
        assert 'attachment' in resp['Content-Disposition']

        wb = load_workbook(BytesIO(resp.content))
        ws = wb.active
        assert ws.title == 'Listagem de Serviços'
        assert 'Ana Silva' in ws['A1'].value
        # linha 2 = cabeçalhos, linha 3 = primeiro registo
        assert ws.cell(row=3, column=2).value == 'Loja Norte'
        assert ws.cell(row=3, column=3).value == 'Rex'
        assert ws.cell(row=3, column=6).value == 'Banho'
        assert ws.cell(row=3, column=7).value == 15.0

    def test_export_filter_by_groomer_id(self, manager_client, work_session, animal, other_groomer):
        resp = manager_client.get(EXPORT_URL, {'groomer': other_groomer.pk})
        wb = load_workbook(BytesIO(resp.content))
        ws = wb.active
        assert ws.cell(row=3, column=1).value is None  # sem registos de outro groomer
