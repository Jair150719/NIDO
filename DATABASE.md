# Persistencia

Aplicar en orden los archivos de supabase/migrations. Las migraciones requieren los esquemas auth y storage de Supabase. Las pruebas de PGlite crean sustitutos mínimos de esos esquemas y de auth.uid() para ejecutar el SQL real.

| Objeto | Uso y límites |
| --- | --- |
| profiles | Clave de Auth y nombre. El trigger de registro crea un perfil. Los detalles privados van en settings. |
| couples, couple_members | Un integrante por clave de persona, dos posiciones únicas por espacio. Al cerrar se borran las membresías y el UUID no se reutiliza. |
| couple_invitations | SHA-256 de un código aleatorio con vencimiento a las 24 horas. La creación constituye el consentimiento del emisor. Se consume tras bloquear los perfiles por orden y aceptar el código. |
| financial_agreements | Una propuesta pendiente o activa por pareja. El segundo miembro acepta el mismo UUID inmutable. Expira en siete días. El UUID del acuerdo identifica su espacio. |
| records | Sobre tipado con id, owner, space, kind, body JSONB, version, unlock y fechas. El UUID de la persona representa el espacio personal. Pareja y presupuesto usan identificadores distintos. |
| financial_change_log | Versión de cada operación financiera autorizada. Sin permiso directo de escritura del cliente. |
| closing_statements | Constancias por titular al terminar un acuerdo activo. No incluyen cuenta ni notas. |
| push_queue | Referencias y hora de entrega. Solo el trabajador de servidor puede consumirlas. |

Se eligió un registro común con políticas por tipo en lugar de una tabla por cada subtipo de la especificación. memory agrupa fotos y álbum. comment, reply y reaction apuntan a un padre. event, dream, moment, message, update y letter son comunes. settings, device, star y cycle son personales. entry, goal y limit admiten el espacio propio o un acuerdo activo. settlement requiere acuerdo. Los importes son enteros en el JSON. No hay joins desde el fondo hacia cuentas privadas. La proyección conserva el UUID de origen, sin dar acceso a su registro.

snapshot construye solo el perfil, el espacio vigente, el acuerdo aplicable y los registros permitidos. nido_action centraliza escrituras. Las tablas tienen RLS y permisos mínimos. allows verifica tipo, titular, pertenencia, acuerdo y apertura de cartas. Los adjuntos de cartas están deshabilitados. El bucket privado exige que una referencia visible apunte al objeto. La publicación Realtime se activa si existe. Se requiere integrar pruebas con las APIs reales, validación profunda de todos los cuerpos JSON, concurrencia con conexiones reales, limpieza de objetos huérfanos y paginación.

Las migraciones 004 a 007 añaden triggers transaccionales para la contrapartida de los aportes, la captura de estados de cierre y las ocurrencias personales. El índice de serie impide duplicados. La migración 007 proporciona enumeración de objetos únicamente al rol de servicio y bloquea la eliminación de un perfil que aún tenga una membresía.

La migración 008 conserva las filas existentes y actualiza nido_action y el trigger record_transfer. La acción save admite ingresos en ambos tipos de acuerdo. Crear un aporte exige transfer. La acción reclassify verifica el acuerdo, la titularidad, la versión y la contrapartida privada antes de actualizar los dos movimientos y su historial en una transacción. No se agregan tablas ni tipos de registro. Las preferencias de avisos usan settings, visible solo para su titular. Las reglas de Android y la sesión local permanecen en el dispositivo.

La migración 009 añade nido_share_expense para publicar, con consentimiento del titular, el resumen de una compra almacenada en el dispositivo. Solo acepta una entrada acotada, con el autor autenticado, un acuerdo activo y un reparto validado. El índice de origen evita duplicar el cargo. No admite notas, cuenta ni título. El instalador opcional personal fija los dos identificadores preexistentes de Auth. Las migraciones ordinarias conservan el soporte de varios espacios independientes.
