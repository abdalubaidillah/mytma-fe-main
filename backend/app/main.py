import json
import logging
import time
import uuid
from contextlib import asynccontextmanager
from datetime import date
from typing import Any, Literal

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel

from app.config import settings
from app.db import Base, SessionLocal, engine
from app.model import (
    Asset,
    AssetCategory,
    AssetReturn,
    AuditLog,
    Loan,
    Pemeliharaan,
    HasilPengecekan,
)
from app.schema import (
    AssetCreate,
    AssetUpdate,
    CategoryCreate,
    HealthResponse,
    LoanCreate,
    LoanUpdate,
    LoginRequest,
    MfaVerifyRequest,
)


logger = logging.getLogger(__name__)


class PemeliharaanUpdate(BaseModel):
    status: Literal["pengecekan", "perbaikan", "selesai", "rusak"]
    catatan: str | None = None


class PengecekanCreate(BaseModel):
    kondisi: Literal["baik", "rusak_ringan", "rusak_berat"]
    catatan: str = ""
    pengecek: str


def ensure_return(db, loan: Loan) -> None:
    """Buat data pengembalian untuk peminjaman yang sedang dipinjam, jika belum ada."""
    if db.query(AssetReturn).filter(AssetReturn.kode == loan.kode).first():
        return
    db.add(AssetReturn(
        kode=loan.kode,
        nama_peminjam=loan.peminjam,
        nama_asset=loan.aset,
        jumlah=1,  # tabel Loan belum punya kolom jumlah
        tanggal_pinjam=loan.tanggal_pinjam,
        tanggal_kembali=loan.jatuh_tempo,
        tanggal_aktual="-",
        status="menunggu",
    ))


@asynccontextmanager
async def lifespan(_: FastAPI):
    import asyncio

    for attempt in range(20):
        try:
            Base.metadata.create_all(bind=engine)
            with SessionLocal() as db:
                if db.query(AssetCategory).count() == 0:
                    db.add(AssetCategory(
                        nama="Perangkat IT",
                        deskripsi="Perangkat teknologi informasi",
                    ))
                if db.query(Asset).count() == 0:
                    db.add(Asset(
                        nama="Laptop Dell Latitude",
                        kode="AST-001",
                        kategori="Perangkat IT",
                        jumlah=5,
                        status="dipinjam",
                    ))
                if db.query(Loan).count() == 0:
                    db.add(Loan(
                        id="2",
                        aset="Laptop Dell Latitude",
                        kode="PJM-026",
                        peminjam="Rizky Mahendra",
                        tanggal_pinjam="2026-10-09",
                        jatuh_tempo="2026-10-16",
                        status="dipinjam",
                    ))
                if db.query(AssetReturn).count() == 0:
                    db.add(AssetReturn(
                        kode="PJM-001",
                        nama_peminjam="Andi Saputra",
                        nama_asset="Laptop Dell Latitude",
                        jumlah=1,
                        tanggal_pinjam="2026-12-01",
                        tanggal_kembali="2026-12-09",
                        tanggal_aktual="-",
                        status="menunggu",
                    ))
                db.flush()
                # Peminjaman lama yang masih dipinjam ikut muncul di Pengembalian
                for loan in db.query(Loan).filter(Loan.status == "dipinjam").all():
                    ensure_return(db, loan)
                # Perbaiki status asset lama agar sesuai dengan frontend
                db.query(Asset).filter(Asset.status == "maintenance").update(
                    {Asset.status: "perawatan"}
                )
                db.commit()
            break
        except Exception:
            if attempt == 19:
                raise
            await asyncio.sleep(2)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

# Untuk percobaan lokal. Saat pindah ke server, ganti dengan domain frontend sebenarnya.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def asset_to_dict(asset: Asset) -> dict[str, Any]:
    return {
        "nama": asset.nama,
        "kode": asset.kode,
        "kategori": asset.kategori,
        "jumlah": asset.jumlah,
        "status": asset.status,
    }


