from __future__ import annotations

from io import BytesIO

from openpyxl import Workbook, load_workbook

from app.services.fss_builder import CANONICAL_COLUMNS, build_fss


def _xlsx_bytes(headers: list[str], rows: list[list[str]]) -> bytes:
    workbook = Workbook()
    worksheet = workbook.active
    assert worksheet is not None
    worksheet.append(headers)
    for row in rows:
        worksheet.append(row)
    output = BytesIO()
    workbook.save(output)
    return output.getvalue()


def _row(
    delivery_date: str,
    delivery_period: str,
    vendor_code: str,
    firm: str | None = None,
) -> dict[str, str]:
    values = {
        "Date": "20261202",
        "Vendor code": vendor_code,
        "Vendor name": "Vendor",
        "Receiving Area": "RA1",
        "Delivery date": delivery_date,
        "Delivery period": delivery_period,
        "Classification": "C1",
        "PO number": f"PO-{vendor_code}",
        "Item": "1",
        "Parts number": "P1",
        "Parts name": "Part",
        "Order Quantity": "10",
    }
    if firm is not None:
        values["Firm"] = firm
    headers = CANONICAL_COLUMNS if firm is not None else [
        column for column in CANONICAL_COLUMNS if column != "Firm"
    ]
    return {header: values[header] for header in headers}


def _values(row: dict[str, str], headers: list[str]) -> list[str]:
    return [row[header] for header in headers]


def test_build_sorts_firm_and_forecast_by_delivery_date_then_period():
    firm_headers = [column for column in CANONICAL_COLUMNS if column != "Firm"]
    forecast_headers = CANONICAL_COLUMNS
    firm_rows = [
        _row("2026-04-03", "1", "F3"),
        _row("2026-04-01", "10", "F2"),
        _row("2026-04-01", "2", "F1"),
    ]
    forecast_rows = [
        _row("2026-06-30", "10", "X2", "*"),
        _row("2026-07-01", "1", "X3", "x"),
        _row("2026-06-30", "2", "X1", "x"),
    ]
    files = [
        ("forecast.xlsx", _xlsx_bytes(forecast_headers, [
            _values(row, forecast_headers) for row in forecast_rows
        ])),
        ("firm.xlsx", _xlsx_bytes(firm_headers, [
            _values(row, firm_headers) for row in firm_rows
        ])),
    ]

    workbook_bytes, summary = build_fss(files, "20261202")

    workbook = load_workbook(BytesIO(workbook_bytes), read_only=True, data_only=True)
    try:
        worksheet = workbook["Data FSS"]
        rows = list(worksheet.iter_rows(min_row=2, values_only=True))
    finally:
        workbook.close()

    assert [(row[1], row[4], row[5]) for row in rows] == [
        ("F1", "2026-04-01", 2),
        ("F2", "2026-04-01", 10),
        ("F3", "2026-04-03", 1),
        ("X1", "2026-06-30", 2),
        ("X3", "2026-07-01", 1),
    ]
    assert summary["forecast_rows_removed"] == 1
    assert summary["forecast_rows_after_filter"] == 2
