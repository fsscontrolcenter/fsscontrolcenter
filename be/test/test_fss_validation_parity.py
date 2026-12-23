from __future__ import annotations

from io import BytesIO
from pathlib import Path

import pytest
from openpyxl import Workbook
from openpyxl.styles import Font

from app.services.fss_builder import (
    CANONICAL_COLUMNS,
    FSSBuildError,
    _read_excel,
    build_fss,
    validate_fss_upload,
)


ALIASES = {
    "Date": "Date",
    "Vendor code": "VendorCode",
    "Vendor name": "VendorName",
    "Receiving Area": "RecvArea",
    "Delivery date": "DeliveryDate",
    "Delivery period": "DeliveryPeriod",
    "Firm": "Firm",
    "Classification": "Classification",
    "PO number": "PONumber",
    "Item": "Item",
    "Parts number": "PartsNumber",
    "Parts name": "PartsName",
    "Order Quantity": "OrderQty",
}


def _workbook_bytes(
    title_rows: list[list[str]],
    headers: list[str],
    data_rows: list[list[str]],
) -> bytes:
    workbook = Workbook()
    worksheet = workbook.active
    assert worksheet is not None
    for row in title_rows:
        worksheet.append(row)
    worksheet.append(headers)
    for row in data_rows:
        worksheet.append(row)
    output = BytesIO()
    workbook.save(output)
    return output.getvalue()


def _row(firm: str | None = None) -> list[str]:
    values = {
        "Date": "20261202",
        "Vendor code": "V1",
        "Vendor name": "Vendor",
        "Receiving Area": "RA1",
        "Delivery date": "2026-04-01",
        "Delivery period": "1",
        "Firm": firm,
        "Classification": "C1",
        "PO number": "PO-1",
        "Item": "1",
        "Parts number": "P1",
        "Parts name": "Part",
        "Order Quantity": "10",
    }
    headers = CANONICAL_COLUMNS if firm is not None else [
        column for column in CANONICAL_COLUMNS if column != "Firm"
    ]
    return [values[column] for column in headers]


def _aliased(headers: list[str], extra: str | None = None) -> list[str]:
    result = [ALIASES[column] for column in headers]
    if extra:
        result.append(extra)
    return result


def _title_rows() -> list[list[str]]:
    return [["Laporan FSS"], [], ["Periode: Desember 2026"], [], ["Data order"]]


def test_validation_and_build_accept_title_rows_and_compact_aliases(tmp_path: Path):
    firm_headers = [c for c in CANONICAL_COLUMNS if c != "Firm"]
    firm_bytes = _workbook_bytes(_title_rows(), _aliased(firm_headers), [_row()])
    forecast_bytes = _workbook_bytes(_title_rows(), _aliased(CANONICAL_COLUMNS), [_row("x")])
    firm_path = tmp_path / "firm.xlsx"
    forecast_path = tmp_path / "forecast.xlsx"
    firm_path.write_bytes(firm_bytes)
    forecast_path.write_bytes(forecast_bytes)

    firm_result = validate_fss_upload("firm.xlsx", firm_path)
    forecast_result = validate_fss_upload("forecast.xlsx", forecast_bytes)

    assert firm_result["valid"] is True
    assert firm_result["detected_type"] == "Firm"
    assert firm_result["header_row"] == 6
    assert firm_result["missing_columns"] == []
    assert forecast_result["valid"] is True
    assert forecast_result["detected_type"] == "Forecast"
    assert forecast_result["header_row"] == 6

    workbook_bytes, summary = build_fss(
        [("firm.xlsx", firm_path), ("forecast.xlsx", forecast_bytes)],
        "20261202",
    )
    assert workbook_bytes
    assert summary["firm_rows"] == 1
    assert summary["forecast_rows_after_filter"] == 1


def test_unknown_extra_column_is_warning_not_rejection(tmp_path: Path):
    firm_headers = [c for c in CANONICAL_COLUMNS if c != "Firm"]
    extra_headers = _aliased(firm_headers, "Catatan Internal")
    firm_bytes = _workbook_bytes([], extra_headers, [_row() + ["note"]])
    firm_path = tmp_path / "firm.xlsx"
    firm_path.write_bytes(firm_bytes)
    forecast_bytes = _workbook_bytes([], _aliased(CANONICAL_COLUMNS), [_row("*")])

    result = validate_fss_upload("firm.xlsx", firm_path)

    assert result["valid"] is True
    assert result["unknown_headers"] == ["Catatan Internal"]
    assert any("Catatan Internal" in warning for warning in result["warnings"])
    assert build_fss(
        [("firm.xlsx", firm_path), ("forecast.xlsx", forecast_bytes)],
        "20261202",
    )[0]


def test_duplicate_header_rejected_by_validator_and_builder():
    headers = _aliased(CANONICAL_COLUMNS)
    headers[0] = headers[1] = "Date"
    raw = _workbook_bytes([], headers, [_row("*")])

    result = validate_fss_upload("forecast.xlsx", raw)

    assert result["valid"] is False
    assert "Date" in result["duplicate_headers"]
    assert result["missing_columns"] == ["Vendor code"]
    with pytest.raises(FSSBuildError, match="tidak ada worksheet dengan header FSS yang valid"):
        build_fss([("forecast.xlsx", raw)], "20261202")


def test_validation_selects_sheet_with_most_data_rows_not_styled_blank_tail():
    workbook = Workbook()
    firm_sheet = workbook.active
    assert firm_sheet is not None
    firm_sheet.title = "Firm"
    firm_headers = [column for column in CANONICAL_COLUMNS if column != "Firm"]
    firm_sheet.append(_aliased(firm_headers))
    firm_sheet.append(_row())
    firm_sheet["A100"].font = Font(bold=True)

    forecast_sheet = workbook.create_sheet("Forecast")
    forecast_sheet.append(_aliased(CANONICAL_COLUMNS))
    forecast_sheet.append(_row("x"))
    forecast_sheet.append(_row("x"))

    output = BytesIO()
    workbook.save(output)
    raw = output.getvalue()

    validation = validate_fss_upload("multi-sheet.xlsx", raw)
    parsed = _read_excel("multi-sheet.xlsx", raw)

    assert validation["header_sheet"] == parsed[3] == "Forecast"
    assert validation["detected_type"] == ("Forecast" if parsed[1] else "Firm")


def test_validate_endpoint_matches_builder():
    pytest.importorskip("httpx", reason="Pasang httpx untuk menjalankan tes integrasi API.")
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from app.main import validate_fss_files

    app = FastAPI()
    app.add_api_route("/api/fss/validate", validate_fss_files, methods=["POST"])
    client = TestClient(app)
    firm_headers = [c for c in CANONICAL_COLUMNS if c != "Firm"]
    firm_bytes = _workbook_bytes(_title_rows(), _aliased(firm_headers), [_row()])
    forecast_bytes = _workbook_bytes(_title_rows(), _aliased(CANONICAL_COLUMNS), [_row("x")])

    response = client.post(
        "/api/fss/validate",
        files=[
            ("files", ("firm.xlsx", firm_bytes)),
            ("files", ("forecast.xlsx", forecast_bytes)),
        ],
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["valid_files"] == 2
    assert [item["detected_type"] for item in payload["files"]] == ["Firm", "Forecast"]
