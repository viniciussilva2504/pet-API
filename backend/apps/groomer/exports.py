from decimal import Decimal

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from .models import CommissionSettings


def _border():
    thin = Side(style='thin', color='CCCCCC')
    return Border(left=thin, right=thin, top=thin, bottom=thin)


def _header_style():
    return {
        'font': Font(bold=True, color='FFFFFF', size=11),
        'fill': PatternFill(start_color='1A365D', end_color='1A365D', fill_type='solid'),
        'alignment': Alignment(horizontal='center', vertical='center', wrap_text=True),
        'border': _border(),
    }


def _apply_style(cell, style_dict):
    for attr, value in style_dict.items():
        setattr(cell, attr, value)


def generate_xlsx(work_sessions, groomer_name=''):
    wb = Workbook()
    ws = wb.active
    ws.title = 'Listagem de Serviços'

    headers = ['Data', 'Loja', 'Nome do Animal', 'Tipo', 'Raça', 'Serviço', 'Valor (€)', 'Observações']
    col_widths = [13, 22, 22, 8, 22, 22, 12, 30]
    header_style = _header_style()

    # Title row
    ws.merge_cells('A1:H1')
    title_cell = ws['A1']
    title_cell.value = f'Listagem de Serviços — {groomer_name}' if groomer_name else 'Listagem de Serviços'
    title_cell.font = Font(bold=True, size=13, color='1A365D')
    title_cell.alignment = Alignment(horizontal='center', vertical='center')
    ws.row_dimensions[1].height = 24

    # Header row
    for col_idx, (header, width) in enumerate(zip(headers, col_widths), start=1):
        cell = ws.cell(row=2, column=col_idx, value=header)
        _apply_style(cell, header_style)
        ws.column_dimensions[get_column_letter(col_idx)].width = width
    ws.row_dimensions[2].height = 22

    alt_fill = PatternFill(start_color='EBF4FF', end_color='EBF4FF', fill_type='solid')
    border = _border()
    row_idx = 3

    session_totals = {}  # session.id -> Decimal total, kept for the commission sheet below

    for session in work_sessions:
        session_total = Decimal('0')
        for animal in session.animals.all():
            services = list(animal.animal_services.all())
            entries = services if services else [None]

            for animal_service in entries:
                is_alt = row_idx % 2 == 0
                if animal_service and animal_service.price:
                    session_total += animal_service.price
                values = [
                    session.date.strftime('%d/%m/%Y'),
                    session.store.name,
                    animal.animal_name,
                    'Cão' if animal.animal_type == 'dog' else 'Gato',
                    animal.breed or '',
                    animal_service.service.name if animal_service else '',
                    float(animal_service.price) if animal_service and animal_service.price else '',
                    animal.notes or '',
                ]
                for col_idx, value in enumerate(values, start=1):
                    cell = ws.cell(row=row_idx, column=col_idx, value=value)
                    cell.alignment = Alignment(vertical='center')
                    cell.border = border
                    if is_alt:
                        cell.fill = alt_fill
                    if col_idx == 7 and isinstance(value, float):
                        cell.number_format = '#,##0.00 €'
                row_idx += 1
        session_totals[session.id] = session_total

    ws.freeze_panes = 'A3'

    _add_commission_sheet(wb, work_sessions, session_totals)
    return wb


def _add_commission_sheet(wb, work_sessions, session_totals):
    """Second sheet: one row per work day with faturamento and comissão devida."""
    settings_obj = CommissionSettings.get_solo()

    ws = wb.create_sheet('Resumo & Comissões')
    headers = ['Data', 'Loja', 'Dia Complementar', 'Faturamento (€)', '% Comissão', 'Comissão (€)']
    col_widths = [13, 22, 16, 16, 12, 14]
    header_style = _header_style()

    for col_idx, (header, width) in enumerate(zip(headers, col_widths), start=1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        _apply_style(cell, header_style)
        ws.column_dimensions[get_column_letter(col_idx)].width = width
    ws.row_dimensions[1].height = 22

    border = _border()
    alt_fill = PatternFill(start_color='EBF4FF', end_color='EBF4FF', fill_type='solid')
    row_idx = 2
    total_faturamento = Decimal('0')
    total_comissao = Decimal('0')

    for session in work_sessions:
        total_value = session_totals.get(session.id, Decimal('0'))
        rate = settings_obj.rate_for(session.is_complementary)
        commission = settings_obj.commission_for(total_value, session.is_complementary)
        total_faturamento += total_value
        total_comissao += commission

        is_alt = row_idx % 2 == 0
        values = [
            session.date.strftime('%d/%m/%Y'),
            session.store.name,
            'Sim' if session.is_complementary else 'Não',
            float(total_value),
            f'{rate}%',
            float(commission),
        ]
        for col_idx, value in enumerate(values, start=1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.alignment = Alignment(vertical='center')
            cell.border = border
            if is_alt:
                cell.fill = alt_fill
            if col_idx in (4, 6):
                cell.number_format = '#,##0.00 €'
        row_idx += 1

    # Totals row
    total_style = {'font': Font(bold=True), 'border': border}
    ws.cell(row=row_idx, column=1, value='Total')
    _apply_style(ws.cell(row=row_idx, column=1), total_style)
    for col in (2, 3, 5):
        _apply_style(ws.cell(row=row_idx, column=col), total_style)
    total_fat_cell = ws.cell(row=row_idx, column=4, value=float(total_faturamento))
    total_fat_cell.number_format = '#,##0.00 €'
    _apply_style(total_fat_cell, total_style)
    total_com_cell = ws.cell(row=row_idx, column=6, value=float(total_comissao))
    total_com_cell.number_format = '#,##0.00 €'
    _apply_style(total_com_cell, total_style)

    ws.freeze_panes = 'A2'
