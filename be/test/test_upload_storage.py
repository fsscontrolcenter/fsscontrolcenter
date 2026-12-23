from __future__ import annotations

import asyncio
from io import BytesIO
from pathlib import Path

import pytest

from app.services.upload_storage import copy_stream_limited, save_upload_to_temp


def test_copy_stream_limited_copies_exact_limit(tmp_path: Path):
    destination = tmp_path / "input.xlsx"
    written = copy_stream_limited(BytesIO(b"abcd"), destination, max_bytes=4)
    assert written == 4
    assert destination.read_bytes() == b"abcd"


def test_copy_stream_limited_rejects_and_removes_partial(tmp_path: Path):
    destination = tmp_path / "input.xlsx"
    with pytest.raises(ValueError, match="melebihi batas"):
        copy_stream_limited(BytesIO(b"abcde"), destination, max_bytes=4)
    assert not destination.exists()


def test_saved_upload_works_with_schedule_services(tmp_path: Path):
    from fastapi import UploadFile
    from app.services.sch_reconciliation import preview_schedule_reconciliation
    from app.services.sch_validator import inspect_sch_workbook
    from test_sch_reconciliation import make_master, make_schedule

    master = tmp_path / "master.xlsx"
    schedule = tmp_path / "MMKI.xlsx"
    master.write_bytes(make_master())
    upload = UploadFile(file=BytesIO(make_schedule()), filename="MMKI.xlsx")
    asyncio.run(save_upload_to_temp(upload, schedule, 1024 * 1024))

    assert inspect_sch_workbook(schedule, "MMKI.xlsx", "workbook_1")["valid"] is True
    preview = preview_schedule_reconciliation(
        master, "master.xlsx", {"workbook_1": ("MMKI.xlsx", schedule)}
    )
    assert preview["total_files"] == 1
