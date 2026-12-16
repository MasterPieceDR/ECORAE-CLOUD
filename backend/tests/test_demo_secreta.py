"""Ruta secreta de las cuentas de demostración (producción con DEMO_SECRET_ARN)."""
import pytest

from app.config import config


@pytest.mark.asyncio
async def test_demo_sin_llave_publica_en_desarrollo(cliente):
    r = await cliente.get("/auth/demo")
    assert r.status_code == 200 and r.json()["habilitado"] is True


@pytest.mark.asyncio
async def test_demo_con_llave_solo_por_ruta_secreta(cliente, monkeypatch):
    c = config()
    monkeypatch.setattr(c, "demo_llave", "llave-secreta-de-prueba-0123456789")
    monkeypatch.setattr(c, "demo_clave", "Clave-evaluacion-1234")
    r = await cliente.get("/auth/demo")
    assert r.json() == {"habilitado": False, "cuentas": []}
    r = await cliente.post("/auth/demo", json={"llave": "llave-incorrecta-000"})
    assert r.status_code == 404
    r = await cliente.post("/auth/demo", json={"llave": "llave-secreta-de-prueba-0123456789"})
    assert r.status_code == 200
    datos = r.json()
    assert datos["habilitado"] is True and datos["clave"] == "Clave-evaluacion-1234" and len(datos["cuentas"]) == 15
