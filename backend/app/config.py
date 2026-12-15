from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "MYTMA Python Backend"
    app_version: str = "1.0.0"

    erp_upstream_url: str = "https://erp.tma.web.id"
    upstream_timeout: float = 30.0

    api_client_id: str = ""
    api_client_secret: str = ""

    database_url: str = (
        "mysql+pymysql://tema:tema-password@tema-mysql:3306/tema"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
