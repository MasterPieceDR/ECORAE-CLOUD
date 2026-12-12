"""Outbox transaccional y consumidor SQS con deduplicación persistente."""
import asyncio
import json
import logging
import os

import boto3
from botocore.config import Config
from app import db

log = logging.getLogger("ecoraee.mensajeria")


def cliente(servicio):
    return boto3.client(servicio, region_name=os.getenv("AWS_REGION", "us-east-1"),
                        endpoint_url=os.getenv("AWS_ENDPOINT_URL") or None,
                        config=Config(connect_timeout=3, read_timeout=25, retries={"max_attempts": 3}))


async def publicar_uno(sns):
    async with db.pool("api").acquire() as conn:
        async with conn.transaction():
            fila = await conn.fetchrow("SELECT id, tipo, datos, request_id FROM ms.outbox WHERE publicado_en IS NULL ORDER BY creado_en FOR UPDATE SKIP LOCKED LIMIT 1")
            if not fila:
                return False
            evento = {"id": str(fila["id"]), "tipo": fila["tipo"], "datos": fila["datos"], "request_id": fila["request_id"]}
            await asyncio.to_thread(sns.publish, TopicArn=os.environ["MS_TOPIC_ARN"], Message=json.dumps(evento, ensure_ascii=False))
            await conn.execute("UPDATE ms.outbox SET publicado_en=now() WHERE id=$1::uuid", evento["id"])
            log.info("evento publicado", extra={"extra": {"evento_id": evento["id"], "request_id": evento["request_id"]}})
            return True


async def procesar(sqs, mensaje):
    evento = json.loads(mensaje["Body"])
    if not all(evento.get(k) for k in ("id", "tipo", "datos", "request_id")):
        raise ValueError("evento incompleto")
    async with db.pool("api").acquire() as conn:
        async with conn.transaction():
            insertado = await conn.fetchval("""INSERT INTO ms.evento_procesado (id,tipo,documento,request_id)
                VALUES ($1::uuid,$2,$3,$4) ON CONFLICT (id) DO NOTHING RETURNING id""",
                evento["id"], evento["tipo"], evento["datos"]["documento"], evento["request_id"])
    if insertado:
        log.info("evento procesado", extra={"extra": {"evento_id": evento["id"], "tipo": evento["tipo"],
                 "documento": evento["datos"]["documento"], "request_id": evento["request_id"]}})
    await asyncio.to_thread(sqs.delete_message, QueueUrl=os.environ["MS_QUEUE_URL"], ReceiptHandle=mensaje["ReceiptHandle"])


async def despachar():
    sns = cliente("sns")
    while True:
        try:
            if not await publicar_uno(sns):
                await asyncio.sleep(2)
        except Exception:
            log.exception("fallo publicando outbox; se reintentará")
            await asyncio.sleep(5)


async def consumir():
    sqs = cliente("sqs")
    while True:
        try:
            respuesta = await asyncio.to_thread(sqs.receive_message, QueueUrl=os.environ["MS_QUEUE_URL"],
                                                WaitTimeSeconds=20, MaxNumberOfMessages=10)
            for mensaje in respuesta.get("Messages", []):
                try:
                    await procesar(sqs, mensaje)
                except Exception:
                    # Sin delete: SQS reintentará y moverá a DLQ después de 3 recepciones.
                    log.exception("fallo procesando mensaje", extra={"extra": {"message_id": mensaje.get("MessageId")}})
        except Exception:
            log.exception("fallo al recibir SQS; se reintentará")
            await asyncio.sleep(5)
