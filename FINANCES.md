# Finanzas de Nido

El objetivo es registrar un gasto en pocos segundos y comprobar si queda margen para un plan. Nido registra movimientos manuales. No accede a bancos, no solicita credenciales bancarias y no ejecuta pagos.

## Visibilidad por modalidad

| Dato | Personal | Mixta | Conjunta |
| --- | --- | --- | --- |
| Sueldo y transacciones personales | Titular | Titular | Titular |
| Ingreso registrado directamente en el fondo | No aplica | Ambos | Ambos |
| Aporte, fecha e importe acordado | No aplica | Ambos | Ambos |
| Cuenta de origen y salida del aporte | Titular | Titular | Titular |
| Nota y cuenta de un gasto personal proyectado | Titular | Titular | Titular |
| Categoría, fecha, monto y reparto de la proyección | Titular | Ambos | Ambos |
| Costo estimado que se escribe en un plan compartido | Ambos si hay pareja | Ambos | Ambos |
| Cálculo personal de si alcanza para una cita | Titular | Titular | Titular |
| Cierre de un acuerdo anterior | Copia propia | Copia propia | Copia propia |

El espacio inicial es personal. La vinculación por código no otorga acceso financiero. Una propuesta define modalidad, moneda, fecha, periodo mensual y aporte previsto por persona. El acuerdo se identifica con UUID, es inmutable y requiere aceptación de la contraparte. Rechazar, cerrar o dejar caducar una propuesta no modifica los libros personales. Nadie habilita el sueldo ajeno. Ambas modalidades admiten el registro voluntario de ingresos en el fondo. La selección y sincronización automática de fuentes aún no está implementada.

## Ingresos y transferencias desde la V3

En Personal, Ingreso crea una entrada solo en el espacio del titular. En pareja, Ingreso crea una entrada solo en el acuerdo activo, tanto en Mixta como en Conjunta. La acción Transferir desde mi saldo muestra el efecto en los dos saldos y exige confirmación. Una transferencia genera un aporte común y una salida privada enlazada. Los saldos y los gráficos se calculan sobre los registros del espacio seleccionado.

En la V2, la acción rápida del fondo podía crear un aporte al registrar dinero nuevo. La app no puede distinguir ese error de una transferencia real. Para corregirlo, el titular abre la transferencia en Movimientos del mes correspondiente y confirma Corregir como ingreso en pareja. La operación exige el acuerdo vigente, el aporte y la salida confirmados, mismo titular, importe y moneda, y la versión actual. Cambia el aporte a ingreso y anula la salida privada. Conserva las identidades de los registros y el saldo del fondo. La otra persona recibe el ingreso compartido al sincronizar. No recibe la salida ni el saldo personal.

## Cálculo

