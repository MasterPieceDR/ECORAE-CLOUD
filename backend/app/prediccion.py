"""Suavizado exponencial doble de Holt con validación temporal."""
from math import sqrt


def _ajustar(serie, alfa, beta):
    nivel, tendencia = float(serie[0]), float(serie[1] - serie[0])
    residuos = []
    for valor in serie[1:]:
        residuos.append(float(valor) - (nivel + tendencia))
        anterior = nivel
        nivel = alfa * valor + (1 - alfa) * (nivel + tendencia)
        tendencia = beta * (nivel - anterior) + (1 - beta) * tendencia
    return nivel, tendencia, residuos


def holt(serie, semanas=8):
    if len(serie) < 8 or semanas < 1:
        raise ValueError("Se necesitan al menos ocho semanas de historia")
    valores = [float(x) for x in serie]
    entrenamiento, validacion = valores[:-4], valores[-4:]
    mejor = None
    for a in (0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9):
        for b in (0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9):
            nivel, tendencia, _ = _ajustar(entrenamiento, a, b)
            error = sum((v - (nivel + (i + 1) * tendencia)) ** 2 for i, v in enumerate(validacion))
            if mejor is None or error < mejor[0]:
                mejor = (error, a, b, nivel, tendencia)
    _, a, b, nivel, tendencia = mejor
    errores = [abs(v - (nivel + (i + 1) * tendencia)) / abs(v) for i, v in enumerate(validacion) if v != 0]
    mape = round(100 * sum(errores) / len(errores), 2) if errores else None
    nivel, tendencia, residuos = _ajustar(valores, a, b)
    sigma = sqrt(sum(x*x for x in residuos) / len(residuos))
    pronostico = []
    for h in range(1, semanas + 1):
        centro = max(0, nivel + h * tendencia)
        margen = 1.28155 * sigma * sqrt(h)
        pronostico.append({"valor": round(centro, 2), "inferior": round(max(0, centro-margen), 2), "superior": round(centro+margen, 2)})
    return {"parametros": {"alfa": a, "beta": b}, "mape": mape, "pronostico": pronostico}


def _ingenuo(serie, horizonte, periodo):
    residuos = [serie[i] - serie[i-periodo] for i in range(periodo, len(serie))]
    return [max(0, serie[-periodo + (i % periodo)]) for i in range(horizonte)], residuos


def _hw_ajustar(serie, periodo, alfa, beta, gamma, phi):
    nivel = sum(serie[:periodo]) / periodo
    tendencia = (sum(serie[periodo:2*periodo]) / periodo - nivel) / periodo
    estacion = [x - nivel for x in serie[:periodo]]
    residuos = []
    for i in range(2 * periodo, len(serie)):
        anterior = nivel
        base = nivel + phi * tendencia
        residuos.append(serie[i] - base - estacion[i % periodo])
        nivel = alfa * (serie[i] - estacion[i % periodo]) + (1-alfa) * base
        tendencia = beta * (nivel-anterior) + (1-beta) * phi * tendencia
        estacion[i % periodo] = gamma * (serie[i]-nivel) + (1-gamma) * estacion[i % periodo]
    return nivel, tendencia, estacion, residuos


def _hw(serie, horizonte, periodo):
    mejor = None
    for a in (0.1, 0.3, 0.5, 0.7, 0.9):
        for b in (0.1, 0.3, 0.5, 0.7, 0.9):
            for g in (0.1, 0.3, 0.5, 0.7, 0.9):
                for phi in (0.8, 0.9, 0.98):
                    ajuste = _hw_ajustar(serie, periodo, a, b, g, phi)
                    error = sum(x*x for x in ajuste[3])
                    if mejor is None or error < mejor[0]:
                        mejor = (error, phi, ajuste)
    _, phi, (nivel, tendencia, estacion, residuos) = mejor
    return [max(0, nivel + tendencia * sum(phi**j for j in range(1, h+1)) + estacion[(len(serie)+h-1) % periodo])
            for h in range(1, horizonte+1)], residuos


def seleccionar_modelo(serie, horizonte, periodo=4):
    """Compara dos orígenes móviles de cuatro trimestres, sin filtrar datos futuros."""
    valores = [float(x) for x in serie]
    if periodo != 4 or len(valores) < 16 or horizonte < 1:
        raise ValueError('Se requieren al menos 16 observaciones trimestrales y horizonte positivo')
    def calcular(nombre, entrenamiento, h):
        if nombre == 'Estacional ingenuo':
            return _ingenuo(entrenamiento, h, periodo)
        if nombre == 'Holt':
            r = holt(entrenamiento, h)
            _, _, residuos = _ajustar(entrenamiento, r['parametros']['alfa'], r['parametros']['beta'])
            return [p['valor'] for p in r['pronostico']], residuos
        return _hw(entrenamiento, h, periodo)
    nombres = ('Estacional ingenuo', 'Holt', 'Holt-Winters amortiguado')
    comparacion = []
    for nombre in nombres:
        errores = []
        for corte in (8, 4):
            previsto, _ = calcular(nombre, valores[:-corte], 4)
            errores.extend(abs(real-pred)/abs(real) for real, pred in zip(valores[-corte:][:4], previsto) if real != 0)
        if not errores:
            raise ValueError('MAPE no definido para valores reales cero')
        comparacion.append({'modelo': nombre, 'mape': round(100 * sum(errores) / len(errores), 2)})
    elegido = min(comparacion, key=lambda x: x['mape'])['modelo']
    centros, residuos = calcular(elegido, valores, horizonte)
    sigma = sqrt(sum(x*x for x in residuos) / len(residuos))
    pronostico = []
    for i, centro in enumerate(centros, 1):
        margen = 1.28155 * sigma * sqrt(i)
        pronostico.append({'valor': round(centro, 2), 'inferior': round(max(0, centro-margen), 2), 'superior': round(centro+margen, 2)})
    return {'comparacion': comparacion, 'modelo_elegido': elegido, 'pronostico': pronostico}
