"""Genera el diagrama de arquitectura final (Parte III) en formato draw.io con íconos oficiales de AWS (aws4).

Lucidchart lo importa con: Archivo > Importar > draw.io (.drawio/.xml), conservando los íconos de AWS.
Uso: python docs/aws/generar_drawio.py  ->  docs/aws/arquitectura_final_parte3.drawio
"""
from pathlib import Path
from xml.sax.saxutils import escape

SALIDA = Path(__file__).with_name("arquitectura_final_parte3.drawio")

# Colores oficiales por categoría de AWS
CAT = {
    "red": "#8C4FFF", "computo": "#ED7100", "datos": "#C925D1", "almacen": "#7AA116",
    "integracion": "#E7157B", "seguridad": "#DD344C", "gestion": "#E7157B", "devops": "#C925D1",
}


def icono(recurso: str, color: str) -> str:
    return ("sketch=0;outlineConnect=0;fontColor=#232F3E;gradientColor=none;fillColor=" + color +
            ";strokeColor=#ffffff;dashed=0;verticalLabelPosition=bottom;verticalAlign=top;align=center;"
            "html=1;fontSize=11;fontStyle=0;aspect=fixed;shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4." + recurso + ";")


def grupo(tipo: str, borde: str, relleno: str = "none", punteado: bool = False) -> str:
    return ("points=[[0,0],[0.25,0],[0.5,0],[0.75,0],[1,0],[1,0.25],[1,0.5],[1,0.75],[1,1],[0.75,1],[0.5,1],[0.25,1],[0,1],[0,0.75],[0,0.5],[0,0.25]];"
            "outlineConnect=0;gradientColor=none;html=1;whiteSpace=wrap;fontSize=12;fontStyle=1;container=1;pointerEvents=0;collapsible=0;recursiveResize=0;"
            "shape=mxgraph.aws4.group;grIcon=mxgraph.aws4." + tipo + ";strokeColor=" + borde + ";fillColor=" + relleno +
            ";verticalAlign=top;align=left;spacingLeft=30;fontColor=" + borde + ";" + ("dashed=1;" if punteado else "dashed=0;"))


celdas: list[str] = []
_id = [10]


def nuevo_id() -> str:
    _id[0] += 1
    return f"c{_id[0]}"


def nodo(etiqueta: str, recurso: str, cat: str, x: int, y: int, padre: str = "1", tam: int = 56) -> str:
    i = nuevo_id()
    celdas.append(f'<mxCell id="{i}" value="{escape(etiqueta.replace(chr(10), '<br>'))}" style="{icono(recurso, CAT[cat])}" vertex="1" parent="{padre}">'
                  f'<mxGeometry x="{x}" y="{y}" width="{tam}" height="{tam}" as="geometry"/></mxCell>')
    return i


