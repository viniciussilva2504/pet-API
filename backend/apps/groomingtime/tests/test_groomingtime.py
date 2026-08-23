"""Testes do módulo GroomingTime: cadastro, controlo de atendimento e mensageria."""
from decimal import Decimal

import pytest

from apps.groomingtime.models import Appointment, Client, Message, Pet

pytestmark = pytest.mark.django_db

CLIENTS_URL = '/api/groomingtime/clients/'
PETS_URL = '/api/groomingtime/pets/'
APPTS_URL = '/api/groomingtime/appointments/'
MESSAGES_URL = '/api/groomingtime/messages/'
SUMMARY_URL = '/api/groomingtime/summary/'


@pytest.fixture
def client_obj(groomer):
    return Client.objects.create(name='João Silva', phone='+351 912 345 678', created_by=groomer)


@pytest.fixture
def pet(client_obj):
    return Pet.objects.create(client=client_obj, name='Rex', animal_type='dog', breed='Golden Retriever')


@pytest.fixture
def appointment(pet, store, groomer):
    from django.utils import timezone
    return Appointment.objects.create(
        pet=pet, store=store, groomer=groomer,
        scheduled_time=timezone.now(), estimated_duration=60, price='35.00',
    )


class TestClientCadastro:
    def test_groomer_creates_client(self, groomer_client):
        resp = groomer_client.post(CLIENTS_URL, {'name': 'Maria Santos', 'phone': '912000000'})
        assert resp.status_code == 201
        assert Client.objects.get(pk=resp.data['id']).name == 'Maria Santos'

    def test_groomer_creates_pet_for_client(self, groomer_client, client_obj):
        resp = groomer_client.post(PETS_URL, {
            'client': client_obj.pk, 'name': 'Bella', 'animal_type': 'dog', 'breed': 'Poodle',
        })
        assert resp.status_code == 201
        assert Pet.objects.get(pk=resp.data['id']).client_id == client_obj.pk

    def test_client_list_shows_pets_nested(self, groomer_client, client_obj, pet):
        resp = groomer_client.get(f'{CLIENTS_URL}{client_obj.pk}/')
        assert resp.status_code == 200
        assert resp.data['pets'][0]['name'] == 'Rex'
        assert resp.data['pets_count'] == 1

    def test_search_client_by_pet_name(self, groomer_client, client_obj, pet):
        resp = groomer_client.get(CLIENTS_URL, {'search': 'Rex'})
        assert resp.data['count'] == 1

    def test_anonymous_cannot_access(self, api_client):
        resp = api_client.get(CLIENTS_URL)
        assert resp.status_code == 401


class TestAppointmentControl:
    def test_start_appointment(self, groomer_client, appointment):
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/', {'estimated_duration': 90})
        assert resp.status_code == 200
        appointment.refresh_from_db()
        assert appointment.status == 'in_progress'
        assert appointment.current_step == 'preparation'
        assert appointment.started_at is not None
        assert appointment.estimated_duration == 90

    def test_cannot_start_twice(self, groomer_client, appointment):
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        assert resp.status_code == 400

    def test_set_step_requires_in_progress(self, groomer_client, appointment):
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/set-step/', {'step': 'bath'})
        assert resp.status_code == 400

    def test_set_step_flow(self, groomer_client, appointment):
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/set-step/', {'step': 'bath'})
        assert resp.status_code == 200
        appointment.refresh_from_db()
        assert appointment.current_step == 'bath'

    def test_invalid_step_rejected(self, groomer_client, appointment):
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/set-step/', {'step': 'nope'})
        assert resp.status_code == 400

    def test_finish_appointment(self, groomer_client, appointment):
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/finish/')
        assert resp.status_code == 200
        appointment.refresh_from_db()
        assert appointment.status == 'completed'
        assert appointment.finished_at is not None

    def test_cannot_finish_pending(self, groomer_client, appointment):
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/finish/')
        assert resp.status_code == 400


class TestMessaging:
    def test_notify_creates_message_and_flags_appointment(self, groomer_client, appointment):
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        resp = groomer_client.post(f'{APPTS_URL}{appointment.pk}/notify/', {'template': 'ready_soon'})
        assert resp.status_code == 200
        appointment.refresh_from_db()
        assert appointment.notification_sent is True
        msg = Message.objects.get(appointment=appointment)
        assert 'Rex' in msg.body
        assert msg.direction == 'outbound'

    def test_manual_message_logged(self, groomer_client, client_obj):
        resp = groomer_client.post(MESSAGES_URL, {
            'client': client_obj.pk, 'channel': 'phone', 'direction': 'inbound',
            'body': 'Cliente ligou a confirmar horário.',
        })
        assert resp.status_code == 201
        assert Message.objects.get(pk=resp.data['id']).sender_id is not None

    def test_message_history_scoped_to_client(self, groomer_client, client_obj):
        other = Client.objects.create(name='Outro Cliente', phone='900000000')
        Message.objects.create(client=client_obj, body='Msg 1')
        Message.objects.create(client=other, body='Msg 2')
        resp = groomer_client.get(MESSAGES_URL, {'client': client_obj.pk})
        assert resp.data['count'] == 1


class TestSummary:
    def test_summary_totals_and_history(self, groomer_client, appointment):
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/start/')
        groomer_client.post(f'{APPTS_URL}{appointment.pk}/finish/')
        resp = groomer_client.get(SUMMARY_URL)
        assert resp.status_code == 200
        assert resp.data['totals']['completed'] == 1
        assert Decimal(resp.data['totals']['revenue_total']) == Decimal('35.00')
        assert len(resp.data['recent_history']) == 1
