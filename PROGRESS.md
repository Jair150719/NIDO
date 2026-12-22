# Avance de Nido

## Sesión de implementación

La primera entrega es una aplicación Expo en desarrollo con una demo local independiente. Aún no está lista para producción. La especificación completa está en PRODUCT.md.

- Se implementaron las cinco pestañas, la portada ilustrada, el contador por calendario, calendario y agenda, recuerdos, fotos, álbumes por nombre, comentarios, favoritos, chat, gestos, bienestar privado, cartas de texto, sueños, ideas y momentos sin pantalla.
- Finanzas incluye espacios personales y comunes, acuerdos independientes, gastos rápidos, ingresos, saldo inicial, movimientos pendientes, presupuesto mensual, reservas, metas, fondo, anticipos, reembolsos y exportación por periodo. Véase FINANCES.md.
- La persistencia de demostración es local. La integración con Supabase está escrita y separada de la demo. Faltan las credenciales públicas de un proyecto y el despliegue. Se incluye la función de envío de notificaciones, sin desplegar.
- Las pruebas de TypeScript, dominio y PostgreSQL embebido pasaron. Se probaron recorridos en Chromium con datos ficticios. No se han usado datos reales, bancos, tiendas ni servicios de pago.
- Se generaron exportaciones de JavaScript para Android e iOS, no APK, AAB ni IPA. No hay SDK de Android, herramientas de firma de Apple ni teléfonos físicos en este entorno.

El siguiente hito es configurar un proyecto de prueba aislado, probar Auth, RLS, Storage, Realtime y notificaciones en dos móviles y resolver los pendientes de ROADMAP.md antes de incorporar datos privados.

## Continuación

- Se añadieron las dos partes del aporte en una transacción, constancias de cierre, previsiones personales con anclaje de fin de mes, cálculo privado del margen para una cita y exportación personal. Se incorporaron siete paletas y una función de baja de cuenta pendiente de despliegue.
- npm run check y npm test pasaron. Son 20 pruebas en total, incluidas las siete migraciones aplicadas a PostgreSQL embebido mediante PGlite, con tablas mínimas de Auth y Storage para las pruebas y cinco identidades ficticias. Se validaron los seis casos financieros de la sección 16, permisos, revocación, devoluciones, versiones, cola de mensajes, bloqueo de cartas, agrupación de avisos, cierre, recurrencia y eliminación. Las pruebas no ejecutan los servicios alojados de Supabase.
- npm run build:demo y npm run test:web pasaron en Chromium. Se inspeccionaron vistas de 390 × 844 y 1440 × 930. Se verificaron gastos, recuerdos, comentarios, calendario, ciclo, gestos, chat, tiempo de calidad, persistencia local, aportes, constancia, desvinculación y uso individual.
- npm run build:mobile exportó los recursos y dos paquetes Hermes sin incluir el módulo de datos ficticios ni las seis fotos de demo. No se generaron instaladores ni se desplegaron servicios externos. Los archivos de salida se regeneran con los comandos del README.

## Versión 0.2.0 · Finanzas e instalación

Se convirtió Finanzas en una pantalla propia accesible desde Inicio, la cartera de la cabecera y Nosotros, manteniendo las cinco pestañas. El interruptor superior derecho En pareja cambia el espacio activo, exige vinculación y acuerdo y limpia los filtros al cambiar. La pantalla incorpora barras de seis meses, selección de mes, tabla accesible, anillo por categoría, filtros de movimientos y vista de importes ocultos. El cálculo de gráficos usa solo el espacio activo. Se conservan las migraciones y la base de demo previa.

Se añadió el modo local con perfiles nuevos, contraseñas separadas y cifrado por perfil para registros privados. No depende de Supabase. El intercambio entre cuentas locales requiere usar la misma instalación. Se creó y firmó Nido-Android.apk 0.2.0 con el paquete app.nido.pareja.local y se verificaron las firmas v2 y v3. Contiene la exportación local de Expo para web en una actividad Android WebView sin permiso de Internet. Se generaron además los bundles de Expo para Android e iOS del modo conectado. No se generó IPA, AAB ni un binario nativo de Expo. No se publicó nada en tiendas.

Validación ejecutada en esta versión

