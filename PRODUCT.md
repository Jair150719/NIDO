# Nido · Prompt maestro para Codex

**Más tiempo juntos, menos tiempo en pantalla.**

Actúa como responsable de arquitectura, desarrollo móvil, diseño de experiencia de usuario, bases de datos, seguridad y pruebas. Construye Nido para Android e iOS en el repositorio de trabajo. Entrega código funcional, verificable y documentado. Si el proyecto ya existe, inspecciona su estructura, conserva el trabajo válido y amplíalo sin borrar datos ni reiniciar la aplicación desde cero.

## 1. Propósito

Nido ayuda a las parejas a guardar recuerdos, organizar planes, cuidarse y gestionar su dinero, con espacio para la autonomía de cada integrante. Debe admitir a muchas parejas independientes. Cada una tendrá un espacio privado para dos personas. Cada persona conservará sus propios datos, incluso si nunca se vincula o deja de estar en pareja.

Diseña las tareas frecuentes para completarlas en pocos segundos. Favorece la comunicación voluntaria, el consentimiento y las experiencias fuera del teléfono. Evita mascotas virtuales, rachas, puntuaciones de amor, clasificaciones, castigos por inactividad, publicidad invasiva, publicaciones públicas, seguidores, ubicación permanente, última conexión, vigilancia de actividad y mensajes de culpa. Nadie debe tener que justificar sus gastos personales, compartir su sueldo o responder para conservar acceso a la aplicación.

## 2. Arquitectura

- Usa preferentemente React Native con Expo, Expo Router y TypeScript. Comprueba la compatibilidad de versiones estables antes de instalar dependencias. Configura compilaciones de desarrollo y módulos nativos cuando hagan falta.
- Usa Supabase Auth, PostgreSQL, Storage privado, Realtime y funciones de servidor para las operaciones que requieran privilegios, validación conjunta o ejecución programada. Implementa notificaciones push para Android e iOS.
- Separa interfaz, lógica de dominio, almacenamiento y sincronización. Centraliza las reglas de permisos y los cálculos de dinero en módulos con pruebas. Aísla datos locales y colas pendientes por usuario y espacio.
- Implementa estados de carga, vacío, error, desconexión y reintento. Indica qué sigue pendiente de sincronización. Evita duplicados al reconectar. Si un permiso cambia durante la desconexión, vuelve a validarlo antes de sincronizar.
- Mantén separados desarrollo, pruebas y producción. Los ejemplos ficticios y el cambio entre perfiles de demostración solo pueden existir en el entorno de demostración.

## 3. Identidad visual

Crea una interfaz cálida, íntima, serena y fácil de leer. Conserva los dos pajaritos sobre una rama al atardecer como ilustración de marca en acuarela. Son un elemento gráfico sin cuidados ni mecánicas de juego. Usa tarjetas inspiradas en álbumes fotográficos, iconos lineales, esquinas redondeadas, sombras suaves y animaciones breves que respeten la reducción de movimiento.

Usa como base coral #E56876, rosa #FADADD, blanco cálido #FFFBF8, crema #FFF1E6, salvia #A8C3B5, lavanda #DCD2F0, celeste #D7EEF7 y marrón #493539. Ajusta los contrastes y añade modo oscuro, tipografía escalable, etiquetas para lectores de pantalla y controles táctiles amplios. Acompaña el color con texto o iconos, especialmente en los saldos.

La interfaz inicial será en español. Prepara traducciones, formatos de fecha y moneda y zonas horarias configurables.

## 4. Cuentas y vinculación

- Ofrece registro, verificación del correo, inicio de sesión, recuperación de contraseña, Google y Apple. Permite configurar foto, nombre, apodo, cumpleaños, zona horaria y preferencias.
- Permite usar «Mis finanzas» desde el registro, sin invitación ni pareja vinculada.
- Para vincular dos cuentas, ofrece código, enlace o QR temporal, de un solo uso y difícil de adivinar. Exige la aceptación de ambas partes. Garantiza en la base de datos un máximo de dos integrantes y una sola pareja activa por persona, incluso ante solicitudes simultáneas.
- Permite elegir nombre del espacio, foto, inicio de relación, fechas importantes y notificaciones. Vincularse deja intacta la privacidad del ciclo y las finanzas. El presupuesto conjunto requiere otro acuerdo explícito.

