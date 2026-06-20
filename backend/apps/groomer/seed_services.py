"""
Seed initial service catalog.
Run: python manage.py shell < apps/groomer/seed_services.py
      OR: python manage.py runscript seed_services  (se usar django-extensions)

ATENÇÃO: Substitua os preços pelos valores reais antes de usar em produção.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.groomer.models import Service

SERVICES = [
    # (name, price €)
    ('Banho Simples',          20.00),
    ('Banho e Tosa',           35.00),
    ('Tosa Higiénica',         15.00),
    ('Tosquia Completa',       30.00),
    ('Handstripping',          50.00),
    ('Stripping Parcial',      35.00),
    ('Corte de Unhas',         10.00),
    ('Limpeza de Ouvidos',     10.00),
    ('Escovagem e Destanada',  20.00),
    ('Banho Medicamentoso',    25.00),
    ('Perfumagem',              5.00),
    ('Laços / Acessórios',      5.00),
]

created = 0
for name, price in SERVICES:
    obj, was_created = Service.objects.get_or_create(name=name, defaults={'price': price, 'owner': None})
    if was_created:
        created += 1
        print(f'  + Criado: {name} — {price} €')
    else:
        print(f'  ~ Já existe: {name}')

print(f'\nConcluído. {created} serviços criados.')
print('Ajuste os preços no painel de admin ou nas Configurações do gestor.')