- npm run check y npm test. Pasaron las 22 pruebas, con pruebas adicionales sobre datos mixtos, reintentos y aislamiento de historial y sueldo con un acuerdo vigente.
- npm run build:preview, compilación con install/android/build.sh y npm run build:mobile. Se inspeccionaron recursos y metadatos, firma, pantalla de bienvenida y vistas móvil y escritorio de Finanzas.
- npm run test:web y npm run test:finance. Los recorridos en Chromium incluyeron la demo y los recursos extraídos directamente del APK. Dos perfiles probaron un ingreso de S/ 3 500,12, un aporte de S/ 600, un gasto común de S/ 125 y saldos aislados. Se rechazó una contraseña ajena. Se comprobó que el registro común no contenía concepto ni importe del sueldo. Se verificaron tabla, filtros, ocultación y cierre.
- node tests/install.mjs. Se creó un perfil y se abrió Finanzas después de una recarga sin red en Chromium. Se repitió la prueba con el ZIP web independiente descomprimido en otro servidor local.
- node tests/iphone.mjs. En WebKit de Playwright con el perfil de iPhone 15 se comprobó la creación de perfil, un ingreso de S/ 2 500, un gasto de S/ 16,90, el saldo al volver a entrar y la invitación al pulsar En pareja sin vínculo. No se ha validado en Safari ni en Android WebView en dispositivos físicos.

Siguiente paso recomendado. Probar instalación, reanudación, teclado, selección de archivos, exportación e interacción en teléfonos reales. Para compartir entre dos teléfonos se requiere el proyecto Supabase de prueba y una compilación del modo conectado. Los límites restantes de ROADMAP.md siguen vigentes.

## Segunda entrega Android · 0.3.0

Se corrigió la causa de los códigos que aparecían como vencidos en el segundo móvil. Las invitaciones anteriores pertenecían a una sola base local. El APK incorpora una ruta Por Wi-Fi para dos Android, un código N2 de 30 minutos, aprobación con comprobación visual, reintentos y sincronización directa cuando las dos aplicaciones están abiertas y desbloqueadas. Conserva el flujo Este dispositivo para dos perfiles locales. Se separaron errores de red, perfil, código inexistente y caducidad. Los acuerdos de presupuesto requieren autorización adicional. El ciclo y las finanzas personales quedan fuera de la proyección de red.

El APK reemplaza el temporizador de salida por desbloqueo con PIN de cuatro dígitos y Android Keystore. Permite conservar la sesión después de reiniciar, volver al formulario abierto y usar contraseña tras cinco fallos. Se corrigieron el espacio de las barras del sistema, el recorte de pantalla, el desplazamiento de campos al mostrar el teclado y la superposición de la agenda. En móvil, al tocar un día se abre su agenda. El modo Agenda elimina la cuadrícula. Se mantiene la navegación de cinco pestañas.

La nueva entrega conserva el origen HTTPS, nido.device.v1, el paquete app.nido.pareja.local, el certificado de la primera entrega y las migraciones SQL. Se incrementó el versionCode de 2 a 3. El lector admite los datos cifrados de la edición anterior. Los metadatos de transporte solo existen en la instalación y no agregan tipos de registros en PostgreSQL. Se verificó el APK con apksigner v2 y v3, se compararon ambos certificados y se comprobó la integridad del ZIP del APK. Las credenciales de firma se excluyen del código distribuido.

Validación realizada

- npm run check y npm test pasaron. Las 26 pruebas incluyen PostgreSQL embebido, aislamiento entre identidades, consentimiento, fechas de cartas, proyección de red, cierre y reintentos.
- npm run build:preview, bash install/android/build.sh y npm run build:mobile generaron la demo, la edición local web, el APK firmado y los dos paquetes Hermes del modo Expo conectado.
- npm run test:android usó Chromium con los recursos extraídos del APK anterior y del nuevo, conexiones simuladas entre almacenes independientes y un doble de Android Keystore. Se comprobó un ingreso conservado al actualizar, PIN correcto e incorrecto, cierre tras cinco fallos, reanudación durante una invitación, rechazo de reutilización con otra identidad, agenda, envío tras desconexión, aprobación, aporte, rechazo de exposición de sueldo y desvinculación. Se inspeccionaron las vistas de 320 × 568, 360 × 735 y 360 × 330 con altura reducida para el teclado.
- npm run test:transport probó el código Java de lectura y escritura por TCP en la interfaz de bucle local, las direcciones de red privadas y el rechazo de tamaños inválidos y envíos truncados.
- npm run test:web, npm run test:finance, node tests/install.mjs y node tests/iphone.mjs pasaron en Chromium y WebKit de Playwright según el recorrido. Ninguna prueba utilizó producción. No se publicó en tiendas.

Límites y siguiente paso

La aplicación requiere Wi-Fi local para intercambiar datos, ambas apps abiertas, una red privada IPv4 compatible y hasta 11 MiB de contenido compartido por autor. La revocación remota queda pendiente hasta la próxima conexión. El APK incluye PIN, sin biometría. La conexión local con otro Android no se extiende a la web ni a iPhone. La firma se verificó en desarrollo. Antes de distribuir ampliamente, instalar como actualización en dos Android físicos y validar las barras del sistema, distintos teclados, el almacén de claves, el uso compartido de códigos, la desconexión de Wi-Fi y la revocación. Para sincronizar desde redes distintas falta desplegar y validar el modo conectado con un entorno independiente.