## 5. Inicio y contador

Muestra nombres, fotos, días juntos, próxima cita, aniversario, recuerdos recientes, fechas y accesos a gestos, nuevo recuerdo y «Registrar gasto». Calcula días, meses, años e hitos de 100, 500 o 1 000 días a partir de la fecha editable. Usa fechas de calendario para evitar desfases.

Permite fijar un resumen financiero opcional con el espacio identificado y cifras ocultas de forma predeterminada. Cada persona decide qué ve en su inicio. Nunca muestres movimientos personales en un panel compartido.

## 6. Recuerdos

Crea una línea de tiempo navegable por mes y año. Cada recuerdo admite varias fotos, título, frase, fecha real, lugar manual opcional, categoría, autor, comentarios, corazones y favoritos. Permite editar y eliminar contenido propio con confirmación, buscar, filtrar, crear álbumes, ver a pantalla completa y descargar fotos autorizadas.

Incluye categorías como nuestra historia, viajes, citas, aniversarios, cumpleaños, primeras veces y momentos cotidianos. Implementa «Un día como hoy» para revivir fechas anteriores. Usa almacenamiento privado, miniaturas y compresión que conserve calidad.

## 7. Calendario compartido

Ofrece vistas mensual, semanal y de agenda. Los eventos incluyen título, descripción, fechas, horas, zona horaria, lugar opcional, categoría, color, recordatorios, repetición, participantes y confirmaciones. Admite aniversarios, cumpleaños, citas, viajes, compromisos, actividades familiares y categorías propias.

Permite aceptar, rechazar, proponer otra fecha y comentar. Al terminar un evento, ofrece guardar un recuerdo. Permite añadir un gasto asociado desde la cita con un selector de privacidad independiente. Vincular una compra personal a un plan compartido jamás debe revelar el importe a la pareja.

La integración con el calendario del dispositivo es opcional. Los vencimientos privados se muestran solo a su titular. Para mostrar pagos comunes en el calendario, pide autorización y oculta los montos de forma predeterminada.

## 8. Mi ciclo y bienestar

Implementa un diario opcional y personal con inicio y fin del periodo, duración, flujo, energía, sueño, síntomas, ánimo y notas. Ofrece las fases menstrual, folicular, ovulatoria y lútea, además de «Sin indicar». Permite corregir datos. Identifica como aproximada toda estimación y explica su incertidumbre. Evita diagnósticos, predicciones de conducta o funciones anticonceptivas.

- Ánimo con selección múltiple e iconos. Incluye feliz, tranquila, cariñosa, sensible, irritable, triste, ansiosa, motivada, cansada, con energía, con ganas de descansar o de estar sola.
- Síntomas. Incluye cólicos, dolor de cabeza o espalda, hinchazón, sensibilidad en los senos, náuseas, antojos, fatiga, acné, cambios de apetito, dificultad para dormir, síntomas personalizados y «Sin molestias».
- Apoyo. Permite pedir un abrazo, descanso, compañía, espacio, escucha, un detalle, tranquilidad o ayuda concreta.

Todos los registros son privados por defecto. Permite compartir solo elementos elegidos, como ánimo, energía, petición de apoyo, síntomas o una fecha. Previsualiza el contenido y permite revocar accesos futuros. Explica la diferencia entre un permiso revocable y un mensaje ya enviado. Protege las restricciones en el servidor. Nunca incluyas información sensible en la pantalla bloqueada.

## 9. Gestos de cariño

Ofrece acciones rápidas y personalizables como «Te extraño», «Estoy pensando en ti», «Te amo», «Te mando un abrazo», «Toma un poco de agua», «¿Ya comiste?», «Descansa un poquito», «Que tengas un bonito día», «Estoy orgulloso de ti», «Gracias por estar en mi vida» y «Cuídate mucho».

Permite animaciones breves, confirmación opcional, entrega por chat y notificación, y respuesta rápida si el sistema lo permite. El receptor puede silenciar gestos o limitar su frecuencia. No exijas una respuesta.

