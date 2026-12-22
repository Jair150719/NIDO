# Arquitectura

Expo SDK 58, React Native 0.88, React 19.3 y TypeScript. Expo Router inicia app/_layout.tsx y app/index.tsx. Una ruta mantiene cinco pestañas y una pila de paneles. Al volver conserva el espacio financiero y los formularios. El contenedor concentra sesión, suscripción de invalidación, carga, errores, navegación y comandos. src/ui.tsx expone el contexto y los controles comunes. Las pantallas están en home, stories, account, social, wellbeing y finance.

src/domain.ts es independiente de React. Reúne visibilidad, versiones, fechas y cálculo monetario. src/data.ts ofrece un adaptador local para demo y otro que usa Auth, RPC, Realtime y Storage. Metro excluye src/demo.ts en cualquier modo distinto a demo. Los perfiles ficticios se guardan en una única base local descartable para simular los cambios de usuario. No son una barrera de seguridad.

En el modo conectado, la sesión nativa usa SecureStore en fragmentos y web usa localStorage. No se persiste la instantánea remota. Cada cambio visible en records solicita una nueva lectura filtrada, además de refrescar al volver al primer plano y periódicamente. Una secuencia descarta respuestas obsoletas. La pérdida de conectividad conserva la última pantalla en memoria. Outbox mantiene mensajes de texto nuevos por identidad y espacio mientras la aplicación está abierta, vuelve a comprobar pertenencia y reintenta con el mismo UUID. El servidor repite las comprobaciones. Cambiar de cuenta limpia la cola. Las demás operaciones requieren red y no se prometen como guardadas sin confirmación.

Por ahora la consulta inicial trae todos los registros visibles. Antes de escalar, paginar historias y conversaciones, reducir el sondeo, medir el uso de memoria y añadir caché cifrada con claves por usuario, invalidación y resolución explícita de conflictos. No hay cifrado de extremo a extremo.

## Edición instalable

En la versión 0.2.0, app/index.tsx monta Finanzas como pantalla independiente y conserva los formularios de edición como paneles. src/insights.ts calcula series y filtros sobre movimientos autorizados y src/charts.tsx los presenta. El modo local utiliza Web Crypto, IndexedDB y la interfaz web de Expo empaquetada en install/android/NidoActivity.java. El modo conectado nativo conserva Supabase y SecureStore. El perfil local de navegador y el de Android están aislados. La demo queda excluida del APK y del modo conectado.

## Android 0.3.0

El contenedor FrameLayout aplica los márgenes de barras del sistema, recorte y teclado al tamaño real de WebView. En versiones anteriores a Android 11 se usa el ajuste de la ventana. src/keyboard.ts mantiene el campo enfocado dentro del área visible. NidoVault.java envuelve la clave de sesión en el almacén de Android y en la edición 0.3.0 Pin.tsx administraba el desbloqueo. La versión 0.4.0 retira ese componente.

NidoLink.java y WifiFrames.java manejan el transporte local. src/nearby.ts gestiona el intercambio, reintentos y validación de solicitudes. src/exchange.ts calcula la proyección por autor y aplica los cambios a la copia local. Las escrituras de interfaz y sincronización se serializan antes de confirmar la revisión en IndexedDB. Cada autor publica solo sus registros permitidos. Un resumen SHA-256 evita reenviar una proyección sin cambios. El caché se invalida al modificar la base o al abrirse una carta. Los cambios del nombre y fecha del espacio usan versión y desempate por identificador. Un acuerdo cerrado prevalece sobre las propuestas anteriores. La revocación pendiente viaja en la siguiente conexión disponible. Se requiere que ambos dispositivos estén activos en la misma red.

La clave de conexión y los datos de control del transporte son metadatos de la instalación. Se guardan dentro del perfil cifrado. No se añadieron tipos de registros de aplicación, tablas ni permisos PostgreSQL. La web y la demo no instancian estos puentes.

## Android 0.4.0

LocalAuth intenta restaurar la sesión de la instalación antes de pedir una contraseña. El perfil cifrado y su identificador no cambian. El APK protege el acceso persistente con Android Keystore. La edición local para navegador guarda un CryptoKey no exportable por origen en IndexedDB. Cerrar sesión borra ese acceso y desconecta la sincronización.

src/notices.ts filtra las novedades y calcula horarios en la zona del plan. src/alerts.tsx gestiona la bandeja, preferencias y el permiso del teléfono. NidoAlerts.java crea cinco canales y actualiza la programación local. NidoAlarm.java usa AlarmManager para volver a programar horas futuras al reiniciar o actualizar. MomentService.java publica la condición de su propia regla de prioridad en Android. Los dispositivos comparten la duración del momento, pero cada instalación decide si aplica No molestar. En web no se habilita la interfaz nativa.

La operación de ingreso usa save sobre el espacio elegido. transfer y reclassify son acciones distintas en src/data.ts y nido_action. Las dos partes de la operación se guardan juntas. Solo se proyecta la parte común en el enlace local.