## Tercera entrega Android · 0.4.0

- Se retiró el PIN y se mantuvo el acceso tras reabrir hasta el cierre explícito. La V2 exige una vez la contraseña original para pasar al formato persistente de Android Keystore. Se conservan la base local, el origen de WebView, las cinco pestañas, el vínculo y los registros. La web local usa una clave no exportable por origen. El modo conectado sigue separado de la demo.
- Se encontró que el botón de ingreso del fondo escribía un aporte con salida personal. Ahora crea un ingreso solo en el espacio seleccionado. Para mover saldo personal se necesita confirmar Transferir desde mi saldo. La corrección opcional para aportes antiguos anula el descuento personal y convierte el aporte en ingreso sin duplicarlo. Requiere titular, versión y acuerdo vigentes. Se conservaron las siete migraciones previas y se añadió 008 para las operaciones financieras. No se añadieron tipos de registros ni permisos de lectura compartida.
- La campana muestra una bandeja con novedades agrupadas por categoría en los avisos de Android. El usuario puede marcar novedades, elegir canales y anticipar avisos de planes en 15, 30 o 60 minutos. Se programan hasta 32 horarios futuros distintos. Se excluyen finanzas, ciclo, contenido privado y cartas que aún no pueden abrirse. Nuestro momento pausa los avisos de Nido y ofrece una regla temporal de No molestar mediante permiso independiente en cada teléfono.
- Nido-v3.apk tiene versionCode 4, el paquete app.nido.pareja.local y el mismo certificado de la V2. Se comprobaron firmas v2 y v3, integridad del APK y SHA-256. El archivo de fuentes excluye la clave privada, las contraseñas y las instalaciones de dependencias.

### Validación

- npm run check y npm test pasaron con 29 pruebas, incluidas las ocho migraciones en PostgreSQL embebido, permisos negativos con cinco identidades, corrección ajena denegada, saldos, sincronización y recordatorios por zona horaria.
- npm run build:preview, bash install/android/build.sh y npm run build:mobile completaron las exportaciones web, el instalador local y los paquetes Hermes de Android e iOS. No se publicó ni se utilizó un proyecto de producción.
- npm run test:web y npm run test:finance pasaron en Chromium. Con saldo personal cero se ingresaron S/ 400 en pareja sin cargo personal, incluso después del cierre y la desvinculación. El recorrido NIDO_LEGACY_APK=Nido-v2.apk npm run test:finance usó los recursos de ambas versiones. La V2 produjo −S/ 99,88. La corrección en la V3 recuperó los S/ 3 500,12 personales y mantuvo los S/ 3 600 comunes.
- npm run test:android pasó con recursos del APK y perfiles independientes en Chromium. Se comprobó la actualización desde V2, reanudación, cierre voluntario, vinculación, aislamiento, recordatorios, agrupación, autorización local de No molestar y revocación. Los puentes Android, permisos, red de los perfiles y Keystore se simularon. npm run test:transport validó aparte el transporte Java en TCP local. node tests/install.mjs y node tests/iphone.mjs pasaron con la web local en Chromium y el perfil de iPhone de WebKit.

### Límites y siguiente paso

Sin un Android físico no se han validado la instalación del paquete, el silencio del sistema, la restauración del almacén de claves ni los avisos con pantalla apagada. Verificar en dos Android, incluyendo Android 8 y 15 o posterior, la actualización sobre V2, la denegación y revocación de permisos, el fin automático y manual del silencio, una regla previa de No molestar y el reinicio con recordatorios. Android conserva excepciones de prioridad y puede retrasar alarmas por ahorro de batería. Las novedades entre teléfonos requieren Nido abierto en la misma red Wi-Fi. Los recordatorios ya programados son locales. No se habilitó un servicio de avisos remotos por Internet ni se desplegó Supabase. La persona con acceso al teléfono desbloqueado puede usar la sesión abierta.

## Preparación de internet para dos personas

Se revisaron la V3 local y el cliente Expo conectado. El APK usa un enlace IPv4 privado. Se eligió Supabase Free como opción inicial para la entrega diferida entre redes. La guía Nido-Internet.md explica la separación del APK, las limitaciones del plan y el acceso privilegiado del administrador. Para conservar la privacidad frente a ese administrador, se recomienda dejar el diario y las finanzas personales en el dispositivo y adaptar el cliente antes de migrar datos sensibles.

Se agregó install/personal.mjs para generar Nido-para-dos.sql con las ocho migraciones intactas. Solo se aplica a un proyecto nuevo, dedicado y con dos usuarios preconfigurados. La restricción de identificadores se aplica en esta instalación opcional, sin afectar a los proyectos existentes ni a la edición de múltiples parejas. No se cambió el APK ni se creó un proyecto externo.