- Se introduce 10,01 o 10.01 y se almacena el entero 1001. Se aceptan hasta dos decimales, importes positivos y hasta diez dígitos enteros. PEN es la moneda inicial. Una cuenta con movimientos conserva su moneda. La conversión entre monedas no está habilitada.
- El reparto proporcional multiplica el total en centavos por el peso del primer integrante y divide por la suma de los pesos. BigInt evita perder precisión en el producto. Se redondea al centavo más cercano y un empate favorece al primer integrante en el orden estable de vinculación. El segundo recibe el resto exacto. Con dos pesos cero se requiere una decisión manual. La interfaz permite mitad o porcentaje pactado. El motor de reparto acepta importes autorizados como pesos. No consulta sueldos automáticamente.
- El saldo líquido acumula saldo inicial, cobros, devoluciones y aportes recibidos menos pagos confirmados, salidas al fondo y cancelaciones de tarjeta hasta el final del mes seleccionado. Las entradas del mes excluyen saldos iniciales y aportes. El gasto neto descuenta devoluciones. Una compra con tarjeta genera una obligación y un gasto. El pago posterior reduce saldo y obligación, sin nuevo consumo.
- Disponible libre = saldo líquido menos pagos pendientes del periodo, deuda de tarjeta y reservas acumuladas dentro del saldo. Las previsiones de ingreso no aumentan este disponible. El margen de categoría se obtiene restando del límite el gasto neto y los compromisos pendientes. Los negativos se muestran. El presupuesto por asignar parte de ingresos, aportes y cobros esperados del periodo menos límites.
- El fondo registra el aporte y una salida privada enlazada por el UUID del aporte en la misma transacción. Solo se admiten aportes confirmados en la misma moneda. El único cambio admitido es la corrección descrita arriba. En la consolidación del motor las transferencias se compensan. No registres dos veces un sueldo manual como ingreso personal e ingreso común. Usa el aporte si ya anotaste el cobro personal.
- Cuando alguien adelanta, su saldo es lo pagado menos su cuota. Un reembolso parcial resta la deuda solo tras la confirmación del otro integrante. No aumenta el consumo. Un gasto desde el fondo reduce su saldo sin generar deuda. Los adelantos quedan bloqueados para edición. Falta reflejar en cuentas privadas los pagos adelantados y las liquidaciones de forma automática.
- En las series personales, la primera fecha conserva el estado indicado. Las siguientes quedan pendientes, con un índice único por serie y un máximo de 24 fechas. Cada fecha se deriva de la original. El 31 de enero pasa al último día de febrero y al 31 de marzo. Confirmar, modificar o anular sustituye el estado de la ocurrencia original.
- Una compra anterior al acuerdo se comparte explícitamente desde su detalle. Se conserva el registro personal. Una proyección autorizada se crea una sola vez en el fondo, sin cuenta, comprobante, título ni nota. La vista personal no se reduce otra vez. Evita sumar informes separados como si fueran un consolidado. Al cerrar el acuerdo se bloquean accesos al fondo y se genera una constancia mínima por titular. La desvinculación también cierra el acuerdo. Un nuevo acuerdo utiliza otro UUID.

## Comprobaciones reproducibles

Ejecuta npm test. Los casos independientes están en tests/domain.test.ts y las restricciones de PostgreSQL en tests/database.test.ts.

| Caso de la sección 16 | Entradas en soles | Resultado |
| --- | --- | --- |
| Personal | 2 500 + 300 − 1 200 con 400 reservados | 2 800 de ingresos, 1 600 líquidos, 1 200 libres |
| Mixta | 600 + 400 − 350 desde el fondo | 650 sin deuda ni sueldos expuestos |
| Conjunta | Sueldos 3 000 y 2 000, traspaso 5 000, pago 1 500, reserva 500 | Ingresos 5 000, líquido 3 500, libre 3 000 |
| Proporcional | Adelanto 1 000 con pesos 3 000 y 2 000 | Cuotas 600 y 400. Tras devolver 150 quedan 250 |
| Pendiente | Límite 800, confirmado 200, recibo 100 | Margen 500 antes y después del pago |
| Transición | Compra de junio compartida tras acuerdo de julio | Una proyección. El resto sigue privado y el acuerdo se puede cerrar |

También se comprueban S/ 10,01 a medias, entradas cero, exceso de límite, fecha bisiesta, tarjeta, devolución, reintento, edición con versión obsoleta y revocación. Las pruebas numéricas no sustituyen la validación de todo el flujo en dos dispositivos.

## Pantalla interactiva 0.2.0

El interruptor En pareja selecciona el libro común únicamente si hay un acuerdo aceptado y vigente. El cambio de vista nunca copia datos. Los filtros y las búsquedas se limpian al alternar. El gráfico de seis meses deja elegir un mes o abrir la tabla de cantidades exactas. La barra verde representa ingresos personales o, en la vista conjunta, entradas al fondo, incluidos los aportes. La coral representa gasto neto de devoluciones. El anillo separa categorías de ingresos, egresos y aportes, y su leyenda permite consultar los movimientos correspondientes. Para reintegros netos negativos se muestra el valor firmado en texto y solo se incluyen sectores positivos en el anillo.

Ingresos, Egresos y Ahorro son del periodo seleccionado. La cifra de ahorro del periodo resta retiros de reservas. Disponible libre incluye las reservas acumuladas hasta ese mes. Pulsa Disponible libre para ver el desglose. El control del ojo oculta el resumen y sus gráficos. Los movimientos se consultan dentro de la sesión autenticada. Las vistas compartidas excluyen las salidas privadas de los aportes. Los datos de prueba adicionales se crean solo al inicializar una demo nueva.