def return_to_dict(item: AssetReturn) -> dict[str, Any]:
    return {
        "id": item.id,
        "kode": item.kode,
        "namaPeminjam": item.nama_peminjam,
        "namaAsset": item.nama_asset,
        "jumlah": item.jumlah,
        "tanggalPinjam": item.tanggal_pinjam,
        "tanggalKembali": item.tanggal_kembali,
        "tanggalAktual": item.tanggal_aktual,
        "status": item.status,
    }


def maintenance_to_dict(item: Pemeliharaan) -> dict[str, Any]:
    return {
        "id": item.id,
        "kode": item.kode,
        "namaAsset": item.nama_asset,
        "jumlah": item.jumlah,
        "status": item.status,
        "catatan": item.catatan,
        "tanggalMasuk": item.tanggal_masuk,
    }


def next_code(codes: list[str], prefix: str, width: int = 3) -> str:
    """Buat kode berikutnya dari daftar kode yang ada, misalnya AST-001 -> AST-002."""
    max_code = 0
    for code in codes:
        digits = "".join(ch for ch in code if ch.isdigit())
        if digits:
            max_code = max(max_code, int(digits))
    return f"{prefix}-{max_code + 1:0{width}d}"


async def upstream_request(
    method: str,
    path: str,
    *,
    headers: dict[str, str] | None = None,
    content: bytes | None = None,
    query: str = "",
) -> Response:
    target_url = f"{settings.erp_upstream_url.rstrip('/')}/{path.lstrip('/')}"
    if query:
        target_url = f"{target_url}?{query}"

    request_headers = dict(headers or {})
    excluded_headers = {
        "host",
        "content-length",
        "connection",
        "keep-alive",
        "proxy-authenticate",
        "proxy-authorization",
        "te",
        "trailers",
        "transfer-encoding",
        "upgrade",
    }
    for key in list(request_headers):
        if key.lower() in excluded_headers:
            request_headers.pop(key)

    timeout = httpx.Timeout(settings.upstream_timeout)
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
        try:
            upstream = await client.request(
                method,
                target_url,
                headers=request_headers,
                content=content,
            )
        except httpx.TimeoutException:
            return JSONResponse(
                status_code=504,
                content={"detail": "ERP upstream timeout"},
            )
        except httpx.RequestError as exc:
            return JSONResponse(
                status_code=502,
                content={"detail": "ERP upstream unavailable", "error": str(exc)},
            )

    excluded_response_headers = {
        "content-encoding",
        "content-length",
        "transfer-encoding",
        "connection",
        "keep-alive",
    }
    response_headers = {
        key: value
        for key, value in upstream.headers.items()
        if key.lower() not in excluded_response_headers
    }
    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        headers=response_headers,
        media_type=upstream.headers.get("content-type"),
    )


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        upstream=settings.erp_upstream_url.rstrip("/"),
    )


@app.post("/api/method/mytma.api.auth.login")
async def login(payload: LoginRequest) -> Response:
    content = json.dumps(
        {"email": payload.email, "password": payload.password}
    ).encode("utf-8")
    return await upstream_request(
        "POST",
        "/api/method/mytma.api.auth.login",
        headers={"Accept": "application/json", "Content-Type": "application/json"},
        content=content,
    )


@app.post("/v1/mfa/verify")
async def verify_mfa(payload: MfaVerifyRequest) -> Response:
    params: dict[str, Any] = payload.model_dump(exclude_none=True)
    params["client_id"] = params.get("client_id") or settings.api_client_id
    params["client_secret"] = params.get("client_secret") or settings.api_client_secret
    return await upstream_request(
        "POST",
        "/v1/mfa/verify",
        headers={"Accept": "application/json", "Content-Type": "application/json"},
        content=json.dumps(params).encode("utf-8"),
    )


# ---------------------------------------------------------------- Kategori

@app.get("/api/kategori")
async def list_categories():
    with SessionLocal() as db:
        categories = db.query(AssetCategory).order_by(AssetCategory.id.desc()).all()
        result = []
        for category in categories:
            asset_count = db.query(Asset).filter(
                Asset.kategori == category.nama
            ).count()
            result.append({
                "id": category.id,
                "nama": category.nama,
                "deskripsi": category.deskripsi,
                "jumlahAsset": asset_count,
            })
        return result