## 10. Hidratación

Permite enviar manualmente un mensaje como «Amor, haz una pausa y toma un vasito de agua ❤️». Ofrece horarios, mensajes personalizados y recordatorios programados solo cuando quien los recibe los acepte. Admite un corazón o agradecimiento opcional. Evita controlar el consumo o puntuar el cumplimiento.

## 11. Chat privado

Implementa mensajería en tiempo real para los dos integrantes con texto, fotos, notas de voz, emojis, reacciones, respuestas, edición y eliminación de mensajes propios, búsqueda, destacados, envío sin conexión, notificaciones y sincronización. Permite enviar gestos, recuerdos o eventos y convertir un mensaje especial en recuerdo con confirmación de lo que quedará visible.

Omite última conexión, indicadores de actividad, lectura obligatoria y avisos por tardar en responder. Evalúa e implementa cifrado de extremo a extremo mediante protocolos y bibliotecas auditadas y mantenidas. Documenta recuperación de claves, dispositivos y limitaciones. No anuncies cifrado de extremo a extremo hasta comprobarlo. Nunca publiques movimientos financieros automáticos en el chat.

## 12. Cartas y cápsulas del tiempo

En «Para cuando llegue el momento» permite escribir cartas con título, texto, fotos, audios, diseño y sobre virtual. Ofrece cartas programadas por fecha, hora y zona horaria, y cartas «Ábreme cuando…» que el destinatario abre libremente. Aplica el bloqueo de las programadas en el servidor, incluidos adjuntos y previsualizaciones. Prueba aniversarios, cumpleaños y cartas para el futuro.

## 13. Nuestros sueños

Crea una lista compartida de experiencias y objetivos con título, descripción, imagen, categoría, fecha tentativa, subtareas, comentarios y presupuesto opcional. Usa los estados «Algún día», «En planificación», «En progreso» y «Cumplido». Incluye ideas como viajar, aprender a cocinar, preparar un hogar o ver un amanecer.

Permite vincular un sueño a una meta de ahorro común con permiso de ambos. Muestra solo el avance que corresponda al espacio compartido. Al cumplirlo, ofrece convertirlo en un recuerdo.

## 14. Tiempo para nosotros

En «Nuestro momento», permite acordar un periodo de tiempo de calidad, silenciar notificaciones prescindibles de Nido e invitar a guardar el teléfono. Ofrece cocinar, caminar, cenar, conversar, bailar, ver una película o hacer un pícnic. Cualquiera puede terminar el momento libremente. Al finalizar, ofrece guardar un recuerdo sin insistir. Evita bloquear el dispositivo, vigilar otras aplicaciones o medir cumplimiento individual.

## 15. Ideas para citas

Filtra propuestas por presupuesto elegido, tiempo disponible, actividades en casa, al aire libre, gratuitas, románticas, creativas o a distancia. «Sorpréndenos» selecciona una idea compatible con las preferencias de ambos. Permite guardarla en el calendario. Si se autoriza, usa el presupuesto compartido de citas como filtro. Jamás deduzcas recomendaciones a partir del saldo privado de la otra persona.

## 16. Finanzas personales y en pareja

Construye «Finanzas» como una sección completa, accesible desde Inicio y Nosotros. La pantalla debe responder rápidamente cuánto entró, cuánto se gastó, qué pagos faltan, cuánto se reservó y cuánto queda disponible. Ofrece dos vistas claras, «Mis finanzas» y «En pareja». Identifica siempre dónde se guardará un movimiento.

### 16.1. Tres formas de organizarse

| Modalidad | Funcionamiento | Qué puede ver la pareja |
| --- | --- | --- |
| Personal, predeterminada | Cada persona administra sueldo, ingresos extra, cuentas, gastos, presupuesto y metas propias. Funciona también sin pareja vinculada. | Ningún dato financiero personal. |
| Mixta | Cada uno conserva su presupuesto y acuerdan compartir algunos gastos, aportes o metas. Se admiten aportes fijos o variables. | Solo los datos acordados para el espacio común. Pueden acordar porcentajes sin revelar sueldos. |
| Conjunta | Ambos eligen qué sueldos e ingresos integrar en un presupuesto familiar. Pueden aportar el 100 % de los sueldos elegidos y reservar dinero individual. | Los ingresos expresamente incluidos, gastos comunes, aportes, pagos, metas y totales del presupuesto conjunto. |

