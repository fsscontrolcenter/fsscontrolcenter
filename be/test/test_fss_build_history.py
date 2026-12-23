from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from io import BytesIO
from urllib.parse import unquote

import pytest
from openpyxl import Workbook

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
    *,
    firm: str | None = None,
    delivery_date: str = "2026-04-01",
    delivery_period: str = "1",
    order_quantity: str = "10",
) -> dict[str, str]:
    values = {
        "Date": "20261202",
        "Vendor code": "V1",
        "Vendor name": "Vendor",
        "Receiving Area": "RA1",
        "Delivery date": delivery_date,
        "Delivery period": delivery_period,
        "Classification": "C1",
        "PO number": "PO-1",
        "Item": "1",
        "Parts number": "P1",
        "Parts name": "Part",
        "Order Quantity": order_quantity,
    }
    if firm is not None:
        values["Firm"] = firm
    headers = CANONICAL_COLUMNS if firm is not None else [
        column for column in CANONICAL_COLUMNS if column != "Firm"
    ]
    return {header: values[header] for header in headers}


def _values(row: dict[str, str], headers: list[str]) -> list[str]:
    return [row[header] for header in headers]


def _build_inputs() -> list[tuple[str, bytes]]:
    firm_headers = [column for column in CANONICAL_COLUMNS if column != "Firm"]
    forecast_headers = CANONICAL_COLUMNS
    firm_rows = [
        _row(order_quantity="10"),
        _row(delivery_date="2026-04-02", order_quantity="5"),
    ]
    forecast_rows = [
        _row(firm="*", order_quantity="100"),
        _row(firm="x", delivery_date="2026-06-30", order_quantity="20"),
        _row(firm="x", delivery_date="2026-07-01", delivery_period="2", order_quantity="7.5"),
    ]
    return [
        ("firm.xlsx", _xlsx_bytes(firm_headers, [
            _values(row, firm_headers) for row in firm_rows
        ])),
        ("forecast.xlsx", _xlsx_bytes(forecast_headers, [
            _values(row, forecast_headers) for row in forecast_rows
        ])),
    ]


def test_build_summary_totals_firm_and_remaining_forecast_order_quantity():
    _, summary = build_fss(_build_inputs(), "20261202")

    assert summary["firm_order_quantity"] == 15
    assert summary["forecast_order_quantity"] == 27.5


def test_build_history_persists_latest_weekly_point(tmp_path, monkeypatch):
    from app.services.fss_build_history import list_fss_build_history, record_fss_build

    monkeypatch.setenv("FSS_DATA_DIR", str(tmp_path))
    _, summary = build_fss(_build_inputs(), "20261202")
    monday = datetime(2026, 12, 21, tzinfo=timezone(timedelta(hours=7)))

    record_fss_build(summary, built_at=monday)
    record_fss_build(
        {**summary, "firm_order_quantity": 30, "forecast_order_quantity": 40},
        built_at=monday + timedelta(days=2),
    )

    items = list_fss_build_history()
    assert len(items) == 2
    assert items[0]["weekStart"] == "2026-12-21"
    assert items[0]["releaseDate"] == "20261202"
    assert items[0]["firmOrderQuantity"] == 30
    assert items[0]["forecastOrderQuantity"] == 40
    assert items[0]["builtAt"] == "2026-12-23T00:00:00+07:00"


def test_build_and_history_endpoints_record_confirmed_quantities(tmp_path, monkeypatch):
    pytest.importorskip("httpx2", reason="Pasang httpx2 untuk menjalankan tes integrasi API.")
    from fastapi.testclient import TestClient
    from app.main import app

    monkeypatch.setenv("FSS_DATA_DIR", str(tmp_path))
    client = TestClient(app)
    firm_bytes = _build_inputs()[0][1]
    forecast_bytes = _build_inputs()[1][1]

    response = client.post(
        "/api/fss/build",
        data={"release_date": "20261202"},
        files=[
            ("files", ("firm.xlsx", firm_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")),
            ("files", ("forecast.xlsx", forecast_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")),
        ],
    )

    assert response.status_code == 200
    summary = json.loads(unquote(response.headers["X-FSS-Summary"]))
    assert summary["firm_order_quantity"] == 15
    assert summary["forecast_order_quantity"] == 27.5

    history = client.get("/api/fss/build-history?limit=8")
    assert history.status_code == 200
    items = history.json()["items"]
    assert len(items) == 1
    assert items[0]["firmOrderQuantity"] == 15
    assert items[0]["forecastOrderQuantity"] == 27.5
    assert items[0]["filename"] == "20261202.xlsx"
