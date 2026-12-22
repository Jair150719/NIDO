# Nido

Más tiempo juntos, menos tiempo en pantalla. App Expo para Android e iOS con vista web adaptable. Versión de desarrollo. La demo se puede probar sin cuenta y sin servicios externos. Consulta PROGRESS.md antes de usar el código conectado.

## Nido V4 · Android 0.5.1

Lee [Nido-Internet.md](Nido-Internet.md) antes de configurar el proyecto. Este APK se instala en paralelo a la V3 local. Usa la app de Expo exportada para web dentro de WebView y los puentes Android de esta distribución. No se empaqueta la demo. Los modos de Expo nativo descritos más abajo no incluyen el almacenamiento local selectivo ni el asistente Android de esta variante.

[Acceso](docs/v4-login.png) · [Usuarios](docs/v4-users.png) · [Instalación SQL](docs/v4-sql.png)

Con Node 24, Java 21 y las herramientas descritas para la V3, prepara un proyecto de pruebas aislado. Proporciona las dos variables públicas en la terminal. No introduzcas credenciales privadas. El script usa exclusivamente el entorno y desactiva la lectura automática de archivos de variables. Usa una URL HTTPS de Supabase sin barra final.

```sh
npm ci
bash install/android/tools.sh
export EXPO_PUBLIC_SUPABASE_URL="https://<referencia>.supabase.co"
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_<clave_publica>"
npm run check
node install/personal.mjs
npm test
npm run build:internet
npm run test:internet
```

La salida es Nido.apk. El paquete es app.nido.pareja.internet y su versionCode es 6. Conserva tu propia clave de firma al generar futuras versiones. El script usa la clave local disponible o crea una nueva. No se distribuyen las claves. Los scripts de la V3 y build:apk siguen generando el APK local. Para el recorrido sin red usa Chromium y unzip. El archivo tests/internet.mjs bloquea las solicitudes externas y ejecuta el SQL completo en PGlite. No envía identidades ni mensajes de prueba al proyecto.

Nido-para-dos.sql contiene las nueve migraciones en orden, una verificación previa y una restricción final de las dos identidades. Es una instalación opcional para un proyecto nuevo, con exactamente dos usuarios ya creados en Auth. No se debe aplicar sobre una base migrada ni de nuevo con el CLI. Para actualizar una instalación previa revisa primero los cambios aplicados y conserva una copia de seguridad.

## Tercera entrega Android 0.4.0

Consulta INSTALAR.md para el APK firmado, la actualización y los perfiles locales. El código de esta edición no necesita un proyecto Supabase. La edición Android admite vincular dos móviles en la misma red Wi-Fi y mantiene la sesión abierta hasta el cierre explícito. La campana permite gestionar avisos y recordatorios. Nuestro momento ofrece una regla temporal de No molestar por teléfono con permiso de Android. El ingreso común y la transferencia desde el saldo personal tienen acciones independientes. Consulta FINANCES.md para la corrección de transferencias de la V2. La edición web local conserva los perfiles en un mismo navegador. La edición conectada de Expo requiere Supabase y configuración independiente.

El archivo de entrega Nido-v3.apk es una copia de Nido-Android.apk generado por el script. La actualización requiere la misma firma privada. Lee INSTALAR.md antes de instalar.

Para reproducir la instalación en Linux x86_64 se usaron Node 24, Java 21 con keytool, curl, unzip, OpenSSL, dpkg-deb y Python 3. El script de herramientas descarga AAPT2, ECJ, D8, una biblioteca de compilación Android y apksigner, con comprobación de SHA-256. No instala paquetes del sistema.

```sh
npm ci
bash install/android/tools.sh
npm run build:apk
npm run build:preview
npm run serve
```

Para comprobar la versión Android ejecuta `npm run test:transport` después de preparar las herramientas y `npm run test:android` después de compilar el APK. La segunda prueba requiere Chromium y unzip. Extrae los recursos del APK, usa almacenes independientes y sustituye el Keystore y la conexión de Android por dobles de prueba en memoria. También simula los permisos, canales y el estado de No molestar. Si existe Nido-v2.apk en la raíz crea datos con esa edición antes de la actualización. Para probar el descuento de la V2 y su corrección en la V3, ejecuta también `NIDO_LEGACY_APK=Nido-v2.apk npm run test:finance` con la vista previa activa. La primera prueba usa el código Java de transporte entre sockets locales. Faltan las pruebas sobre hardware físico.

