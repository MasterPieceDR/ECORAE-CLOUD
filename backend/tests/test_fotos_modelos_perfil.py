import hashlib
import pytest
from conftest import png_limpio

pytestmark = pytest.mark.asyncio


async def test_catalogo_cubre_categorias_hoja(actores):
    actor = actores['coordinador']
    cats = (await actor.get('/catalogos')).json()['categorias']
    hojas = [c for c in cats if not any(x['ruta'].startswith(c['ruta'] + '.') for x in cats)]
    for categoria in hojas:
        if categoria['codigo'] == 'OTRO':  # equipo sin identificar: se registra con modelo libre
            continue
        r = await actor.get('/catalogo/modelos', params={'categoria': categoria['codigo']})
        assert r.status_code == 200, r.text
        modelos = [m for m in r.json() if m['marca'] in {'NOVA', 'AURORA', 'VECTRA'}]
        assert len(modelos) >= 6
        assert all(m['serie_prefijo'] and m['serie_longitud'] and m['peso_kg'] for m in modelos)


async def test_disponibilidad_serie_y_patron(actores):
    actor = actores['gen.universidad']
    modelos = (await actor.get('/catalogo/modelos', params={'categoria': 'PORTATIL'})).json()
    modelo = next(m for m in modelos if m['marca'] == 'NOVA')
    r = await actor.get('/objetos/serie-disponible', params={'serie': 'NOVA12345678'})
    assert r.status_code == 200 and r.json()['valida']
    r = await actor.post('/objetos/dispositivos', {'categoria':'PORTATIL', 'marca':'NOVA', 'modelo_uid':modelo['uid'], 'peso_kg':2, 'contiene_almacenamiento':True, 'numero_serie':'INCORRECTA123', 'anio':2024, 'atributos':{'ram_gb':8,'almacenamiento_gb':256}})
    assert r.status_code == 422


async def test_foto_perfil_y_limites(actores):
    actor = actores['gen.universidad']
    assert (await actor.post('/auth/foto/subida', {'mime':'image/png','tamano':2 * 1024 * 1024 + 1})).status_code == 422
    imagen = png_limpio()
    r = await actor.post('/auth/foto/subida', {'mime':'image/png','tamano':len(imagen)})
    assert r.status_code == 200, r.text
    subida = r.json()
    r = await actor.c.put(subida['url'].removeprefix('/api/v1'), content=imagen, headers={'Content-Type':'image/png'})
    assert r.status_code == 200
    datos = {'clave':subida['clave'],'mime':'image/png','tamano':len(imagen),'sha256':hashlib.sha256(imagen).hexdigest()}
    r = await actor.put('/auth/foto', datos)
    assert r.status_code == 200, r.text
    perfil = await actor.get('/auth/me')
    assert '/almacen/' in perfil.json()['foto_url']
    r = await actor.put('/auth/avatar', {'numero': 2})
    assert r.status_code == 200
    assert (await actor.get('/auth/me')).json()['foto_url'] == '/avatares/avatar2.svg'


async def test_registro_sin_marca_ni_modelo(actores):
    import uuid
    actor = actores['gen.universidad']
    r = await actor.post('/objetos/dispositivos', json={'categoria': 'OTRO', 'peso_kg': 1, 'marca': None, 'modelo_uid': None,
                                                         'modelo': 'Parlante sin etiqueta', 'numero_serie': None, 'atributos': {}})
    assert r.status_code in (200, 201), r.text
    r = await actor.post('/objetos/dispositivos', json={'categoria': 'CELULAR', 'peso_kg': 0.2, 'marca': None, 'modelo_uid': None,
                                                         'modelo': None, 'numero_serie': 'SN' + uuid.uuid4().hex[:10].upper(),
                                                         'atributos': {}})
    assert r.status_code in (200, 201), r.text


async def test_codigo_unico_entre_organizaciones(actores):
    import uuid
    codigos = []
    for nombre in ('gen.universidad', 'gen.municipio', 'gen.universidad'):
        r = await actores[nombre].post('/objetos/dispositivos', json={
            'categoria': 'MONITOR', 'peso_kg': 4, 'marca': None, 'modelo_uid': None, 'modelo': None,
            'numero_serie': 'SN' + uuid.uuid4().hex[:10].upper(), 'atributos': {'pulgadas': 24}})
        assert r.status_code in (200, 201), r.text
        codigos.append(r.json()['codigo'])
    assert len(set(codigos)) == 3, codigos
    assert all(c.startswith('MON-') for c in codigos)
