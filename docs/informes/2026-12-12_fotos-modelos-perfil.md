# Fotos, modelos y perfil — 12 de diciembre de 2026

## Cambios

- Se incorporaron fotografías de Wikimedia Commons, convertidas mediante Pillow a WebP de 640 × 480 píxeles con recorte centrado. La interfaz muestra créditos en el tooltip y conserva la ilustración como respaldo. Se integraron en inventario, catálogo, ficha y registro.
- La migración 28 añade marcas y modelos ficticios, especificaciones de demostración, patrones de serie y la referencia persistente de foto del usuario. Se ejecutó en la base local y se repitió sin crear duplicados. El registro acepta categorías hoja de cualquier nivel y comprueba la disponibilidad de la serie mediante el endpoint existente; el servidor valida el patrón de la marca para el registro guiado.
- La foto de perfil se recorta en el cliente, se sube mediante el almacén configurado, se verifica su formato, huella y metadatos, y se guarda su referencia. Se añadieron seis avatares y se muestra la imagen en perfil, navegación y asistente.
- La migración se registró en los cinco scripts solicitados, con finales LF.

## Fuentes de las imágenes

# Fotografías de Wikimedia Commons

Las fotografías fueron recortadas al centro y convertidas a WebP de 640 × 480 píxeles.

| Archivo | Fuente | Autor | Licencia |
| --- | --- | --- | --- |
| `portatil.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Laptop_image.jpg) | Darakshanehaluddin | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `escritorio.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Computer_case_-_Full_Tower.jpg) | Dmitry Makeev | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `monitor.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:EIZO_Foris_FG2421_VGA_computer_monitor_displaying_test_pattern.png) | Lucasbosch | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `celular.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Green_mobile_phone_of_brand_Lecom_in_India.jpg) | Mehade Hasan | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `tablet.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Tablet_computer.jpg) | KK IN HK | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `impresora.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Canon_Inkjet_Printer_2009.JPG) | Smartway777 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `televisor.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Mitsubishi_television_set_2022-12-25.jpg) | Asanagi | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `refrigeradora.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Panasonic_HOME_REFRIGERATOR_NR-C320WP-N.jpg) | Dinkun Chen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `lavadora.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Ar%C3%A7elikWashingMachine.jpg) | Metuboy | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `microondas.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:CombiMicroWaveOven.jpg) | Klaas van Buiten | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `equipo_red.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:ADSL_router_with_Wi-Fi_(802.11_b-g).jpg) | Asim18 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `disco.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:35-Desktop-Hard-Drive.jpg) | Evan-Amos | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `bateria.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:18650_and_21700_lithium_ion_battery_cell.jpg) | Sevenethics | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `placa.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Caviar_2340_Hard_Drive_Circuit_Board_Side_1.jpg) | ComputerUserUser | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `peq_electro.webp` | [Fuente](https://commons.wikimedia.org/wiki/File:Hoteltoaster_01_(sk).jpg) | Photograph:  SusKauz, Frankfurt am Main | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

## Verificación

- `npm run lint`: correcto, tres advertencias previas sobre directivas eslint sin usar.
- `npm run build`: correcto, con advertencia de Rolldown sobre directiva de una dependencia.
- Base: 84 PASS, 0 fallos.
- API: 66 pruebas aprobadas y 32 advertencias de longitud de la clave JWT de pruebas. La primera ejecución falló durante la preparación por el orden de migraciones; la segunda detectó una prueba con una serie incompatible con la nueva regla. Ambos problemas se corrigieron antes de la ejecución final.
- `docker compose up -d --build`: correcto.

## Limitaciones

- El Compose principal existente usa `ALMACEN_MODO=local`, almacenamiento en disco; el código de subida también usa el adaptador S3 existente cuando se configura, pero no se ha validado LocalStack en esta ejecución. No se accedió a AWS.
- Las especificaciones son datos sintéticos de demostración y las series no describen reglas reales de fabricantes. Los campos no aplicables a ciertas familias quedan vacíos; la capacidad específica y la química de batería no se autocompletan para todos los modelos. Los nombres «Demo» identifican los modelos sintéticos.
- El recorte de la foto de perfil es centrado automático, sin herramienta interactiva de ajuste. El servidor verifica tamaño, tipo, huella y EXIF al confirmar la carga; no verifica que la imagen sea cuadrada, ni impone el límite antes del PUT firmado.
- Los créditos de imágenes se presentan como tooltip; las imágenes son recortes de fotografías originales y no se ha eliminado el fondo original.
- Las URL de descarga de fotos privadas caducan después de una hora; al refrescar el perfil se renuevan.
