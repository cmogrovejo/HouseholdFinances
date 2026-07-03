cat << 'EOF' > specification.md
# specification.md

## 1. Visión del Producto y Objetivos
El objetivo de esta aplicación web es migrar la lógica de control financiero familiar del archivo **PRESUPUESTO 2026** a un sistema digital centrado en la usabilidad. A diferencia de una hoja de cálculo tradicional, este sistema optimiza el registro diario reduciendo la fricción y entrega análisis avanzados de proyecciones sin requerir mantenimiento manual de fórmulas por parte del usuario.

### Pilares Estratégicos (Decisiones de Negocio)
* **Amortización de Gastos Anuales:** Los gastos periódicos/anuales se distribuyen contablemente en 12 meses para estabilizar la analítica mensual, respaldados por un fondo de reserva virtual.
* **Granularidad Estricta:** Se mantiene el desglose detallado de conceptos (ej. "Agua Casa" separado de "Agua Papas") para no perder precisión en el análisis de fugas de dinero.
* **Integridad Histórica Absoluta:** Los meses del pasado se bloquean permanentemente tras su cierre para garantizar que las proyecciones anuales se basen en datos inmutables.
* **Cero Fricción en Entrada:** Los registros mensuales se pre-rellenan con los montos presupuestados; el usuario solo interactúa con las desviaciones.

---

## 2. Arquitectura de la Información (Modelo Conceptual)

El sistema operará bajo una lógica relacional desacoplada por año fiscal para permitir la evolución de las finanzas familiares a lo largo del tiempo.
+------------------+         +------------------+         +--------------------------+
|  Periodo Anual   | 1 ----* |    Categoría     | 1 ----* |    Concepto Granular     |
|   (ej. 2026)     |         |  (Padre Org.)    |         | (Tipo B/L/A | Frecuencia)|
+------------------+         +------------------+         +--------------------------+
|                                                             |
| 1                                                           | 1
|                                                             |
|                   +------------------+                      |
+-----------------* | Presupuesto Base | *--------------------+
| (Meta Financiera)|
+------------------+
|
| 1
|
*
+------------------+
|   Registro Real  |
|  (Mes a Mes /    |
|   Borrador o     |
|   Bloqueado)     |
+------------------+


### Atributos Clave de Entidades
* **Concepto Granular:**
    * `Nombre` (ej. "Mantenimiento Kantutani", "Netflix").
    * `Tipo de Prioridad`: Obligatorio (Básico - B), Opcional (Lujo - L), Ahorro/Inversión (A).
    * `Frecuencia`: Mensual o Anual/Periódico.
    * `Estado`: Activo / Inactivo (Mecanismo de borrado lógico por periodo fiscal).
* **Registro Real Mensual:**
    * `Mes` (1-12).
    * `Monto Real`.
    * `Estado del Mes`: Borrador (Editable) o Bloqueado (Lectura).

---

## 3. Alcance Funcional (Casos de Uso)

### UC1: Gestión del Catálogo de Conceptos y Categorías
* **Descripción:** Permite activar o desactivar los conceptos de ingresos y gastos del hogar.
* **Flujo:** El usuario crea categorías y conceptos asignando prioridades (B/L/A) y frecuencias. Al iniciar un nuevo año, el sistema clona el catálogo del año anterior.
* **Regla de Borrado:** Si un usuario elimina un concepto, el sistema aplica un borrado lógico (lo marca como Inactivo para el año actual en adelante), preservando su existencia en los años históricos cerrados.

### UC2: Formulación del Presupuesto Base (Planificación)
* **Descripción:** Definición de metas financieras previas al inicio del ciclo.
* **Lógica de Amortización:** * Si el concepto es *Mensual*, el usuario digita el costo mensual.
    * Si el concepto es *Anual*, el usuario digita el costo total y el mes estimado de pago real. El sistema calcula de manera automática la cuota mensual amortizada dividiendo el total por 12.

### UC3: Registro de Ejecución Mensual (Bitácora)
* **Descripción:** Captura de los datos reales del mes en curso.
* **Interfaz de Fricción Cero:** La pantalla muestra una matriz continua de edición por teclado. Al abrir el mes, todos los campos de la columna `Monto Real` vienen pre-poblados con el `Monto Presupuestado`. El usuario sólo edita las celdas cuyos montos reales variaron.
* **Máquina de Estados de Cierre:** Al finalizar el mes, el usuario ejecuta la acción "Cerrar Mes". El sistema lanza un modal de confirmación explícita e irreversible. Tras la aceptación, el estado del mes cambia a `Bloqueado` y la interfaz de edición para ese mes se inhabilita por completo.

### UC4: Tablero Analítico y Proyecciones
* **Descripción:** Centro de comando para la toma de decisiones financieras.
* **Métricas Requeridas:**
    * *Desviación del Mes:* Comparativa visual directa de Presupuesto vs Real por concepto granular, categoría y tipo de prioridad (B/L/A).
    * *Fondo de Reserva Virtual:* Cálculo ejecutado en tiempo de ejecución ("al vuelo") que determina la provisión de dinero acumulado para gastos anuales futuros.
    * *Proyección de Ahorro Dinámica:* Estimación del ahorro real con el que cerrará el año.

---

## 4. Lógica de Negocio y Algoritmos Analíticos

Los cálculos del Tablero Analítico se realizarán exclusivamente **al vuelo** mediante consultas agregadas sobre el histórico de meses cerrados y el presupuesto de los meses restantes. No se almacenarán saldos fijos en base de datos.

### Cálculo del Fondo de Reserva Virtual (Provisión)
Para el mes actual $M$, el sistema evalúa cuánto dinero debió reservarse de los gastos anuales amortizados desde el inicio del año, restando lo que ya se pagó efectivamente en la realidad:

$$\text{Fondo de Reserva Actual} = \sum_{mes=1}^{M-1} (\text{Gastos Anuales Amortizados Presupuestados}) - \sum_{mes=1}^{M-1} (\text{Gastos Anuales Reales Pagados})$$

### Cálculo de la Proyección de Ahorro de Fin de Año
Anclamos la meta de ahorro anual cruzando la historia real con la planificación del futuro:

$$\text{Proyección de Ahorro Anual} = \sum (\text{Ahorro Real de Meses Bloqueados}) + \sum (\text{Ahorro Presupuestado de Meses en Borrador/Futuros})$$

---

## 5. Criterios de Aceptación del MVP (Exclusiones explícitas)
* **No se incluye** la conciliación bancaria automatizada ni la lectura de archivos PDF/CSV de bancos. Todo el registro es manual-asistido.
* **No se incluye** la edición de meses históricos bloqueados. Si un mes se cierra, los datos quedan congelados de forma estricta.
* **No se incluye** la gestión multi-moneda en esta versión; los cálculos se asumen en una única moneda base definida por los montos del usuario.