«Unir sueldos» significa sumar en el presupuesto los importes que cada persona autorizó. Nido registra y calcula. En esta versión no conecta bancos, solicita claves bancarias, mueve dinero, cobra ni ejecuta pagos.

### 16.2. Pasar de personal a pareja y volver

1. En «Mis finanzas», ofrece «Crear presupuesto en pareja». Si falta vinculación, explica el paso y permite seguir con el presupuesto personal.
2. La propuesta contiene modalidad, moneda, periodo, fecha de inicio, categorías, método de reparto y aportes previstos. Cada persona selecciona y autoriza sus propias fuentes de ingresos. Quien invite jamás puede habilitar datos de la otra persona.
3. Muestra una vista previa titulada «Esto verá tu pareja». Detalla importes, campos, fechas y reglas de repetición. En modalidad mixta permite compartir únicamente el monto acordado. Avisa si una proporción pudiera revelar indirectamente información sobre ingresos.
4. Solicita aceptación de ambos sobre la misma versión. Si se rechaza o vence la invitación, conserva las finanzas personales sin cambios. Cualquier ampliación de acceso requiere un acuerdo nuevo.
5. Inicia el espacio común desde la fecha acordada. El historial anterior sigue privado. Permite incorporar movimientos anteriores seleccionados expresamente, con vista previa, sin notas, comprobantes ni datos de cuenta salvo autorización concreta.
6. Permite que cualquiera detenga inmediatamente sus aportes automáticos y el acceso futuro a sus datos personales, o vuelva al modo personal sin terminar la relación. Si se cierra el presupuesto conjunto, detén las reglas, conserva las cuentas personales y ofrece a cada integrante su propio estado de cierre de los movimientos ya compartidos. Explica antes de compartir qué constancias conservará cada uno.
7. Para pasar un gasto ya registrado de personal a compartido, reutiliza su identificador de origen y crea solo la proyección autorizada. Muestra cómo cambiarán ambos resúmenes antes de confirmar. Evita copias que dupliquen el gasto o expongan campos privados.

### 16.3. Sueldos, ingresos y cuentas

- Permite configurar sueldo neto, fecha de cobro, frecuencia semanal, quincenal o mensual, fecha de fin opcional y cuenta de destino. Admite varias fuentes, trabajo independiente, ventas, comisiones, horas extra, bonos, regalos y entradas irregulares.
- Registra ingresos previstos y cobrados por separado. Permite confirmar, modificar, omitir o posponer cada cobro. Un cobro confirmado reemplaza su previsión para ese periodo. Un aumento de sueldo solo cambia los periodos futuros desde la fecha que se elija.
- Soporta efectivo, cuenta bancaria manual, billetera digital, tarjeta y fondo común, con nombre, moneda y saldo inicial. El saldo inicial se registra por separado de los ingresos del mes.
- Usa soles peruanos (PEN, S/) como opción inicial configurable. Define una moneda por presupuesto. Mantén separadas monedas distintas salvo conversión explícita con importe, tasa y fecha registradas.

### 16.4. Registrar cada gasto en segundos

Desde «+ Gasto», abre el teclado numérico, muestra importe, categoría y selector «Personal / Compartido» siempre visible. Usa hoy y la cuenta habitual como valores editables. Si hay dudas sobre la visibilidad, elige personal. Pide el reparto solo si el gasto es compartido. Ofrece detalles opcionales sin bloquear el registro rápido.

Guarda fecha y hora, importe, tipo, categoría y subcategoría, concepto, cuenta o medio de pago, autor, quién pagó, estado, recurrencia, nota y comprobante privado opcional. Incluye gastos fijos y variables, compras pequeñas, suscripciones, cuotas, devoluciones y vencimientos. Permite buscar, filtrar, corregir, anular con confirmación y reutilizar movimientos frecuentes.

