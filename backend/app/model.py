from sqlalchemy import Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.mysql import MEDIUMTEXT

from app.db import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    method: Mapped[str] = mapped_column(String(10), nullable=False)
    path: Mapped[str] = mapped_column(String(1000), nullable=False)
    status_code: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_ms: Mapped[float] = mapped_column(Float, nullable=False)


class AssetCategory(Base):
    __tablename__ = "asset_categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nama: Mapped[str] = mapped_column(String(60), nullable=False, unique=True)
    deskripsi: Mapped[str] = mapped_column(Text, nullable=False, default="")


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nama: Mapped[str] = mapped_column(String(60), nullable=False)
    kode: Mapped[str] = mapped_column(String(30), nullable=False, unique=True)
    kategori: Mapped[str] = mapped_column(String(60), nullable=False)
    jumlah: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    gambar: Mapped[str | None] = mapped_column(
        Text().with_variant(MEDIUMTEXT(), "mysql", "mariadb"), nullable=True
    )


class Loan(Base):
    __tablename__ = "asset_loans"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    aset: Mapped[str] = mapped_column(String(60), nullable=False)
    kode: Mapped[str] = mapped_column(String(30), nullable=False, unique=True)
    peminjam: Mapped[str] = mapped_column(String(100), nullable=False)
    tanggal_pinjam: Mapped[str] = mapped_column(String(10), nullable=False)
    jatuh_tempo: Mapped[str] = mapped_column(String(10), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)


class AssetReturn(Base):
    __tablename__ = "asset_returns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    kode: Mapped[str] = mapped_column(String(30), nullable=False)
    nama_peminjam: Mapped[str] = mapped_column(String(100), nullable=False)
    nama_asset: Mapped[str] = mapped_column(String(60), nullable=False)
    jumlah: Mapped[int] = mapped_column(Integer, nullable=False)
    tanggal_pinjam: Mapped[str] = mapped_column(String(10), nullable=False)
    tanggal_kembali: Mapped[str] = mapped_column(String(10), nullable=False)
    tanggal_aktual: Mapped[str] = mapped_column(String(10), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)


class Pemeliharaan(Base):
    __tablename__ = "pemeliharaan"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    pengembalian_id: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    kode: Mapped[str] = mapped_column(String(30), nullable=False)
    nama_asset: Mapped[str] = mapped_column(String(60), nullable=False)
    jumlah: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pengecekan")
    catatan: Mapped[str | None] = mapped_column(Text, nullable=True)
    tanggal_masuk: Mapped[str] = mapped_column(String(10), nullable=False)


class HasilPengecekan(Base):
    __tablename__ = "hasil_pengecekan"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    pengembalian_id: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    kondisi: Mapped[str] = mapped_column(String(20), nullable=False)
    catatan: Mapped[str] = mapped_column(Text, nullable=False, default="")
    pengecek: Mapped[str] = mapped_column(String(100), nullable=False)
    tanggal_cek: Mapped[str] = mapped_column(String(10), nullable=False)
