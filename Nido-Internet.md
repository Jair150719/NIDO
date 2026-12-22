# Nido V4 para dos personas

## Instalar en los dos Android

Abre **Nido.apk** en ambos teléfonos. Si ya usas la V4, elige **Actualizar** y conserva sus datos. No hace falta repetir la configuración ni el vínculo existentes. Requiere Android 8 o posterior y Android System WebView actualizado. Si Android te pide permitir la instalación desde el navegador o desde Archivos, puedes retirar ese permiso después. El nombre visible es **Nido**. Si también tienes la V3, puedes distinguir la versión conectada por el número **0.5.1** en Información de la aplicación. La V3 permanece instalada con sus datos y su vínculo Wi-Fi. No borres ni desinstales la V3. Las cuentas, movimientos y recuerdos anteriores no se copian automáticamente.

## Configuración inicial

Solo quien creó el proyecto de Supabase realiza estos pasos. En la primera pantalla de Nido pulsa **Configurar por primera vez**. Los botones abren el panel de tu proyecto en el navegador. Si te pide iniciar sesión en el panel, usa la cuenta con la que creaste el proyecto. No compartas esa cuenta. Si no ves el menú completo en el teléfono, elige **Sitio de escritorio** o **Versión para ordenador** en el menú del navegador.

1. Pulsa **Abrir ajustes de Supabase**. En Authentication → Sign In / Providers desactiva **Allow new users to sign up**. Mantén el acceso por correo y contraseña. Deja desactivadas las altas anónimas. Guarda los cambios y vuelve a Nido.
2. Toca **Siguiente → Abrir usuarios**. Se abre Authentication → Users. Es normal que la lista esté vacía. Arriba a la derecha pulsa **Add user → Create new user**. Escribe tu correo, usa una contraseña nueva, marca **Auto Confirm User** y pulsa **Create user**. Repite con autorización de tu pareja, su correo y una contraseña temporal distinta. Confirma solo correos cuya titularidad hayan comprobado. Si ya existen las dos cuentas, no las dupliques. Revisa que sean exactamente las dos de ustedes.
3. Vuelve a Nido y pulsa **Ya veo las dos cuentas → Copiar SQL → Abrir editor SQL**. En el área vacía de la consulta nueva, mantén pulsado y elige **Pegar**. Revisa la consulta y pulsa **Run**. También puedes abrir Nido-para-dos.sql en un ordenador, copiarlo completo y pegarlo en SQL Editor → New query. Hazlo una sola vez, en un proyecto nuevo y exclusivo. Si aparece «Nido preparado para dos cuentas», está listo.
4. Vuelve a Nido y pulsa **Continuar → Ir al inicio de sesión**. Cada persona debe entrar en la app con el correo y contraseña de su propia cuenta creada en el paso 2. Cambien las contraseñas temporales en **Mi perfil → Privacidad → Cambiar contraseña** y elijan sus nombres en **Mi perfil → Editar perfil**.

## Vinculación por internet

En un teléfono pulsa **Vincular pareja → Crear código de invitación → Compartir código**. En el otro, pega el código en **¿Recibiste un código?** y toca **Aceptar y vincular**. Es de un solo uso y dura 24 horas. Evita los códigos N2 de la versión local. Para el presupuesto común hace falta una propuesta y una aceptación adicionales.

Ambos necesitan internet para iniciar sesión y acceder al espacio común. Pueden usar datos móviles o redes Wi-Fi diferentes. Los mensajes confirmados quedan en el servidor para cuando la otra persona abra la app. Si un texto aparece pendiente, mantén la aplicación abierta hasta que se envíe. La cola temporal se pierde al cerrar. Los avisos de contenido nuevo requieren que Nido esté abierto. Los recordatorios de planes guardados pueden funcionar con la app cerrada. No se configuró un servicio de notificaciones push.

## Privacidad y datos anteriores

- El diario y los registros financieros personales que crees en esta edición quedan cifrados en ese teléfono. No se trasladan automáticamente a otro dispositivo y pueden perderse si borras los datos o desinstalas la app. Los perfiles de la V3 son independientes.
- El nombre de perfil, preferencias y archivos de perfil se guardan en Supabase. Los mensajes, fotos y demás contenido compartido, el presupuesto común y las transferencias expresas con su contrapartida contable pasan por Supabase. El acceso normal de la pareja excluye tu saldo privado. La administración del proyecto tiene privilegios sobre el contenido del servidor. No hay cifrado de extremo a extremo verificado.
- Para compartir una compra, la vista previa muestra la información que se publicará. La cuenta, concepto y notas personales se quedan en el teléfono. Compartir una selección del ciclo publica únicamente el texto que decidas enviar.
- La sesión se conserva en el dispositivo. Usa el bloqueo de pantalla de Android y cierra sesión antes de prestar el teléfono. Para obtener una copia de consulta usa Mi perfil → Privacidad → Exportar mis datos. Guarda el archivo de forma privada. La exportación no está cifrada y no es una copia restaurable.
- El plan gratuito de Supabase tiene límites de espacio y transferencia y puede pausarse por inactividad. Revisa Usage y el [plan vigente](https://supabase.com/pricing) en el panel.

## Si algo se detiene

- Si no aparece **Add user**, asegúrate de estar en Authentication → Users del proyecto adecuado, con la cuenta administradora. Si el menú está oculto, usa la vista de escritorio.
- Si aparece «Configura únicamente las dos cuentas», verifica la lista de usuarios antes de ejecutar el SQL. Si el proyecto ya tiene tablas o archivos, no los borres para forzar la instalación. El archivo está diseñado para detenerse en ese caso.
- Si aparece «Falta instalar Nido-para-dos.sql», revisa el resultado del paso 3 y pulsa **Reintentar**. Si ejecutaste el archivo de la versión anterior con las ocho primeras migraciones, revisa las migraciones antes de añadir solo la 009 para gastos compartidos desde el teléfono.
- No elimines y recrees usuarios para cambiar su contraseña. Los dos identificadores originales quedan fijados en la base. Una cuenta nueva obtiene otro identificador aunque uses el mismo correo.
- Para recibir ayuda, indica en qué paso te detuviste y copia el mensaje del error. No envíes contraseñas, tokens, claves administrativas, direcciones de correo ni capturas de datos personales.
