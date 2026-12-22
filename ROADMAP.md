# Estado por fase y próximos pasos

| Fase | Implementado en el código | Pendiente para completar la especificación |
| --- | --- | --- |
| 1. Fundamentos | Expo Router, Auth por correo, OAuth, recuperación, perfil, invitación por código, dos plazas, políticas SQL y demo aislada | Verificar proveedores reales, caducidad, concurrencia y recuperación de sesiones en móviles. QR y enlace adicionales |
| 2. Vida en pareja | Portada, contador, hitos, fotos múltiples, álbumes, favoritos, comentarios, búsqueda, agenda, mes, semana y respuestas | Miniaturas, fotos de perfil de ambos, fechas importantes configurables, eventos recurrentes, sugerencias de fecha estructuradas y recordatorios |
| 3. Finanzas personales | Gasto rápido, previsiones recurrentes, confirmación, tarjeta, cuentas manuales, límites, reservas, metas, exportación CSV y PDF | Comprobantes, subcategorías, plantillas y edición de series futuras, otros ciclos de presupuesto, tipo de cambio, cierres mensuales, comparativas y resumen avanzado |
| 4. Finanzas en pareja | Acuerdos, aportes con contrapartida privada, reparto por mitades o porcentaje, reembolso confirmado, proyección y constancias | Fuentes autorizadas y reparto proporcional en interfaz, pagos combinados, aportes automáticos, aprobación de correcciones, revisión conjunta y controles de sobreliquidación concurrente |
| 5. Comunicación | Chat con texto, imágenes, voz, respuestas, destacados, gestos, agua manual, cola volátil de texto, SQL y trabajador de avisos | Cifrado extremo a extremo auditado, cola cifrada durable, límites de frecuencia, horarios, hidratación programada con consentimiento, pruebas reales de voz y push |
| 6. Bienestar | Diario privado editable, fechas, flujo, energía, ánimo, síntomas y petición de apoyo, selección y revocación | Síntomas personalizados, iconos de todos los estados y validación de accesibilidad. No se hacen estimaciones médicas |
| 7. Experiencias | Cartas de texto programadas o libres, sueños, ideas filtradas, costo de la cita y tiempo sin pantalla | Adjuntos protegidos para cartas, subtareas y vínculo consentido con ahorros, filtros y preferencias individuales de citas, coordinación remota de momentos |
| 8. Personalización | Siete paletas, modo oscuro, zona, moneda, preferencias de inicio, exportación y baja de cuenta | Widgets nativos, biometría, diseño configurable, traducciones, optimización y accesibilidad en dispositivos |
| 9. Distribución | Lockfile, configuración EAS, pruebas de dominio, SQL y navegador, bundles de ambas plataformas | Proyecto Supabase de ensayo, auditoría de privacidad y seguridad, restauración, pruebas en dos teléfonos reales, firma, APK, AAB, IPA y revisión de tiendas |

El siguiente paso de mayor impacto es el ensayo de extremo a extremo con un proyecto Supabase aislado y dos teléfonos. Probar invitaciones simultáneas, mensaje pendiente al desconectar, revocación desde el segundo teléfono, carta programada en zonas distintas, permisos de cámara y audio, cierre del fondo y vinculación nueva. No incorporar datos sensibles hasta validar los controles.

Actualización 0.2.0. Ya se entregaron la pantalla de Finanzas, comparación de seis meses y desglose interactivo, un APK local firmado con WebView y una versión web instalable. Siguen pendientes la sincronización entre teléfonos en el entorno real, las pruebas físicas y la distribución nativa de Expo.