Categorías iniciales editables. Incluye vivienda, alimentación, servicios, transporte, salud, educación, deudas, compras, entretenimiento, citas, regalos, viajes, mascotas reales, imprevistos y otras. Permite crear categorías propias. Los ahorros deben tener registro y progreso separados del consumo.

### 16.5. Distribución del sueldo y presupuesto

- Ofrece periodos por mes, quincena o ciclo de cobro, con fecha de inicio configurable. Crea planes por monto o porcentaje para gastos fijos, gastos variables, ahorro, metas, deudas y dinero libre. Permite partir del periodo anterior o desde cero.
- Muestra lo asignado y lo pendiente de asignar. Si las asignaciones exceden el ingreso previsto, indica la diferencia y deja corregirla. Permite presupuesto con ingresos variables, sin sueldo fijo o con un solo ingreso en el hogar.
- Por categoría muestra límite, gasto confirmado neto de devoluciones, compromisos pendientes y margen restante. Calcula el margen como límite menos gasto neto menos compromisos aún pendientes. Al pagar una factura, reemplaza el compromiso por el pago sin descontarlo dos veces.
- Distingue saldo efectivo, presupuesto y proyección. El saldo efectivo parte del saldo inicial y los flujos de dinero confirmados de las cuentas incluidas. El disponible libre descuenta del saldo líquido las obligaciones pendientes y las reservas aún incluidas en ese saldo, sin duplicar partidas. Explica con un desglose cómo se calcula cada cifra. Separa los cobros esperados de lo que puede gastarse hoy.
- Muestra resultados negativos en lugar de ocultarlos. Permite decidir si el remanente pasa al siguiente periodo, se destina a una meta o se deja sin asignar. Ofrece avisos voluntarios por límite próximo, vencimiento y resumen mensual. Evita mensajes de reproche.

### 16.6. Gastos compartidos, aportes y reembolsos

Permite pagar desde el fondo común, desde una cuenta personal o entre ambas personas. Para pagos adelantados registra cuánto desembolsó cada integrante y cuánto le corresponde asumir. Ofrece reparto en partes iguales, proporcional a ingresos autorizados, por porcentajes acordados, por montos fijos o a cargo de una sola persona.

- Comprueba que el reparto sume el total. Especifica una regla estable para repartir centavos sobrantes. Si los ingresos suman cero o falta autorización, pide un reparto manual. Guarda la regla y los importes utilizados en cada operación. Un cambio de sueldo no altera repartos antiguos.
- En modalidad proporcional, calcula la cuota de cada persona multiplicando el total por su ingreso autorizado y dividiendo entre la suma de ingresos autorizados. Permite usar porcentajes pactados como alternativa.
- En gastos adelantados, calcula el saldo por persona como lo pagado menos su cuota, ajustado por reembolsos ya confirmados. Muestra en lenguaje simple quién tiene pendiente devolver cuánto. Permite registrar abonos parciales y marcar la liquidación tras confirmación de la contraparte. Un gasto pagado íntegramente por el fondo común reduce el fondo una vez y por defecto no genera deuda entre personas.
- Separa los aportes previstos de los realizados. Al unir sueldos, distingue el presupuesto disponible del dinero efectivamente registrado en el fondo. Etiqueta las transferencias relacionadas con un mismo identificador. El aporte al fondo es una entrada para el fondo y una salida para la cuenta de origen. Al consolidar ambas vistas, cuenta el sueldo una sola vez y excluye transferencias internas.
- El pago de una tarjeta cancela la obligación de una compra ya registrada. Un reembolso entre integrantes liquida un saldo. Una devolución de una tienda reduce el gasto de la categoría original. Una reserva de ahorro aparta dinero. Evita registrar cualquiera de estos movimientos como un nuevo consumo o sueldo.
- Ambos pueden crear movimientos comunes. Permite corregir los propios y proponer cambios en los ajenos. Exige acuerdo para cambios que modifiquen el reparto ya aceptado o una liquidación confirmada. Conserva un historial de cambios visible solo para las personas autorizadas.

### 16.7. Metas, informes y uso cotidiano

