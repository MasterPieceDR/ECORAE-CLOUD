import importlib.util
import sys
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from services.comun.fabrica import crear
from app import db, eventos

@pytest.mark.parametrize("nombre,ruta,ajena", [
    ("identidad", "/api/v1/auth/login", "/api/v1/documentos"),
    ("inventario", "/api/v1/documentos", "/api/v1/auth/login"),
    ("trazabilidad", "/api/v1/evidencias/subida", "/api/v1/red"),
    ("analitica", "/api/v1/red", "/api/v1/usuarios"),
])
def test_rutas_por_servicio(nombre, ruta, ajena, monkeypatch):
    app = crear(nombre)
    rutas = app.openapi()["paths"]
    assert ruta in rutas and ajena not in rutas
    conexion = MagicMock()
    conexion.fetchval = AsyncMock(return_value=1)
    adquisicion = MagicMock()
    adquisicion.__aenter__ = AsyncMock(return_value=conexion)
    adquisicion.__aexit__ = AsyncMock(return_value=False)
    pool = MagicMock()
    pool.acquire.return_value = adquisicion
    monkeypatch.setattr(db, "pool", lambda _: pool)
    cliente = TestClient(app)
    assert cliente.get("/api/v1/salud").status_code == 200
    assert cliente.get(ajena).status_code == 404



@pytest.mark.asyncio
async def test_mensajeria_idempotente(monkeypatch):
    import json
    from services.comun import mensajeria
    monkeypatch.setenv("MS_QUEUE_URL", "http://cola")
    conexion = MagicMock()
    conexion.fetchval = AsyncMock(side_effect=["evento", None])
    tx = MagicMock()
    tx.__aenter__ = AsyncMock(return_value=conexion)
    tx.__aexit__ = AsyncMock(return_value=False)
    conexion.transaction.return_value = tx
    pool = MagicMock()
    pool.acquire.return_value = tx
    monkeypatch.setattr(db, "pool", lambda _: pool)
    sqs = MagicMock()
    evento = {"id": "00000000-0000-0000-0000-000000000001", "tipo": "transferencia.enviada", "datos": {"documento": "123"}, "request_id": "req-123"}
    mensaje = {"Body": json.dumps(evento), "ReceiptHandle": "recibo"}
    await mensajeria.procesar(sqs, mensaje)
    await mensajeria.procesar(sqs, mensaje)
    assert conexion.fetchval.await_count == 2
    assert sqs.delete_message.call_count == 2
    assert conexion.fetchval.call_args.args[-1] == "req-123"


@pytest.mark.asyncio
async def test_mensaje_erroneo_no_se_borra(monkeypatch):
    from services.comun import mensajeria
    monkeypatch.setenv("MS_QUEUE_URL", "http://cola")
    sqs = MagicMock()
    with pytest.raises(ValueError):
        await mensajeria.procesar(sqs, {"Body": "{}", "ReceiptHandle": "recibo"})
    sqs.delete_message.assert_not_called()


@pytest.mark.asyncio
async def test_publicacion_outbox(monkeypatch):
    import json
    from services.comun import mensajeria
    monkeypatch.setenv("MS_TOPIC_ARN", "arn:aws:sns:us-east-1:000000000000:transferencias")
    conexion = MagicMock()
    conexion.fetchrow = AsyncMock(return_value={"id": "00000000-0000-0000-0000-000000000001", "tipo": "transferencia.enviada", "datos": {"documento": "doc"}, "request_id": "r1"})
    conexion.execute = AsyncMock()
    tx = MagicMock()
    tx.__aenter__ = AsyncMock(return_value=conexion)
    tx.__aexit__ = AsyncMock(return_value=False)
    conexion.transaction.return_value = tx
    pool = MagicMock()
    pool.acquire.return_value = tx
    monkeypatch.setattr(db, "pool", lambda _: pool)
    sns = MagicMock()
    assert await mensajeria.publicar_uno(sns)
    assert json.loads(sns.publish.call_args.kwargs["Message"])["request_id"] == "r1"
    conexion.execute.assert_awaited_once()
