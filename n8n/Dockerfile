# Imagen de n8n para Chispa (ECS Fargate). Construir desde la raíz: docker build -f n8n/Dockerfile .
FROM n8nio/n8n:3.5.5
COPY --chown=node:node n8n/bot_ecoraee.json n8n/preparar.js n8n/arranque.sh /importar/
USER root
RUN chmod 0555 /importar/arranque.sh
USER node
ENV N8N_PORT=8000 \
    N8N_DIAGNOSTICS_ENABLED=false \
    N8N_PERSONALIZATION_ENABLED=false \
    N8N_VERSION_NOTIFICATIONS_ENABLED=false \
    N8N_TEMPLATES_ENABLED=false \
    N8N_BLOCK_ENV_ACCESS_IN_NODE=false \
    N8N_DISABLE_UI=true \
    N8N_PUBLIC_API_DISABLED=true \
    GENERIC_TIMEZONE=America/Guayaquil
EXPOSE 8000
ENTRYPOINT ["/importar/arranque.sh"]