- Crea metas personales o compartidas con importe objetivo, fecha opcional, aportes, retiros y progreso. Permite vincular «Nuestros sueños» para ahorrar para un viaje, una vivienda, una cita u otro proyecto. Identifica los ahorros reservados y los realmente depositados.
- Muestra resumen del periodo, próximos pagos, últimas operaciones, entradas por fuente, gastos por categoría, comparación mensual, evolución del ahorro y saldos por liquidar. Incluye gráficos sencillos con tabla accesible de importes. Ofrece filtros por fecha, categoría, cuenta, persona y estado, siempre limitados a datos autorizados.
- Permite exportar CSV y PDF por periodo y espacio con vista previa de campos. No mezcles en la exportación compartida información privada. Evita cifras sensibles en notificaciones, widgets, registros de errores, telemetría y pantallas bloqueadas.
- Ofrece un resumen semanal o mensual opcional y una revisión breve conjunta. Da prioridad al registro rápido, plantillas y pagos recurrentes. No envíes a una persona alertas sobre compras privadas de la otra ni generes comparaciones sobre quién aporta más.

### 16.8. Pruebas de aceptación con soles peruanos

Usa datos ficticios y convierte estos escenarios en pruebas automatizadas independientes.

| Caso | Datos | Resultado esperado |
| --- | --- | --- |
| Personal | Saldo inicial S/ 0, sueldo cobrado S/ 2 500, extra recibido S/ 300, gastos pagados S/ 1 200 y ahorro de S/ 400 reservado dentro del saldo. | Ingresos S/ 2 800, saldo líquido S/ 1 600 y disponible libre S/ 1 200. La pareja no ve ninguno de los movimientos. |
| Mixta | A aporta S/ 600 y B aporta S/ 400 sin compartir sueldos. Pagan S/ 350 del fondo. | Fondo restante S/ 650. Sin deuda personal ni sueldos visibles. |
| Sueldos unidos | A cobra S/ 3 000 y B cobra S/ 2 000. Ambos aportan el 100 % al fondo. Pagan S/ 1 500 y reservan S/ 500 dentro de ese fondo. | Ingreso conjunto S/ 5 000, saldo S/ 3 500 y libre S/ 3 000. Los aportes no elevan el ingreso a S/ 10 000. |
| Reparto proporcional | Ingresos autorizados de S/ 3 000 y S/ 2 000. A adelanta S/ 1 000. | Cuotas de S/ 600 y S/ 400. B debe S/ 400 a A. Tras devolver S/ 150 y confirmarse, quedan S/ 250. El gasto total sigue siendo S/ 1 000. |
| Pago pendiente | Límite de S/ 800, gasto confirmado S/ 200 y recibo pendiente S/ 100. | Margen S/ 500 antes y después de pagar el recibo. |
| Cambio de modo | Se activa la modalidad mixta en julio, se comparte una compra de junio y luego se vuelve al modo personal. | Solo se incluye la compra autorizada, una vez. Las reglas futuras se detienen y los demás movimientos de junio siguen privados. |

Prueba además reparto 50/50 de S/ 10,01, ingresos cero, fin de mes, gastos por encima del límite, recibos repetidos, pagos con tarjeta, devoluciones, ediciones simultáneas, uso sin conexión, reintentos y revocación de permisos.

## 17. Widgets

Implementa widgets para Android e iOS con contador, foto favorita, próxima cita o aniversario, frase especial, «Te extraño», «Estoy pensando en ti» e hidratación. Añade un acceso opcional a «Registrar gasto» que abra el formulario tras desbloquear. Permite elegir tamaño, color, imagen, tipografía y contenido. Evita mostrar información sensible. Habilita acciones rápidas cuando el sistema operativo lo permita.

## 18. Notificaciones

Ofrece horarios de descanso, silencio, límites de frecuencia, resumen diario opcional y preferencias por tipo de evento, carta, mensaje, gesto, hidratación y vencimiento. Permite ocultar contenido. Agrupa avisos para reducir interrupciones. Cancela recordatorios obsoletos cuando algo se pague, edite, anule o deje de compartirse. Nunca envíes avisos de ausencia, presión para responder o pérdida de rachas.

## 19. Navegación

