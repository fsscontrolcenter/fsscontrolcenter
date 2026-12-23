from __future__ import annotations

from io import BytesIO

from openpyxl import Workbook, load_workbook

from app.services.fss_builder import (
    CANONICAL_COLUMNS,
    _read_excel,
    build_fss,
    validate_fss_upload,
)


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


def test_preview_fss_does_not_write_workbook(monkeypatch):
    from app.services import fss_builder

    firm_headers = [column for column in CANONICAL_COLUMNS if column != "Firm"]
    firm_bytes = _xlsx_bytes(firm_headers, [
        _values(_row(f"2026-04-0{index}", "1", f"F{index}"), firm_headers)
        for index in range(1, 7)
    ])
    forecast_bytes = _xlsx_bytes(CANONICAL_COLUMNS, [
        _values(_row("2026-06-30", "1", "X0", "*"), CANONICAL_COLUMNS),
        _values(_row("2026-07-01", "2", "X1", "x"), CANONICAL_COLUMNS),
        _values(_row("2026-07-02", "3", "X2", "x"), CANONICAL_COLUMNS),
    ])

    def _forbid_save(*args, **kwargs):
        raise AssertionError("preview must not write a workbook")

    monkeypatch.setattr(fss_builder.Workbook, "save", _forbid_save)

    preview = fss_builder.preview_fss(
        [("firm.xlsx", firm_bytes), ("forecast.xlsx", forecast_bytes)],
        "20261202",
    )

    assert preview["columns"] == fss_builder.OUTPUT_HEADERS
    assert preview["firm_rows"] == 6
    assert preview["forecast_rows"] == 2
    assert preview["total_rows"] == 8
    assert preview["preview_count"] == 7
    assert [row["type"] for row in preview["rows"]] == (
        ["Firm"] * 5 + ["Forecast"] * 2
    )
    assert preview["rows"][0]["values"][1] == "F1"
    assert preview["rows"][0]["values"][5] == 1
    assert isinstance(preview["rows"][0]["values"][5], int)


def test_read_excel_ignores_large_junk_sheet():
    workbook = Workbook()
    junk = workbook.active
    assert junk is not None
    junk.title = "Sampah"
    for index in range(500):
        junk.append([f"catatan {index}", f"nilai {index}", f"item {index}"])
    valid = workbook.create_sheet("Tabel")
    headers = [column for column in CANONICAL_COLUMNS if column != "Firm"]
    valid.append(headers)
    valid.append(_values(_row("2026-04-01", "1", "F1"), headers))
    output = BytesIO()
    workbook.save(output)

    records, is_forecast, header_row, sheet, warnings = _read_excel(
        "source.xlsx", output.getvalue()
    )

    assert len(records) == 1
    assert is_forecast is False
    assert header_row == 1
    assert sheet == "Tabel"
    assert warnings == []


def test_validate_fss_selects_sheet_with_most_data_rows():
    workbook = Workbook()
    small = workbook.active
    assert small is not None
    small.title = "Ringkas"
    firm_headers = [column for column in CANONICAL_COLUMNS if column != "Firm"]
    small.append(firm_headers)
    small.append(_values(_row("2026-04-01", "1", "F1"), firm_headers))

    large = workbook.create_sheet("Lengkap")
    large.append(firm_headers)
    for index in range(1, 4):
        large.append(_values(_row(f"2026-04-0{index}", "1", f"L{index}"), firm_headers))

    output = BytesIO()
    workbook.save(output)
    content = output.getvalue()

    validation = validate_fss_upload("multi-sheet.xlsx", content)
    _, _, _, build_sheet, _ = _read_excel("multi-sheet.xlsx", content)

    assert build_sheet == "Lengkap"
    assert validation["header_sheet"] == build_sheet


def test_validate_fss_logs_unexpected_scanner_errors(monkeypatch, caplog):
    from app.services import fss_builder

    def _explode(*args, **kwargs):
        raise RuntimeError("scanner exploded")

    monkeypatch.setattr(fss_builder, "_scan_excel_header", _explode)

    with caplog.at_level("ERROR", logger="app.services.fss_builder"):
        result = validate_fss_upload("broken.xlsx", b"not-empty")

    assert result["valid"] is False
    assert "Unexpected error validating FSS file broken.xlsx" in caplog.text