Se ejecutaron npm run check, npm test (30 pruebas correctas) y npm run build:mobile (exportación Hermes de Android e iOS). El nuevo recorrido tests/personal.test.ts comprueba en PostgreSQL embebido la instalación, el rechazo de un tercer perfil, el acceso anónimo denegado, el mensaje recibido más tarde, la privacidad de sueldo y ciclo, la desvinculación y la protección ante una segunda ejecución. No se desplegó SQL en Supabase ni se enviaron datos a producción.

Siguiente paso para una prueba real. Configurar un proyecto aislado con la URL y clave publicable, preparar el cliente firmado de internet y validar dos móviles en distintas redes. Revisar la transición desde V3 con consentimiento antes de mover información, mantener los datos personales fuera del alcance del otro administrador y configurar por separado la entrega de notificaciones con la aplicación cerrada.

## Nido Internet V4 · APK 0.5.0

Se generó Nido-v4.apk con versionCode 5 y el identificador app.nido.pareja.internet. La V3 se conserva por separado. Se verificaron la firma v2 y v3 de Android, el certificado, la integridad del archivo y la coincidencia con la URL y la clave publicable proporcionadas. Se añadieron el asistente inicial con enlaces fijos y copia local de SQL, acceso por correo, sesión cifrada en Android, invitaciones de un solo uso y transporte HTTPS y Realtime limitado al proyecto. No se incluye el selector de demo ni el puente de red local en la interfaz conectada. Las cinco pestañas siguen disponibles.

Se mantienen el ciclo y la contabilidad personal del APK en el dispositivo por identidad, con las excepciones explícitas de aportes y publicaciones voluntarias. La migración aditiva 009 permite compartir una proyección de gasto sin enviar la compra privada. El instalador personal contiene nueve migraciones y exige dos usuarios existentes en un proyecto nuevo. Se preservaron las ocho migraciones previas y los archivos de las entregas anteriores.

Pasaron npm run check y npm test con 30 pruebas, incluidos el rechazo de otra identidad, la instalación con protección de datos existentes, la proyección con permiso explícito y el rechazo de campos privados. Se ejecutaron npm run build:internet, npm run build:preview y npm run build:mobile. Se comprobaron la ausencia de los datos de conexión en las exportaciones de demo y local y la igualdad del SQL incluido en el APK con Nido-para-dos.sql. Pasaron npm run test:web, node tests/install.mjs y node tests/iphone.mjs. npm run test:internet usó los recursos extraídos del instalador, el cliente de Supabase, dos perfiles de Chromium y PostgreSQL embebido. Verificó el asistente, reinicio, cambio de perfil, invitación, mensaje recibido al volver a abrir, acuerdo y saldo compartido sin mandar el sueldo al servidor. Se simularon Auth, transporte, servicios de Android y el panel externo. Las solicitudes de prueba se interceptaron localmente.

La consulta de lectura de los ajustes públicos de Auth devolvió HTTP 200. En ese momento estaba activo el registro por correo y abierto el registro público. No se crearon usuarios, no se ejecutó SQL remoto ni se enviaron registros de prueba al proyecto real. La clave publicable no permite administrar la base y no se confirmó acceso administrativo. Quedan pendientes la creación o verificación de las dos cuentas, la instalación del SQL desde el panel del propietario y la comprobación en dos teléfonos reales de redes distintas. La V4 no importa automáticamente la V3. No se han probado físicamente el portapapeles, la navegación al panel, Android Keystore, los canales ni los adjuntos. Los avisos de mensajes nuevos requieren la app abierta. No se configuraron push remotos ni se publicó en tiendas.

## Nido · Android 0.5.1

Se unificó el nombre visible como Nido en Android, la web instalable, el asistente, el perfil y los mensajes de acceso. El formulario de entrada conserva el logotipo y lleva el título Iniciar sesión. La salida Nido.apk mantiene app.nido.pareja.internet, usa versionCode 6 y conserva el certificado de la V4. La configuración pública de Supabase y el SQL son idénticos a los de la 0.5.0. No hay migraciones ni cambios de datos. Si está instalada también la V3, ambas apps se llaman Nido.

Pasaron npm run check, las 30 pruebas de npm test, npm run build:internet, npm run build:preview, npm run test:internet y node tests/install.mjs. Se revisaron el nombre del APK con aapt2, las firmas con apksigner, el resumen SHA-256, la pantalla de acceso, la guía y la apertura sin conexión de la web local. Las pruebas de dos perfiles se ejecutaron con intermediarios simulados y PostgreSQL embebido. No se contactó el proyecto real ni se publicó el APK. Queda probar la actualización en Android físico sobre la V4 con la opción Actualizar.
