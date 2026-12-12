"""Proyección aislada de recolección."""
import logging
from datetime import timedelta
from typing import Literal
from fastapi import APIRouter, Depends, Query
from ..seguridad import sesion, perfil, Sesion
from ..errores import ErrorAPI
from ..prediccion import holt, seleccionar_modelo

router = APIRouter(prefix="/prediccion", tags=["Predicción"])
log = logging.getLogger(__name__)

@router.get("/recoleccion")
async def recoleccion(categoria: str | None = None, semanas: int = Query(8, ge=1, le=52), medida: Literal["equipos", "peso"] = "equipos", s: Sesion = Depends(sesion)):
    async with s.tx() as conn:
        p = await perfil(conn)
        if not any(p.rol(r) for r in ("ADMINISTRADOR", "COORDINADOR_LOGISTICO", "COMITE_ARQUITECTURA", "AUDITOR")):
            raise ErrorAPI(403, "No tienes permiso para consultar la proyección", "EC403")
    try:
        async with s.tx() as conn:
            filas = await conn.fetch("""WITH datos AS (
                SELECT fuente, semana, sum(equipos) equipos, sum(peso_kg) peso
                FROM api.v1_serie_recoleccion
                WHERE ($1::text IS NULL OR categoria=$1)
                  AND semana <= date_trunc('week', current_timestamp AT TIME ZONE 'America/Guayaquil')::date
                GROUP BY fuente, semana
            ), limites AS (SELECT fuente, min(semana) inicio, max(semana) fin FROM datos GROUP BY fuente)
            SELECT limites.fuente, serie.semana::date AS semana,
                   coalesce(datos.equipos, 0) equipos, coalesce(datos.peso, 0) peso,
                   serie.semana::date < date_trunc('week', current_timestamp AT TIME ZONE 'America/Guayaquil')::date AS completa
            FROM limites CROSS JOIN LATERAL generate_series(
                inicio::timestamp,
                greatest(fin::timestamp, date_trunc('week', current_timestamp AT TIME ZONE 'America/Guayaquil') - interval '1 week'),
                interval '1 week') serie(semana)
            LEFT JOIN datos ON datos.fuente=limites.fuente AND datos.semana=serie.semana::date
            ORDER BY limites.fuente, serie.semana""", categoria)
        series = {fuente: [f for f in filas if f["fuente"] == fuente]
                  for fuente in ("RED_HISTORICO", "PLATAFORMA")}
        completas = {fuente: [f for f in registros if f["completa"]] for fuente, registros in series.items()}
        fuente = "RED_HISTORICO" if completas["RED_HISTORICO"] else "PLATAFORMA"
        entrenamiento = completas[fuente]
        def puntos(registros):
            return [{"semana": f["semana"].isoformat(), "valor": float(f[medida])} for f in registros]
        historia = puntos(entrenamiento)
        plataforma = puntos(series["PLATAFORMA"])
        resultado = holt([x["valor"] for x in historia], semanas)
        for i, punto in enumerate(resultado["pronostico"], 1):
            punto["semana"] = (entrenamiento[-1]["semana"] + timedelta(weeks=i)).isoformat()
        nota = ("El modelo se entrenó con el histórico sintético de demostración de la red."
                if fuente == "RED_HISTORICO" else "El modelo se entrenó con las recepciones registradas en la plataforma.")
        return {"disponible": True, "metodo": "Holt", **resultado, "fuente_modelo": fuente,
                "historia": historia, "plataforma": plataforma, "nota": nota + " Banda aproximada del 80 %."}
    except Exception:
        log.exception("No se pudo calcular la proyección")
        return {"disponible": False, "metodo": "Holt", "parametros": {}, "fuente_modelo": None, "historia": [], "plataforma": [], "pronostico": [], "mape": None, "nota": "No hay datos suficientes o la proyección no está disponible."}


@router.get('/referencia')
async def referencia(categoria: Literal['TODAS', 'TIC', 'MONITOR', 'PEQ_ELECTRO'] = 'TODAS',
                     trimestres: int = Query(4, ge=4, le=8), s: Sesion = Depends(sesion)):
    async with s.tx() as conn:
        p = await perfil(conn)
        if not any(p.rol(r) for r in ('ADMINISTRADOR', 'COORDINADOR_LOGISTICO', 'COMITE_ARQUITECTURA', 'AUDITOR')):
            raise ErrorAPI(403, 'No tienes permiso para consultar la proyección', 'EC403')
    fuente = {'texto': 'Environment Agency, WEEE collected in the UK (RAEE doméstico, Total separately collected)',
              'url': 'https://www.gov.uk/government/statistical-data-sets/waste-electrical-and-electronic-equipment-weee-in-the-uk',
              'licencia': 'Open Government Licence v3.0'}
    nota = ('Referencia real del Reino Unido: Ecuador no publica series abiertas comparables. '
            'TODAS suma únicamente las tres categorías mapeadas. Banda aproximada del 80 % basada en residuos.')
    try:
        async with s.tx() as conn:
            filas = await conn.fetch("""SELECT anio, trimestre, sum(toneladas) valor, count(*) n
                FROM api.v1_referencia_raee WHERE categoria_app IS NOT NULL
                  AND ($1::text = 'TODAS' OR categoria_app = $1)
                GROUP BY anio, trimestre ORDER BY anio, trimestre""", categoria)
        esperado = 3 if categoria == 'TODAS' else 1
        if any(f['n'] != esperado for f in filas) or any(
            (b['anio'] * 4 + b['trimestre']) != (a['anio'] * 4 + a['trimestre'] + 1)
            for a, b in zip(filas, filas[1:])):
            raise ValueError('Serie incompleta')
        historia = [{'periodo': f"{f['anio']}-T{f['trimestre']}", 'valor': float(f['valor'])} for f in filas]
        resultado = seleccionar_modelo([x['valor'] for x in historia], trimestres)
        ultimo = filas[-1]['anio'] * 4 + filas[-1]['trimestre'] - 1
        for i, punto in enumerate(resultado['pronostico'], 1):
            anio, trimestre = divmod(ultimo + i, 4)
            punto['periodo'] = f'{anio}-T{trimestre+1}'
        return {'disponible': True, 'fuente': fuente, 'unidad': 't/trimestre', 'historia': historia, **resultado, 'nota': nota}
    except Exception:
        log.exception('No se pudo calcular el pronóstico de referencia')
        return {'disponible': False, 'fuente': fuente, 'unidad': 't/trimestre', 'historia': [],
                'comparacion': [], 'modelo_elegido': None, 'pronostico': [], 'nota': 'La referencia no está disponible. ' + nota}