@app.post("/api/kategori", status_code=201)
async def create_category(payload: CategoryCreate):
    with SessionLocal() as db:
        if db.query(AssetCategory).filter(
            AssetCategory.nama == payload.nama
        ).first():
            raise HTTPException(status_code=409, detail="Kategori sudah ada")
        category = AssetCategory(nama=payload.nama, deskripsi=payload.deskripsi)
        db.add(category)
        db.commit()
        db.refresh(category)
        return {
            "id": category.id,
            "nama": category.nama,
            "deskripsi": category.deskripsi,
            "jumlahAsset": 0,
        }


@app.patch("/api/kategori/{category_id}")
async def update_category(category_id: int, payload: CategoryCreate):
    with SessionLocal() as db:
        category = db.get(AssetCategory, category_id)
        if not category:
            raise HTTPException(status_code=404, detail="Kategori tidak ditemukan")
        old_name = category.nama
        category.nama = payload.nama
        category.deskripsi = payload.deskripsi
        db.query(Asset).filter(Asset.kategori == old_name).update(
            {Asset.kategori: payload.nama}
        )
        db.commit()
        db.refresh(category)
        return {
            "id": category.id,
            "nama": category.nama,
            "deskripsi": category.deskripsi,
            "jumlahAsset": db.query(Asset).filter(
                Asset.kategori == category.nama
            ).count(),
        }


@app.delete("/api/kategori/{category_id}", status_code=204)
async def delete_category(category_id: int):
    with SessionLocal() as db:
        category = db.get(AssetCategory, category_id)
        if not category:
            raise HTTPException(status_code=404, detail="Kategori tidak ditemukan")
        used = db.query(Asset).filter(Asset.kategori == category.nama).count()
        if used:
            raise HTTPException(
                status_code=409,
                detail="Kategori masih digunakan oleh asset",
            )
        db.delete(category)
        db.commit()
        return Response(status_code=204)


# ------------------------------------------------------------------- Asset

@app.get("/api/assets")
async def list_assets():
    with SessionLocal() as db:
        assets = db.query(Asset).order_by(Asset.id.desc()).all()
        return [asset_to_dict(asset) for asset in assets]


@app.get("/api/assets/{kode}")
async def get_asset(kode: str):
    """Dipakai saat barcode/QR di-scan: ambil data satu asset berdasarkan kode."""
    kode = kode.strip().upper()
    with SessionLocal() as db:
        asset = db.query(Asset).filter(Asset.kode == kode).first()
        if not asset:
            raise HTTPException(status_code=404, detail="Asset tidak ditemukan")
        return asset_to_dict(asset)


@app.post("/api/assets", status_code=201)
async def create_asset(payload: AssetCreate):
    with SessionLocal() as db:
        codes = [row[0] for row in db.query(Asset.kode).all()]
        asset = Asset(
            nama=payload.nama,
            kode=next_code(codes, "AST"),
            kategori=payload.kategori,
            jumlah=payload.jumlah,
            status=payload.status,
        )
        db.add(asset)
        db.commit()
        db.refresh(asset)
        return asset_to_dict(asset)


@app.patch("/api/assets/{kode}")
async def update_asset(kode: str, payload: AssetUpdate):
    with SessionLocal() as db:
        asset = db.query(Asset).filter(Asset.kode == kode).first()
        if not asset:
            raise HTTPException(status_code=404, detail="Asset tidak ditemukan")
        asset.nama = payload.nama
        asset.kategori = payload.kategori
        asset.jumlah = payload.jumlah
        if payload.status:
            asset.status = payload.status
        db.commit()
        db.refresh(asset)
        return asset_to_dict(asset)


@app.delete("/api/assets/{kode}", status_code=204)
async def delete_asset(kode: str):
    with SessionLocal() as db:
        asset = db.query(Asset).filter(Asset.kode == kode).first()
        if not asset:
            raise HTTPException(status_code=404, detail="Asset tidak ditemukan")
        db.delete(asset)
        db.commit()
        return Response(status_code=204)


# -------------------------------------------------------------- Peminjaman

