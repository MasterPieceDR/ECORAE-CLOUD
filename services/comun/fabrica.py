"""Construcción compartida de APIs con los mismos contratos que el monolito."""
import asyncio
import os
from contextlib import asynccontextmanager
from fastapi import APIRouter, FastAPI
from app.main import app as monolito, vida, contexto_peticion
from app.config import config
from app.rutas import asistente, auth, capacitacion, catalogo, documentos, evidencias, general, gobierno, objetos, prediccion, red, verificacion
from fastapi.middleware.cors import CORSMiddleware

PREFIJOS = {'identidad': ['/auth', '/auditoria', '/gobierno', '/usuarios', '/solicitudes-rol'], 'inventario': ['/objetos', '/tareas', '/lotes', '/catalogo', '/catalogos', '/glosario', '/documentos'], 'trazabilidad': ['/evidencias', '/verificacion', '/almacen', '/capacitacion'], 'analitica': ['/red', '/prediccion', '/tablero', '/indicadores', '/asistente']}


def crear(nombre: str) -> FastAPI:
    @asynccontextmanager
    async def ciclo(api):
        async with vida(api):
            tarea = None
            if nombre == "inventario" and os.getenv("MS_OUTBOX_ENABLED") == "true":
                from services.comun.mensajeria import despachar
                tarea = asyncio.create_task(despachar())
            elif nombre == "trazabilidad" and os.getenv("MS_QUEUE_URL"):
                from services.comun.mensajeria import consumir
                tarea = asyncio.create_task(consumir())
            try:
                yield
            finally:
                if tarea:
                    tarea.cancel()
                    try:
                        await tarea
                    except asyncio.CancelledError:
                        pass
    api = FastAPI(title="EcoRAEE " + nombre, version=config().version, lifespan=ciclo,
                  docs_url=None, redoc_url=None, openapi_url=None)
    api.add_middleware(CORSMiddleware, allow_origins=config().origenes, allow_credentials=False,
                       allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
                       allow_headers=["Authorization", "Content-Type", "X-Request-ID"], expose_headers=["X-Request-ID"])
    api.middleware("http")(contexto_peticion)
    api.exception_handlers.update(monolito.exception_handlers)
    seleccion = APIRouter()
    for modulo in (general, auth, catalogo, objetos, prediccion, documentos, evidencias, red, capacitacion, gobierno, asistente, verificacion):
        for ruta in modulo.router.routes:
            path = ruta.path
            if path == "/salud" or any(path == prefijo or path.startswith(prefijo + "/") for prefijo in PREFIJOS[nombre]):
                seleccion.routes.append(ruta)
    api.include_router(seleccion, prefix="/api/v1")
    return api