Conserva cinco pestañas inferiores.

| Pestaña | Contenido |
| --- | --- |
| Inicio | Contador, próximos planes, gestos, nuevo recuerdo, acceso a Finanzas y registro rápido de gasto. |
| Recuerdos | Álbumes, línea de tiempo, fotos, comentarios y favoritos. |
| Calendario | Eventos, citas, recordatorios, acceso personal a Mi ciclo y vencimientos autorizados. |
| Chat | Mensajes, audios, gestos y contenido compartido voluntariamente. |
| Nosotros | Finanzas, sueños, cartas, tiempo de calidad, ideas para citas, temas, privacidad y configuración. |

En Finanzas, organiza la vista por Resumen, Movimientos, Presupuesto y Metas. Mantén visible el espacio activo. Sin pareja vinculada, conserva los accesos personales y ofrece la vinculación como opción.

## 20. Modelo de datos y consistencia

Crea migraciones SQL versionadas, claves, índices, restricciones, fechas de creación y actualización, reglas de eliminación y políticas de acceso. Adapta los nombres al repositorio y documenta las relaciones.

- Identidad y pareja — profiles, couples, couple_members, couple_invitations.
- Recuerdos — memories, memory_photos, memory_comments, memory_reactions, albums.
- Calendario — events, event_participants, event_comments, event_reminders.
- Bienestar — cycle_entries, cycle_symptoms, cycle_sharing_permissions, wellbeing_updates.
- Comunicación — messages, message_reactions, message_attachments, love_gestures, hydration_reminders.
- Experiencias — love_letters, letter_attachments, shared_goals, goal_tasks, quality_time_sessions, date_ideas.
- Finanzas — financial_spaces, financial_agreements, financial_consents, financial_accounts, income_sources, financial_categories, financial_transactions, transaction_splits, recurring_rules, budget_periods, budget_allocations, contributions, settlements, savings_goals, savings_movements, financial_attachments y financial_change_log.
- Preferencias — notification_preferences, device_tokens, user_settings.

Cada espacio financiero tendrá un único propietario personal o una pareja, nunca ambos. Representa la porción compartida con campos explícitos y aislados. Evita que consultas relacionadas revelen la fuente privada. Guarda importe en unidades monetarias menores enteras o decimales exactos con moneda y reglas de redondeo documentadas. Evita operaciones monetarias con coma flotante binaria.

Usa una sola fuente de verdad para los movimientos. Aportes, liquidaciones y reservas deben referenciar sus operaciones, sin sumar dos veces el mismo flujo. Crea transacciones atómicas para repartos, transferencias, cambio de modalidad y liquidaciones. Usa claves de idempotencia para sincronización y ocurrencias recurrentes. Mantén versiones para detectar conflictos de edición.

## 21. Privacidad, seguridad y desvinculación

- Aplica Row Level Security a todas las tablas privadas. Valida identidad, pertenencia vigente y permisos en cada operación, incluidas funciones, vistas, archivos, suscripciones en tiempo real y exportaciones. Los datos privados de ciclo y finanzas pertenecen únicamente al titular.
- Usa sesiones protegidas, almacenamiento local seguro, biometría o PIN opcionales, enlaces firmados de corta duración, validación de archivos y entradas, límites de solicitudes y copias de seguridad restaurables. Nunca guardes claves administrativas en la app. Evita registrar datos sensibles en trazas.
- Permite revisar consentimientos, exportar datos propios, cerrar sesiones, eliminar la cuenta y desvincularse unilateralmente. Explica qué sucederá con recuerdos, cartas, metas y movimientos comunes antes de confirmar. Evita perder el acceso al presupuesto personal cuando se cierre el espacio de pareja.
- Al desvincularse, revoca accesos comunes, detén nuevas entregas, reglas, aportes y notificaciones entre integrantes. Elimina o invalida cachés compartidas y suscripciones en cuanto cada dispositivo reciba el cambio. Aísla el estado de cierre que corresponda a cada titular. Una nueva pareja comienza con un espacio nuevo sin acceso al anterior.
- Minimiza los datos recopilados. No vendas información ni integres rastreadores publicitarios. Incluye gestión de consentimiento y documentación sobre conservación, eliminación y límites de revocación de archivos ya descargados.

