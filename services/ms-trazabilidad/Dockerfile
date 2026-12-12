FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 ECORAEE_MATH=/app/math
WORKDIR /app
COPY infrastructure/certificates/rds-global-bundle.pem /tmp/rds-global-bundle.pem
RUN cat /tmp/rds-global-bundle.pem >> /etc/ssl/certs/ca-certificates.crt && rm /tmp/rds-global-bundle.pem
COPY backend/requirements.txt .
COPY backend/wheels/ /tmp/wheels/
RUN if ls /tmp/wheels/*.whl >/dev/null 2>&1; then pip install --no-index --find-links /tmp/wheels -r requirements.txt; else pip install -r requirements.txt; fi && rm -rf /tmp/wheels
COPY backend/app /app/app
COPY backend/mcp_server /app/mcp_server
COPY math/ecoraee_flujo.py /app/math/ecoraee_flujo.py
COPY services /app/services
RUN useradd --uid 10001 --no-create-home ecoraee && mkdir /app/almacen && chown ecoraee /app/almacen
USER ecoraee
EXPOSE 8000
CMD ["uvicorn", "services.ms-trazabilidad.main:app", "--host", "0.0.0.0", "--port", "8000"]