El APK local está firmado con una clave privada de desarrollo independiente de EAS. El script conserva la clave en .nido-signing, excluida de los archivos de entrega. Para generar actualizaciones compatibles se necesita la misma clave. Protege la clave original y su contraseña fuera del repositorio. Compilar desde una copia nueva crea otra firma, incompatible con la actualización sobre la instalación anterior. No desinstales si necesitas conservar datos.

Con el servidor en marcha, la raíz muestra la demo y /?local=1 abre la edición local instalable. Usa npm run test:web para los recorridos de demostración, npm run test:finance para inspeccionar los recursos del APK y node tests/install.mjs para el arranque sin conexión. La vista en el navegador necesita HTTPS o localhost para Web Crypto y el trabajador de caché.

[Finanzas en móvil](docs/finanzas-movil.png) · [Finanzas en escritorio](docs/finanzas-escritorio.png) · [Perfil local](docs/perfil-local.png)

Para repetir el recorrido táctil de iPhone instala WebKit con `npx playwright install --with-deps webkit` y ejecuta `node tests/iphone.mjs` con la vista previa local en marcha. La prueba usa el perfil iPhone 15 de Playwright.

Después de `npm run build:preview`, ejecuta `node install/web-zip.mjs` con la utilidad zip instalada para generar Nido-Web-0.4.0.zip. Este paquete contiene solo la edición local. Para usarlo de forma independiente, sirve su contenido descomprimido en la raíz de un dominio HTTPS dedicado. Los datos se guardan por origen y dispositivo. Cambiar de dominio no traslada los perfiles anteriores.

## Instalación reproducible de la demo

Se utilizó Node 24.22.3 con npm 11.19.1. Abre una terminal en la raíz del proyecto. Los scripts con asignación de variables usan una terminal POSIX.

```sh
npm ci
npx expo install --check
npm run check
npm test
npm run build:demo
npm run serve
```

Abre http://localhost:3000 en el equipo donde corre el servidor. Para desarrollo interactivo usa npm run demo y elige web o un cliente de desarrollo. El menú de perfil abre cinco identidades de prueba. Sofía y Mateo forman una pareja, Ana y Gabriel otra, y Valentina no tiene pareja. Todos los cambios de demostración se guardan en ese navegador o instalación. Usa una ventana privada nueva para una prueba limpia. No introduzcas datos personales. Con la demo ya servida, npm run test:web ejecuta Playwright con Chromium. La ruta predeterminada en Linux es /usr/bin/chromium. Se cambia con CHROME.

Para probar el propósito de Nido, abre Nuevo plan y guarda una cita con un costo estimado en soles. Selecciónala en Calendario y toca «¿Me alcanza para esta cita?». El saldo se calcula en privado. Registra la compra en Personal o elige un acuerdo compartido vigente. Inicia Nuestro momento desde Inicio.

## Servidor de desarrollo

1. Usa un proyecto Supabase de pruebas o un entorno local con CLI de Supabase y Docker. En una copia limpia, ejecuta supabase init si falta la configuración local y después supabase start y supabase migration up --local. Alternativamente aplica los SQL de supabase/migrations en orden ascendente en un proyecto vacío de prueba. No restablezcas una base con datos.
2. Copia .env.example a .env.local. Completa EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY desde la configuración de ese proyecto. Configura EXPO_PUBLIC_MODE=development. Usa una URL accesible desde el dispositivo. No incluyas tokens administrativos ni contraseñas. Reinicia Metro tras cambiar de modo.
3. En Auth habilita confirmación por correo y recuperación. Configura URL del sitio y redirecciones explícitas para el origen web de prueba y el esquema nido:///. Registra Google y Apple con el retorno de Supabase Auth. Las credenciales de cada proveedor van en su panel de Auth. Verifica los enlaces PKCE desde el mismo dispositivo. El identificador móvil de ejemplo es app.nido.pareja. Reemplázalo antes del registro en tiendas.
4. Ejecuta npm start o, con Android SDK o Xcode disponibles, npx expo run:android o npx expo run:ios. Usa una development build para probar módulos nativos. Mantén usuarios, claves y buckets de pruebas separados de producción.
5. Para un proyecto enlazado de pruebas, despliega las funciones con supabase functions deploy notify y supabase functions deploy delete-account. Mantén la comprobación de JWT. Configura NIDO_CRON_SECRET como secreto de servidor. Si se activa la seguridad adicional de Expo Push, añade EXPO_ACCESS_TOKEN solo en la función. La función de baja usa el JWT del usuario. Las funciones reciben las credenciales internas del entorno de Supabase. No copies la clave de servicio al cliente.

