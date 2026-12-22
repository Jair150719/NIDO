# Diseño y accesibilidad

La portada combina la acuarela original de dos aves al atardecer, el tiempo compartido y una invitación a dejar el teléfono. El logotipo usa un corazón sobre un nido dibujado en SVG. Los retratos y paisajes de la demo son imágenes sintéticas. No hay rachas, rankings, lectura obligatoria ni estado de conexión de la pareja.

La paleta y los componentes viven en src/ui.tsx. Fondo #FFFBF8, tinta #493539, coral #E56876, acento oscuro #C34D5F, coral de botones #CE5163, crema, salvia y lavanda para acciones. El tema oscuro usa tinta clara sobre ciruela. Los iconos lineales se acompañan de texto o nombre accesible. Lora identifica títulos y contador. DM Sans se usa en texto y controles. La escala del sistema queda habilitada.

Los paneles se abren desde abajo en teléfono y centrados en pantallas anchas. Inicio se reorganiza a 760 y 985 puntos. Las acciones primarias tienen una altura mínima de 46 puntos, con áreas táctiles ampliadas en botones de iconos. Las imágenes usan esquinas suaves y las tarjetas un borde cálido. No se requiere movimiento para entender el estado. Las cifras del inicio se ocultan inicialmente. Quedan la auditoría con VoiceOver, TalkBack, tamaños extremos de fuente, contraste de todos los estados, personalización de accesos.
