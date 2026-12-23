"""Riwayat ringkas Build Data FSS untuk grafik dashboard."""
from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta
from typing import Any

from app.services.tanpa_rumus_config import database_path


def _connect() -> sqlite3.Connection:
    connection = sqlite3.connect(database_path(), timeout=20)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database() -> None:
    with _connect() as db:
        db.execute(
            """CREATE TABLE IF NOT EXISTS fss_build_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                built_at TEXT NOT NULL,
                week_start TEXT NOT NULL,
                release_date TEXT NOT NULL,
                filename TEXT NOT NULL,
                firm_rows INTEGER NOT NULL,
                forecast_rows INTEGER NOT NULL,
                firm_order_quantity REAL NOT NULL,
                forecast_order_quantity REAL NOT NULL
            )"""
        )
        db.execute(
            "CREATE INDEX IF NOT EXISTS idx_fss_build_history_week ON fss_build_history (week_start, built_at)"
        )


def _clean_number(value: Any) -> int | float:
    number = float(value or 0)
    return int(number) if number.is_integer() else number


def record_fss_build(summary: dict[str, Any], built_at: datetime | None = None) -> int:
    moment = built_at or datetime.now().astimezone()
    if moment.tzinfo is None:
        moment = moment.astimezone()
    week_start = (moment.date() - timedelta(days=moment.weekday())).isoformat()
    initialize_database()
    with _connect() as db:
        cursor = db.execute(
            """INSERT INTO fss_build_history
               (built_at, week_start, release_date, filename, firm_rows, forecast_rows,
                firm_order_quantity, forecast_order_quantity)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                moment.isoformat(timespec="seconds"),
                week_start,
                str(summary.get("filename", "")).removesuffix(".xlsx"),
                str(summary.get("filename", "")),
                int(summary.get("firm_rows", 0) or 0),
                int(summary.get("forecast_rows_after_filter", 0) or 0),
                float(summary.get("firm_order_quantity", 0) or 0),
                float(summary.get("forecast_order_quantity", 0) or 0),
            ),
        )
        return int(cursor.lastrowid)


def list_fss_build_history(limit: int = 24) -> list[dict[str, Any]]:
    initialize_database()
    bounded_limit = max(1, min(int(limit), 260))
    with _connect() as db:
        rows = db.execute(
            """SELECT id, built_at, week_start, release_date, filename, firm_rows,
                      forecast_rows, firm_order_quantity, forecast_order_quantity
               FROM fss_build_history
               ORDER BY built_at DESC, id DESC
               LIMIT ?""",
            (bounded_limit,),
        ).fetchall()
    return [
        {
            "id": row["id"],
            "builtAt": row["built_at"],
            "weekStart": row["week_start"],
            "releaseDate": row["release_date"],
            "filename": row["filename"],
            "firmRows": row["firm_rows"],
            "forecastRows": row["forecast_rows"],
            "firmOrderQuantity": _clean_number(row["firm_order_quantity"]),
            "forecastOrderQuantity": _clean_number(row["forecast_order_quantity"]),
        }
        for row in rows
    ]