def caja(etiqueta: str, estilo: str, x: int, y: int, w: int, h: int, padre: str = "1") -> str:
    i = nuevo_id()
    celdas.append(f'<mxCell id="{i}" value="{escape(etiqueta.replace(chr(10), '<br>'))}" style="{estilo}" vertex="1" parent="{padre}">'
                  f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
    return i


def texto(t: str, x: int, y: int, w: int, h: int, tam: int = 11, negrita: bool = False) -> None:
    caja(t, f"text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;fontSize={tam};" + ("fontStyle=1;" if negrita else ""), x, y, w, h)


def flecha(a: str, b: str, etiqueta: str = "", punteada: bool = False, color: str = "#545B64") -> None:
    i = nuevo_id()
    estilo = (f"edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeWidth=1.5;strokeColor={color};"
              "fontSize=10;labelBackgroundColor=#ffffff;" + ("dashed=1;" if punteada else ""))
    celdas.append(f'<mxCell id="{i}" value="{escape(etiqueta)}" style="{estilo}" edge="1" parent="1" source="{a}" target="{b}">'
                  '<mxGeometry relative="1" as="geometry"/></mxCell>')


# --- Título
texto("EcoRAEE Cloud · Arquitectura final en AWS (Parte III, Alternativa A: microservicios en ECS Fargate) · us-east-2", 20, 10, 1300, 24, 16, True)

# --- Usuarios y borde
usuario = caja("Usuarios\n(navegador / móvil)", "shape=mxgraph.aws4.illustration_users;fillColor=#232F3E;html=1;verticalLabelPosition=bottom;verticalAlign=top;align=center;fontSize=11;aspect=fixed;", 30, 300, 56, 56)
github = caja("GitHub Actions\n(CI/CD con OIDC)", "shape=mxgraph.aws4.illustration_devices;fillColor=#232F3E;html=1;verticalLabelPosition=bottom;verticalAlign=top;align=center;fontSize=11;aspect=fixed;", 30, 640, 56, 56)

nube = caja("AWS Cloud · cuenta del proyecto", grupo("group_aws_cloud_alt", "#232F3E"), 140, 50, 1440, 900)
region = caja("Región us-east-2 (Ohio)", grupo("group_region", "#00A4A6", punteado=True), 20, 40, 1400, 840, nube)

cf = nodo("Amazon CloudFront\n(HTTPS, cabeceras de seguridad,\nsecreto de origen)", "cloudfront", "red", 40, 230, region)
s3web = nodo("S3 frontend\n(privado, OAC)", "s3", "almacen", 40, 420, region)
apigw = nodo("API Gateway HTTP API\n(/api/v1/*, límite 50 req/s,\naccess logs)", "api_gateway", "integracion", 250, 230, region)

vpc = caja("VPC ecoraee-prod (2 zonas de disponibilidad)", grupo("group_vpc2", "#8C4FFF"), 430, 60, 700, 720, region)
link = nodo("VPC Link", "vpc", "red", 20, 190, vpc, 48)
cmap = nodo("AWS Cloud Map\necoraee.internal (SRV)", "cloud_map", "red", 20, 330, vpc, 48)

ecs = caja("Amazon ECS · clúster ecoraee-prod (AWS Fargate)", grupo("group_elastic_beanstalk_container", "#ED7100"), 150, 40, 360, 560, vpc)
s_ident = nodo("ms-identidad\n(usuarios, JWT, roles,\ncuentas demo)", "fargate", "computo", 50, 60, ecs, 48)
s_inv = nodo("ms-inventario\n(dispositivos, lotes,\noutbox)", "fargate", "computo", 250, 60, ecs, 48)
s_traz = nodo("ms-trazabilidad\n(movimientos, evidencias,\nconsumidor SQS)", "fargate", "computo", 50, 240, ecs, 48)
s_ana = nodo("ms-analitica\n(tablero, red, pronóstico)", "fargate", "computo", 250, 240, ecs, 48)
s_n8n = caja("Chispita · n8n en Railway\n(agente con Google Gemini;\nvalida la sesión con /auth/me)", "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFF4E5;strokeColor=#ED7100;fontSize=11;fontStyle=1;", 10, 470, 150, 70)

subpriv = caja("Subredes privadas de datos", grupo("group_security_group", "#DD344C", punteado=True), 530, 40, 160, 260, vpc)
rds = nodo("Amazon RDS\nPostgreSQL 16\n(TLS verify-full,\nRLS, login por servicio)", "rds", "datos", 50, 60, subpriv)

sns = nodo("Amazon SNS\ntransferencias", "sns", "integracion", 1190, 100, region)
sqs = nodo("Amazon SQS\ntrazabilidad\n(cifrada)", "sqs", "integracion", 1190, 260, region)
dlq = nodo("SQS DLQ\n(3 reintentos)", "sqs", "integracion", 1310, 260, region)
s3ev = nodo("S3 evidencias\ny contenidos\n(URL prefirmadas)", "s3", "almacen", 1190, 420, region)
ses = nodo("Amazon SES\n(código de verificación)", "simple_email_service", "integracion", 1310, 420, region)

ecr = nodo("Amazon ECR\n(5 repositorios,\nescaneo al subir)", "ecr", "computo", 250, 600, region)
secrets = nodo("Secrets Manager\n(BD, JWT, origen,\ndemo)", "secrets_manager", "seguridad", 1190, 580, region)
iam = nodo("IAM\n(rol por servicio,\nOIDC de GitHub)", "identity_and_access_management", "seguridad", 1310, 580, region)
cw = nodo("Amazon CloudWatch\n(logs 14 días, alarmas,\npanel, autoescalado 65 %)", "cloudwatch", "gestion", 1190, 730, region)
trail = nodo("AWS CloudTrail", "cloudtrail", "gestion", 1310, 730, region)
cfn = nodo("AWS CloudFormation\n(12 plantillas)", "cloudformation", "gestion", 40, 720, region)
budget = nodo("AWS Budgets\n(30 USD/mes)", "budgets", "gestion", 250, 720, region)

# --- Flujo principal
flecha(usuario, cf, "HTTPS")
flecha(cf, s3web, "SPA (React)")
flecha(cf, apigw, "/api/*")
flecha(apigw, link)
flecha(link, cmap)
for s in (s_ident, s_inv, s_traz, s_ana):
    flecha(cmap, s, punteada=True, color="#8C4FFF")
for s in (s_ident, s_inv, s_traz, s_ana):
    flecha(s, rds, color="#C925D1")
flecha(s_inv, sns, "evento (outbox)", color="#E7157B")
flecha(sns, sqs, color="#E7157B")
flecha(sqs, s_traz, "long polling + idempotencia", color="#E7157B")
flecha(sqs, dlq, "fallos", punteada=True, color="#E7157B")
flecha(s_traz, s3ev, "evidencias", color="#7AA116")
flecha(s_inv, s3ev, color="#7AA116")
flecha(s_ident, ses, "código", punteada=True)
flecha(usuario, s_n8n, "chat (webhook HTTPS, CORS solo del dominio)", punteada=True)
flecha(s_n8n, cf, "herramientas con el token del usuario", punteada=True)
flecha(github, ecr, "imágenes", color="#232F3E")
flecha(github, s3web, "build + invalidación", punteada=True, color="#232F3E")
flecha(ecr, ecs, "despliegue por servicio", punteada=True, color="#ED7100")

texto("Seguridad: HTTPS extremo a extremo, HSTS/nosniff/X-Frame, secreto de origen CloudFront→API, "
      "roles IAM de mínimo privilegio, sin credenciales en el código, ruta secreta para cuentas demo, "
      "TLS verify-full a RDS, colas cifradas, escaneo de imágenes en ECR.", 160, 960, 1380, 40, 11)

xml = ('<mxfile host="EcoRAEE" type="device"><diagram id="arquitectura" name="Arquitectura final Parte III">'
       '<mxGraphModel dx="1600" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" '
       'page="1" pageScale="1" pageWidth="1600" pageHeight="1020" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>'
       + "".join(celdas) + "</root></mxGraphModel></diagram></mxfile>\n")
SALIDA.write_text(xml, encoding="utf-8")
print(SALIDA)
