from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    upstream: str


class LoginRequest(BaseModel):
    email: str = Field(min_length=1)
    password: str = Field(min_length=1)


class MfaVerifyRequest(BaseModel):
    code: str
    challenge_token: str
    client_type: str = "web"
    client_id: str | None = None
    client_secret: str | None = None


class CategoryCreate(BaseModel):
    nama: str = Field(min_length=1, max_length=60)
    deskripsi: str = ""


class AssetCreate(BaseModel):
    nama: str = Field(min_length=1, max_length=60)
    kategori: str = Field(min_length=1, max_length=60)
    jumlah: int = Field(ge=1)
    status: str = "tersedia"
    gambar: str | None = Field(default=None, max_length=2_000_000)


class AssetUpdate(BaseModel):
    nama: str = Field(min_length=1, max_length=60)
    kategori: str = Field(min_length=1, max_length=60)
    jumlah: int = Field(ge=1)
    status: str | None = None
    gambar: str | None = Field(default=None, max_length=2_000_000)


class LoanCreate(BaseModel):
    aset: str = Field(min_length=1, max_length=60)
    peminjam: str = Field(min_length=1, max_length=100)
    tanggalPinjam: str = Field(min_length=10, max_length=10)
    jatuhTempo: str = Field(min_length=10, max_length=10)


class LoanUpdate(BaseModel):
    aset: str = Field(min_length=1, max_length=60)
    peminjam: str = Field(min_length=1, max_length=100)
    tanggalPinjam: str = Field(min_length=10, max_length=10)
    jatuhTempo: str = Field(min_length=10, max_length=10)
    status: str | None = None