## Avisos del modo conectado de Expo

Configura un proyecto Expo con EAS, su identificador en EXPO_PUBLIC_EAS_PROJECT_ID y las credenciales de FCM v1 y APNs del proyecto de prueba. Programa una tarea de Supabase Cron que invoque por POST la ruta /functions/v1/notify cada minuto con un JWT válido de servidor en Authorization y x-nido-cron desde Vault. Nunca incluyas secretos en SQL versionado. La cola solo guarda la referencia al registro y su vencimiento. La función envía un aviso genérico por token y lote para mensajes, planes y cartas. En cada móvil habilita las notificaciones desde Mi perfil. Verifica el silencio, la revocación y la apertura de cartas. Falta procesar los recibos de Expo y recuperar los fallos de entrega. El trabajador consume el lote antes del envío y puede perderlo si la red falla.

## Paquetes e instaladores

npm run build:mobile genera bytecode Hermes y recursos en build/mobile para ambas plataformas. Requiere la configuración del proyecto correspondiente si se va a usar el servidor. Estos archivos por sí solos no se instalan en el móvil.

Los siguientes comandos son instrucciones para un entorno autorizado, con identificación en Expo, credenciales de firma y un proyecto EAS configurado. Los servicios de compilación pueden consumir cuota. No se ejecutaron ni se publicaron versiones.

```sh
npx eas-cli build --platform android --profile demo
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile development
npx eas-cli build --platform ios --profile production
```

Los perfiles Android demo y preview producen APK. Production produce AAB. iOS requiere cuenta de desarrollador, identificadores y certificados, y dispositivos registrados para distribución interna. El perfil de producción necesita las variables del proyecto productivo. Revisa los permisos de fotos, micrófono y notificaciones, privacidad, borrado de cuenta, licencias y requisitos vigentes de las tiendas antes de distribuir.

## Mantenimiento y restauración

- Revisa errores sin registrar contenido personal. Usa un proyecto aislado para ensayar cada migración y conserva el historial. Ejecuta npm run check y npm test tras cada cambio. Actualiza dependencias con la matriz de Expo y revisa el lockfile.
- Conserva copias cifradas de PostgreSQL, objetos privados y configuración de Auth por separado. Un volcado SQL no contiene los archivos del bucket. Define una rotación y un registro de solicitudes de eliminación. No se ha realizado una restauración externa en esta sesión.
- Para restaurar, detén trabajadores de entrega, crea un proyecto aislado compatible, restaura la copia de base según el procedimiento de Supabase y repón los objetos en las rutas originales. Verifica usuarios y correspondencia de UUID, roles, RLS, migraciones, membresías, constancias y permisos de Storage. Reconcilia eliminaciones y expiraciones. Invalida sesiones y descarta avisos obsoletos antes de habilitar notificaciones. Prueba dos parejas y un usuario individual antes de reconectar clientes.

Consulta PRODUCT.md, ARCHITECTURE.md, DATABASE.md, SECURITY.md, DESIGN_SYSTEM.md, FINANCES.md y ROADMAP.md.

## Referencias visuales

[Ingreso común](docs/nido-shared-income.png) · [Corrección de un descuento](docs/nido-correct-transfer.png) · [Notificaciones](docs/v3-alerts.png) · [Bandeja](docs/v3-inbox.png) · [Nuestro momento](docs/v3-moment.png)

[Inicio móvil](docs/inicio-movil.png) · [Inicio de escritorio](docs/inicio-escritorio.png) · [Registro rápido](docs/gasto.png)

Las ilustraciones y fotos de ejemplo se generaron para esta demo. Las licencias de las tipografías y de los iconos se incluyen en docs.
