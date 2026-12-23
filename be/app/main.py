import json
import logging
import shutil
import tempfile
import uuid
from urllib.parse import quote

from fastapi import Form
from fastapi.responses import StreamingResponse

from app.services.fss_builder import (
    build_fss,
    preview_fss,
    validate_fss_upload,
    FSSBuildError,
)
from app.services.fss_build_history import (
    list_fss_build_history,
    record_fss_build,
)
from app.services.upload_storage import save_upload_to_temp
from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from starlette.concurrency import run_in_threadpool
from app.routers.schedule import router as schedule_router
from app.routers.tanpa_rumus import router as tanpa_rumus_router

logger = logging.getLogger("fss.main")


# ============================================================
# KONFIGURASI
# ============================================================

MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024
MAX_FILES = 20


app = FastAPI(
    title="FSS Control Center API",
    description="Backend lokal untuk pengolahan FSS dan Excel.",
    version="0.1.0",
)
app.include_router(schedule_router)
app.include_router(tanpa_rumus_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "X-FSS-Summary", "X-Tanpa-Rumus-Summary"],
)


# ============================================================
# STATUS BACKEND
# ============================================================

@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": "FSS Control Center",
        "message": "Backend lokal aktif.",
        "version": "0.1.0",
    }


@app.get("/api/fss/build-history")
def get_fss_build_history(limit: int = 24):
    return {"items": list_fss_build_history(limit)}


# ============================================================
# VALIDASI FILE FSS
# ============================================================

async def _save_fss_uploads(files: list[UploadFile], work_dir: Path) -> list[tuple[str, Path]]:
    saved: list[tuple[str, Path]] = []
    for file in files:
        filename = file.filename or "file"
        destination = work_dir / f"{uuid.uuid4().hex}_{Path(filename).name}"
        try:
            await save_upload_to_temp(file, destination, MAX_FILE_SIZE_BYTES)
        except ValueError as exc:
            raise FSSBuildError(f"{filename}: ukuran file melebihi 50 MB.") from exc
        if destination.stat().st_size == 0:
            raise FSSBuildError(f"{filename}: file kosong.")
        saved.append((filename, destination))
    return saved

@app.post("/api/fss/validate")
async def validate_fss_files(
    files: list[UploadFile] = File(...),
):
    if len(files) > MAX_FILES:
        for file in files:
            await file.close()

        raise HTTPException(
            status_code=400,
            detail=f"Maksimal {MAX_FILES} file per pemeriksaan.",
        )

    results = []
    with tempfile.TemporaryDirectory(prefix="fss_validate_") as temp_dir:
        work_dir = Path(temp_dir)
        try:
            for file in files:
                filename = file.filename or "file-tanpa-nama"
                destination = work_dir / f"{uuid.uuid4().hex}_{Path(filename).name}"
                try:
                    await save_upload_to_temp(file, destination, MAX_FILE_SIZE_BYTES)
                    results.append(
                        await run_in_threadpool(
                            validate_fss_upload, filename, destination
                        )
                    )
                except ValueError:
                    results.append({
                        "filename": filename,
                        "valid": False,
                        "size_bytes": MAX_FILE_SIZE_BYTES + 1,
                        "message": "Ukuran file melebihi 50 MB.",
                        "warnings": [],
                    })
                except Exception:
                    logger.exception("Gagal memvalidasi file FSS: %s", filename)
                    results.append({
                        "filename": filename,
                        "valid": False,
                        "size_bytes": 0,
                        "message": "File gagal dibaca. Periksa format atau kondisi file.",
                        "warnings": [],
                    })
        finally:
            for file in files:
                await file.close()

    valid_count = sum(
        1
        for result in results
        if result.get("valid") is True
    )

    return {
        "status": "ok",
        "total_files": len(results),
        "valid_files": valid_count,
        "invalid_files": len(results) - valid_count,
        "files": results,
    }


