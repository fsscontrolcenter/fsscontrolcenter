"""Bounded streaming helpers for uploaded workbooks."""
from __future__ import annotations

from pathlib import Path
from typing import BinaryIO

from fastapi import UploadFile
from starlette.concurrency import run_in_threadpool

DEFAULT_CHUNK_SIZE = 1024 * 1024


def copy_stream_limited(
    source: BinaryIO,
    destination: Path,
    max_bytes: int,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
) -> int:
    """Copy source to destination in chunks, deleting partial files on failure."""
    if max_bytes < 0:
        raise ValueError("batas ukuran tidak valid")
    if chunk_size <= 0:
        raise ValueError("chunk_size harus lebih besar dari nol")

    written = 0
    target = destination.open("wb")
    try:
        while True:
            chunk = source.read(chunk_size)
            if not chunk:
                break
            written += len(chunk)
            if written > max_bytes:
                raise ValueError("ukuran file melebihi batas yang diizinkan")
            target.write(chunk)
    except Exception:
        target.close()
        destination.unlink(missing_ok=True)
        raise
    target.close()
    return written


def _copy_upload_file(
    upload_file: BinaryIO,
    destination: Path,
    max_bytes: int,
    chunk_size: int,
) -> int:
    upload_file.seek(0)
    return copy_stream_limited(upload_file, destination, max_bytes, chunk_size)


async def save_upload_to_temp(
    upload: UploadFile,
    destination: Path,
    max_bytes: int,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
) -> Path:
    """Save one UploadFile to disk without holding its whole body in memory."""
    await run_in_threadpool(
        _copy_upload_file,
        upload.file,
        destination,
        max_bytes,
        chunk_size,
    )
    return destination
