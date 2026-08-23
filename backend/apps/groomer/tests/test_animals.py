"""Testes de animais e serviços aplicados (preço vem sempre do catálogo)."""
import pytest

from apps.groomer.models import AnimalEntry

pytestmark = pytest.mark.django_db

ANIMALS_URL = '/api/animals/'


class TestCreate:
    def test_groomer_adds_animal_with_services(self, groomer_client, work_session, service, other_service):
        resp = groomer_client.post(ANIMALS_URL, {
            'work_session': work_session.pk,
            'animal_name': 'Bolinha',
            'animal_type': 'cat',
            'breed': 'Persa',
            'animal_services': [
                {'service': service.pk},
                {'service': other_service.pk},
            ],
        }, format='json')
        assert resp.status_code == 201
        entry = AnimalEntry.objects.get(animal_name='Bolinha')
        prices = sorted(str(s.price) for s in entry.animal_services.all())
        assert prices == ['15.00', '25.00']

    def test_price_is_copied_from_catalog_not_from_payload(self, groomer_client, work_session, service):
        """O preço enviado pelo cliente é ignorado — vem sempre de Service.price."""
        resp = groomer_client.post(ANIMALS_URL, {
            'work_session': work_session.pk,
            'animal_name': 'Thor',
            'animal_type': 'dog',
            'animal_services': [{'service': service.pk, 'price': '999.99'}],
        }, format='json')
        assert resp.status_code == 201
        entry = AnimalEntry.objects.get(animal_name='Thor')
        assert str(entry.animal_services.first().price) == '15.00'

    def test_create_with_invalid_session_returns_4xx(self, groomer_client, service):
        resp = groomer_client.post(ANIMALS_URL, {
            'work_session': 99999,
            'animal_name': 'Fantasma',
            'animal_type': 'dog',
            'animal_services': [{'service': service.pk}],
        }, format='json')
        assert 400 <= resp.status_code < 500

    def test_cannot_add_animal_to_others_session(self, other_groomer_client, work_session, service):
        resp = other_groomer_client.post(ANIMALS_URL, {
            'work_session': work_session.pk,
            'animal_name': 'Intruso',
            'animal_type': 'dog',
            'animal_services': [{'service': service.pk}],
        }, format='json')
        assert resp.status_code in (403, 404)


class TestReadIsolation:
    def test_filter_by_session(self, groomer_client, work_session, animal):
        resp = groomer_client.get(ANIMALS_URL, {'session': work_session.pk})
        assert len(resp.data['results']) == 1
        assert resp.data['results'][0]['animal_name'] == 'Rex'

    def test_groomer_cannot_see_others_animals(self, other_groomer_client, animal):
        resp = other_groomer_client.get(ANIMALS_URL)
        assert resp.data['results'] == []

    def test_manager_sees_all_animals(self, manager_client, animal):
        resp = manager_client.get(ANIMALS_URL)
        assert len(resp.data['results']) == 1


class TestUpdateDelete:
    def test_update_replaces_services(self, groomer_client, animal, other_service):
        resp = groomer_client.patch(f'{ANIMALS_URL}{animal.pk}/', {
            'animal_name': 'Rex II',
            'animal_services': [{'service': other_service.pk}],
        }, format='json')
        assert resp.status_code == 200
        animal.refresh_from_db()
        assert animal.animal_name == 'Rex II'
        services = list(animal.animal_services.all())
        assert len(services) == 1
        assert services[0].service.name == 'Tosquia'
        assert str(services[0].price) == '25.00'

    def test_groomer_deletes_own_animal(self, groomer_client, animal):
        resp = groomer_client.delete(f'{ANIMALS_URL}{animal.pk}/')
        assert resp.status_code == 204
        assert not AnimalEntry.objects.filter(pk=animal.pk).exists()

    def test_groomer_cannot_delete_others_animal(self, other_groomer_client, animal):
        resp = other_groomer_client.delete(f'{ANIMALS_URL}{animal.pk}/')
        assert resp.status_code == 404
        assert AnimalEntry.objects.filter(pk=animal.pk).exists()
