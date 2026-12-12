# Fotografías de productos: avance de estandarización

Fecha: 2026-12-12. **Trabajo parcial: ocho imágenes sustituidas y estandarizadas en total; siete continúan pendientes.** La hoja de contacto identifica las anteriores.

## Fuentes de las cinco sustituciones

| Archivo | Fuente en Wikimedia Commons | Autor | Licencia | Cambios |
|---|---|---|---|---|
| disco.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Seagate_Hard_Disk.jpg) | Richard Wheeler | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) | recortado, fondo reemplazado, redimensionado; sombra añadida |
| lavadora.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Mielew3240.jpg) | Sanekmoskow | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | recortado, fondo reemplazado, redimensionado; sombra añadida |
| peq_electro.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Electric_kettle_-_%D0%AD%D0%BB%D0%B5%D0%BA%D1%82%D1%80%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9_%D1%87%D0%B0%D0%B9%D0%BD%D0%B8%D0%BA.JPG) | Schekinov Alexey Victorovich | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | recortado, fondo reemplazado, redimensionado; sombra añadida |
| televisor.webp | [Archivo](https://commons.wikimedia.org/wiki/File:LG%EC%A0%84%EC%9E%90%2C_%EC%9E%94%EC%83%81_%EC%97%86%EC%95%A4_240Hz_LCD_TV_%EA%B5%AD%EB%82%B4_%EC%B6%9C%EC%8B%9C.jpg) | LG전자 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | recortado, fondo reemplazado, redimensionado; sombra añadida |
| bateria.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Kindle-Reader_Lithium-Polymer-Battery-01.jpg) | CEphoto, Uwe Aranas | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | recortado, fondo reemplazado, redimensionado; sombra añadida |

Los datos de autor y licencia de estas cinco fotografías se consultaron en `imageinfo.extmetadata` de la API de Commons. Las imágenes se compusieron con Pillow sobre #F7F4EC, con sombra suave y salida WebP 640 × 480, calidad 85. El fondo claro se retiró mediante un umbral y propagación desde los bordes. Las versiones descargadas eran miniaturas de Commons, por lo que su resolución efectiva es menor que la del lienzo final.

## Sustituciones adicionales

- **equipo_red.webp**: [Florian838](https://commons.wikimedia.org/wiki/File:TP-Link_WR841ND_WiFi_router_transparent.png), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0); recortado, fondo reemplazado, redimensionado; sombra añadida.
- **placa.webp**: [Evan-Amos](https://commons.wikimedia.org/wiki/File:A790GXH-128M-Motherboard.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0); recortado, fondo reemplazado, redimensionado; sombra añadida.
- **portatil.webp**: [Aaron Patterson from Redding CA](https://commons.wikimedia.org/wiki/File:HP_Pavilion_dv2000_laptop.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0); recortado, fondo reemplazado, redimensionado; sombra añadida.

Las tres fuentes nuevas se consultaron en la API de Commons mediante `imageinfo.extmetadata` y se descargaron miniaturas de 1200 px. La imagen del router ya tenía transparencia; las otras se separaron del fondo por umbral y propagación desde los bordes. Las tres se inspeccionaron individualmente.

## Verificación y pendientes

- Las cinco sustituciones muestran los equipos completos, centrados y reconocibles en la hoja de contacto.
- Siguen pendientes celular, escritorio, impresora, microondas, monitor, refrigeradora y tablet. Sus imágenes anteriores no se sustituyeron ni se verificaron sus fuentes originales en esta intervención.
- La candidata de tablet «Baslate 7sch android tablet computer.jpg» se descartó: la extracción dejó una sombra y restos visibles de fondo. Se intentó también rembg, pero no se obtuvo un resultado durante la prueba. Las demás búsquedas no produjeron una candidata adecuada y limpia para las siete categorías pendientes.
- Existen los 15 archivos con los nombres solicitados y todos son WebP de 640 × 480; se verificó la composición estandarizada de las ocho imágenes reemplazadas.

[Hoja de contacto](capturas_rediseno/productos_estandarizados.png).

## Fuentes anteriores pendientes de verificación

Datos conservados de los créditos existentes; no se han contrastado con la API en esta intervención.

| Archivo | Fuente registrada | Autor registrado | Licencia registrada |
|---|---|---|---|
| escritorio.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Computer_case_-_Full_Tower.jpg) | Dmitry Makeev | CC BY-SA 4.0 |
| monitor.webp | [Archivo](https://commons.wikimedia.org/wiki/File:EIZO_Foris_FG2421_VGA_computer_monitor_displaying_test_pattern.png) | Lucasbosch | CC BY-SA 4.0 |
| celular.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Green_mobile_phone_of_brand_Lecom_in_India.jpg) | Mehade Hasan | CC BY 4.0 |
| tablet.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Tablet_computer.jpg) | KK IN HK | CC BY-SA 4.0 |
| impresora.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Canon_Inkjet_Printer_2009.JPG) | Smartway777 | CC BY-SA 3.0 |
| refrigeradora.webp | [Archivo](https://commons.wikimedia.org/wiki/File:Panasonic_HOME_REFRIGERATOR_NR-C320WP-N.jpg) | Dinkun Chen | CC BY-SA 4.0 |
| microondas.webp | [Archivo](https://commons.wikimedia.org/wiki/File:CombiMicroWaveOven.jpg) | Klaas van Buiten | CC BY-SA 4.0 |


## Cierre: las siete restantes (Claude)

Celular, escritorio, impresora, microondas, monitor, refrigeradora y tablet se sustituyeron con fotos de Wikimedia Commons de licencia libre (autor y licencia leídos de `imageinfo.extmetadata`), elegidas por tener el equipo completo sobre fondo liso. Se recortó el fondo por propagación desde los bordes (tolerancia 28; 40 en el celular y 45 en la refrigeradora), se compuso igual que las demás (#F7F4EC, 640 × 480, sombra suave, WebP calidad 85) y se revisaron visualmente.

| Archivo | Fuente | Autor | Licencia |
|---|---|---|---|
| celular.webp | Blackview A60 Smartphone Android mobile phone front face logged in screen.jpg | Acabashi | CC BY-SA 4.0 |
| escritorio.webp | Computer case - Full Tower.jpg (ahora completo, sin recorte) | Dmitry Makeev | CC BY-SA 4.0 |
| impresora.webp | HP Deskjet D1560 FL Open 1.jpg | MarcoTangerino | Dominio público |
| microondas.webp | Breville Microwave.png | Breville USA | CC BY 2.0 |
| monitor.webp | Acer AL1706 LCD monitor.jpg | JulianVilla26 | CC BY-SA 4.0 |
| refrigeradora.webp | 2 NEVERA.jpg | Museuvalenciaetnologia | CC BY-SA 4.0 |
| tablet.webp | Wishtel IRA Thing Tablet - Front.jpg | VIA Gallery | CC BY 2.0 |

Limitación conocida: la refrigeradora conserva parte de la sombra que la pared proyectaba a su izquierda; con más tolerancia el recorte se comía el cuerpo del equipo, así que se prefirió dejar esa sombra. La tabla "Fuentes anteriores pendientes" de arriba queda obsoleta: los créditos vigentes están en `frontend/public/productos/LICENCIAS.md` y `creditos.json`.