@app.get("/api/peminjaman")
async def list_loans():
    with SessionLocal() as db:
        loans = db.query(Loan).order_by(Loan.id.desc()).all()
        return [
            {
                "id": loan.id,
                "aset": loan.aset,
                "kode": loan.kode,
                "peminjam": loan.peminjam,
                "tanggalPinjam": loan.tanggal_pinjam,
                "jatuhTempo": loan.jatuh_tempo,
                "status": loan.status,
            }
            for loan in loans
        ]


@app.post("/api/peminjaman", status_code=201)
async def create_loan(payload: LoanCreate):
    if payload.jatuhTempo < payload.tanggalPinjam:
        raise HTTPException(
            status_code=422,
            detail="Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam",
        )
    with SessionLocal() as db:
        codes = [row[0] for row in db.query(Loan.kode).all()]
        loan = Loan(
            id=str(uuid.uuid4()),
            aset=payload.aset,
            kode=next_code(codes, "PJM"),
            peminjam=payload.peminjam,
            tanggal_pinjam=payload.tanggalPinjam,
            jatuh_tempo=payload.jatuhTempo,
            status="menunggu",
        )
        db.add(loan)
        db.commit()
        db.refresh(loan)
        return {
            "id": loan.id,
            "aset": loan.aset,
            "kode": loan.kode,
            "peminjam": loan.peminjam,
            "tanggalPinjam": loan.tanggal_pinjam,
            "jatuhTempo": loan.jatuh_tempo,
            "status": loan.status,
        }


@app.patch("/api/peminjaman/{loan_id}")
async def update_loan(loan_id: str, payload: LoanUpdate):
    with SessionLocal() as db:
        loan = db.get(Loan, loan_id)
        if not loan:
            raise HTTPException(status_code=404, detail="Peminjaman tidak ditemukan")
        loan.aset = payload.aset
        loan.peminjam = payload.peminjam
        loan.tanggal_pinjam = payload.tanggalPinjam
        loan.jatuh_tempo = payload.jatuhTempo
        if payload.status:
            loan.status = payload.status
        if loan.status == "dipinjam":
            ensure_return(db, loan)
        db.commit()
        db.refresh(loan)
        return {
            "id": loan.id,
            "aset": loan.aset,
            "kode": loan.kode,
            "peminjam": loan.peminjam,
            "tanggalPinjam": loan.tanggal_pinjam,
            "jatuhTempo": loan.jatuh_tempo,
            "status": loan.status,
        }


@app.delete("/api/peminjaman/{loan_id}", status_code=204)
async def delete_loan(loan_id: str):
    with SessionLocal() as db:
        loan = db.get(Loan, loan_id)
        if not loan:
            raise HTTPException(status_code=404, detail="Peminjaman tidak ditemukan")
        db.delete(loan)
        db.commit()
        return Response(status_code=204)


# ------------------------------------------------------------ Pengembalian

@app.get("/api/pengembalian")
async def list_returns():
    with SessionLocal() as db:
        items = db.query(AssetReturn).order_by(AssetReturn.id.desc()).all()
        return [return_to_dict(item) for item in items]


@app.post("/api/pengembalian/{return_id}/proses")
async def process_return(return_id: int):
    with SessionLocal() as db:
        item = db.get(AssetReturn, return_id)
        if not item:
            raise HTTPException(status_code=404, detail="Pengembalian tidak ditemukan")
        if item.status in ("maintenance", "dikembalikan"):
            raise HTTPException(status_code=409, detail="Pengembalian sudah diproses")

        item.status = "maintenance"
        item.tanggal_aktual = date.today().isoformat()
        db.query(Asset).filter(Asset.nama == item.nama_asset).update(
            {Asset.status: "perawatan"}
        )
        db.query(Loan).filter(Loan.kode == item.kode).update(
            {Loan.status: "dikembalikan"}
        )
        # Barang yang kembali langsung masuk pemeliharaan untuk dicek
        db.add(Pemeliharaan(
            pengembalian_id=item.id,
            kode=item.kode,
            nama_asset=item.nama_asset,
            jumlah=item.jumlah,
            tanggal_masuk=item.tanggal_aktual,
        ))
        db.commit()
        db.refresh(item)
        return return_to_dict(item)