# ============================================================
# PERBAIKAN SWAGGER UI UNTUK UNGGAH FILE
# ============================================================

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )

    openapi_schema["openapi"] = "3.0.3"

    def fix_file_upload_schema(node):
        if isinstance(node, dict):
            if node.get("contentMediaType") == (
                "application/octet-stream"
            ):
                node.pop("contentMediaType", None)
                node["type"] = "string"
                node["format"] = "binary"

            for value in list(node.values()):
                fix_file_upload_schema(value)

        elif isinstance(node, list):
            for item in node:
                fix_file_upload_schema(item)

    fix_file_upload_schema(openapi_schema)

    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi

# ============================================================
# PREVIEW DATA FSS
# ============================================================

@app.post("/api/fss/preview")
async def preview_fss_endpoint(
    files: list[UploadFile] = File(...),
    release_date: str = Form(...),
):
    """Memproses file FSS dan mengembalikan contoh baris Firm/Forecast."""

    if not files:
        raise HTTPException(
            status_code=400,
            detail="Pilih minimal satu file Firm dan satu file Forecast.",
        )

    if len(files) > MAX_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Maksimal {MAX_FILES} file dapat diproses sekaligus.",
        )

    work_dir = Path(tempfile.mkdtemp(prefix="fss_preview_"))

    try:
        uploaded_files = await _save_fss_uploads(files, work_dir)

        # Preview ringan: aturan parsing sama dengan build tanpa menulis workbook.
        return await run_in_threadpool(
            preview_fss,
            files=uploaded_files,
            release_date=release_date,
        )

    except FSSBuildError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception("Gagal mengambil preview Data FSS")
        raise HTTPException(
            status_code=500,
            detail=(
                "Terjadi kesalahan saat mengambil preview Data FSS. "
                "Periksa log backend untuk detailnya."
            ),
        ) from exc

    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
        for file in files:
            await file.close()

@app.post("/api/fss/build")
async def build_fss_endpoint(
    files: list[UploadFile] = File(...),
    release_date: str = Form(...),
):
    """Gabungkan file Firm dan Forecast menjadi workbook Excel."""
    if not files:
        raise HTTPException(
            status_code=400,
            detail="Pilih minimal satu file Firm dan satu file Forecast.",
        )

    if len(files) > 20:
        raise HTTPException(
            status_code=400,
            detail="Maksimal 20 file dapat diproses sekaligus.",
        )

    work_dir = Path(tempfile.mkdtemp(prefix="fss_build_"))

    try:
        uploaded_files = await _save_fss_uploads(files, work_dir)

        workbook_bytes, summary = await run_in_threadpool(
            build_fss,
            files=uploaded_files,
            release_date=release_date,
        )
        try:
            record_fss_build(summary)
        except Exception:
            logger.exception("Gagal menyimpan riwayat ringkas Build Data FSS")

        # Metadata ringkas dikirim melalui response header.
        public_summary = {
            "filename": summary["filename"],
            "firm_files": summary["firm_files"],
            "forecast_file": summary["forecast_file"],
            "firm_rows": summary["firm_rows"],
            "forecast_rows_before_filter": (
                summary["forecast_rows_before_filter"]
            ),
            "forecast_rows_removed": (
                summary["forecast_rows_removed"]
            ),
            "forecast_rows_after_filter": (
                summary["forecast_rows_after_filter"]
            ),
            "firm_order_quantity": summary["firm_order_quantity"],
            "forecast_order_quantity": summary["forecast_order_quantity"],
            "total_rows": summary["total_rows"],
            "duplicate_rows_warned": (
                summary["duplicate_rows_warned"]
            ),
            "warning_count": len(summary["warnings"])
                + summary["warnings_truncated"],
        }

        summary_header = quote(
            json.dumps(public_summary, ensure_ascii=False),
            safe="",
        )

        return StreamingResponse(
            BytesIO(workbook_bytes),
            media_type=(
                "application/vnd.openxmlformats-officedocument."
                "spreadsheetml.sheet"
            ),
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{summary["filename"]}"'
                ),
                "X-FSS-Summary": summary_header,
            },
        )

    except FSSBuildError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception("Gagal membangun Data FSS")
        raise HTTPException(
            status_code=500,
            detail=(
                "Terjadi kesalahan saat membangun Data FSS. "
                "Periksa log backend untuk detailnya."
            ),
        ) from exc

    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
        for file in files:
            await file.close()