## 22. Personalización

Permite elegir nombre de la relación, apodos, fotos, fondo, colores, tipografía, iconos, formato del contador, frase, aniversario, orden de accesos, moneda y preferencias. Incluye temas de atardecer romántico, flores de primavera, cielo estrellado, bosque tranquilo, océano, minimalista y vintage fotográfico. La visibilidad de información privada se configura de manera individual.

## 23. Plan de implementación

1. **Fundamentos.** Arquitectura, diseño, migraciones, autenticación, vinculación y pruebas de aislamiento entre cuentas y parejas.
2. **Vida en pareja.** Inicio, contador, recuerdos, comentarios y calendario.
3. **Finanzas personales.** Implementa un recorrido completo desde el registro sin pareja hasta el cierre mensual con ingresos, gastos, presupuesto, ahorro e informes.
4. **Finanzas de pareja.** Introduce acuerdos, modalidad mixta y conjunta, aportes, repartos, saldos, reembolsos, cambios de modalidad y pruebas numéricas de la sección 16.
5. **Comunicación.** Chat, gestos, agua y notificaciones.
6. **Bienestar.** Mi ciclo, síntomas, ánimo, privacidad y solicitudes de apoyo.
7. **Experiencias.** Cartas, cápsulas, sueños vinculados al ahorro, citas y tiempo de calidad.
8. **Personalización y rendimiento.** Widgets, temas, accesibilidad, sincronización y optimización.
9. **Distribución.** Pruebas de extremo a extremo, privacidad, estabilidad, compilaciones, requisitos de las tiendas y documentación.

En cada fase implementa interfaz, persistencia, reglas de negocio y pruebas. Prueba con cuatro cuentas ficticias agrupadas en dos parejas, además de una cuenta individual. Comprueba que una pareja no pueda leer ni modificar datos de otra, que un integrante no vea el sueldo privado del otro y que una invitación pendiente o caducada no conceda acceso. Verifica la revocación al desconectarse y reconectarse. Comprueba el comportamiento en dos dispositivos reales cuando estén disponibles e indica los escenarios todavía pendientes.

## 24. Entregables

Entrega el código fuente completo, sistema de diseño, aplicación para Android e iOS, configuración reproducible del backend, esquema de datos, migraciones, permisos, archivo .env.example sin secretos, datos de prueba aislados y pruebas automatizadas.

Incluye instrucciones de instalación, ejecución, notificaciones, compilación para APK, AAB e iOS, restauración y mantenimiento. Entrega ejemplos financieros reproducibles, una matriz de visibilidad para cada modalidad y una lista de funciones terminadas, pendientes y verificadas. Distingue una compilación efectivamente generada de instrucciones para generarla.

## 25. Cómo comenzar y mantener la continuidad

Inspecciona el entorno y el repositorio. Lee las instrucciones existentes y actualiza o crea PRODUCT.md, ARCHITECTURE.md, DESIGN_SYSTEM.md, DATABASE.md, SECURITY.md, FINANCES.md, ROADMAP.md, PROGRESS.md y AGENTS.md, conservando las instrucciones vigentes. Documenta en FINANCES.md los cálculos, redondeos, escenarios de transición, tratamiento de reembolsos y pruebas de la sección 16.

Empieza a implementar en la misma sesión y avanza por las fases. Escribe el código, instala dependencias compatibles, corre pruebas y corrige errores. Si ya existe una parte funcional, compruébala y continúa desde el primer requisito pendiente. Si necesitas una credencial externa, identifica la dependencia, explica cómo configurarla de forma segura y sigue con las tareas independientes.

No presentes una simulación como una integración real. Al cerrar cada sesión, actualiza PROGRESS.md e informa qué ejecutaste, qué verificaste, qué falta y cuál es el siguiente paso. No publiques en tiendas, contrates servicios de pago ni operes con dinero real sin autorización expresa.

Evalúa cada pantalla según el propósito de Nido. Una pareja debería poder anotar un gasto, ver si alcanza para su próxima cita y guardar el celular.