@app.post("/api/pengembalian/{return_id}/selesai")
async def complete_return(return_id: int, payload: PengecekanCreate):
    pengecek = payload.pengecek.strip()
    catatan = payload.catatan.strip()
    if not pengecek:
        raise HTTPException(status_code=422, detail="Nama pengecek wajib diisi")
    if payload.kondisi != "baik" and not catatan:
        raise HTTPException(status_code=422, detail="Catatan wajib diisi jika rusak")

    with SessionLocal() as db:
        item = db.get(AssetReturn, return_id)
        if not item:
            raise HTTPException(status_code=404, detail="Pengembalian tidak ditemukan")
        if item.status != "maintenance":
            raise HTTPException(status_code=409, detail="Status bukan maintenance")

        item.status = "dikembalikan"
        db.add(HasilPengecekan(
            pengembalian_id=item.id,
            kondisi=payload.kondisi,
            catatan=catatan,
            pengecek=pengecek,
            tanggal_cek=date.today().isoformat(),
        ))
        db.query(Pemeliharaan).filter(Pemeliharaan.pengembalian_id == item.id).update({
            Pemeliharaan.status: "selesai" if payload.kondisi == "baik" else "rusak",
            Pemeliharaan.catatan: catatan,
        })
        db.flush()

        belum_selesai = db.query(Pemeliharaan).filter(
            Pemeliharaan.nama_asset == item.nama_asset,
            Pemeliharaan.status != "selesai",
        ).first()
        if payload.kondisi == "baik" and not belum_selesai:
            db.query(Asset).filter(Asset.nama == item.nama_asset).update(
                {Asset.status: "tersedia"}
            )
        db.commit()
        db.refresh(item)
        return return_to_dict(item)


# ------------------------------------------------------------ Pemeliharaan

@app.get("/api/pemeliharaan")
async def list_maintenance():
    with SessionLocal() as db:
        items = db.query(Pemeliharaan).order_by(Pemeliharaan.id.desc()).all()
        return [maintenance_to_dict(item) for item in items]


@app.patch("/api/pemeliharaan/{item_id}")
async def update_maintenance(item_id: int, payload: PemeliharaanUpdate):
    with SessionLocal() as db:
        item = db.get(Pemeliharaan, item_id)
        if not item:
            raise HTTPException(status_code=404, detail="Data tidak ditemukan")
        item.status = payload.status
        item.catatan = payload.catatan
        if item.status == "selesai":
            db.flush()
            db.query(AssetReturn).filter(
                AssetReturn.id == item.pengembalian_id
            ).update({AssetReturn.status: "dikembalikan"})

            belum_selesai = db.query(Pemeliharaan).filter(
                Pemeliharaan.nama_asset == item.nama_asset,
                Pemeliharaan.status != "selesai",
            ).first()
            if not belum_selesai:
                db.query(Asset).filter(Asset.nama == item.nama_asset).update(
                    {Asset.status: "tersedia"}
                )
        db.commit()
        db.refresh(item)
        return maintenance_to_dict(item)


# ------------------------------------------------------------------- Proxy
# Harus tetap paling bawah: menangkap semua path yang tidak cocok dengan route di atas.

@app.api_route(
    "/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
)
async def proxy(path: str, request: Request) -> Response:
    started = time.perf_counter()
    headers = dict(request.headers)
    body = await request.body()
    response = await upstream_request(
        request.method,
        path,
        headers=headers,
        content=body if body else None,
        query=request.url.query,
    )
    duration_ms = (time.perf_counter() - started) * 1000
    response.headers["X-Backend-Duration-Ms"] = f"{duration_ms:.2f}"

    try:
        with SessionLocal() as db:
            db.add(
                AuditLog(
                    method=request.method,
                    path=f"/{path}",
                    status_code=response.status_code,
                    duration_ms=duration_ms,
                )
            )
            db.commit()
    except Exception as exc:
        logger.warning("Gagal menyimpan audit log: %s", exc)

    return response
