# CRDP Horas

Aplicación interna de CRDP para registrar horas por cliente y proyecto, solicitar reembolso de gastos, enviar correcciones y reportes confidenciales, y dar a los socios un dashboard de horas, costos, precio y utilidad por proyecto.

Es un sitio estático (HTML, CSS y JavaScript, sin compilación). Se puede publicar en GitHub Pages y cada persona puede instalarla en su computadora o celular como app.

## Qué incluye

Para todo el equipo:

- Portada con dashboard personal: horas de hoy, de la semana y del mes, horas no cargadas, clientes atendidos y porcentaje de horas a clientes. Incluye un banner que invita a enviar sugerencias y reportes.
- Cargar horas: registro rápido (día, categoría, cliente, proyecto, horas y descripción) y hoja semanal tipo cuadrícula. Dos categorías: Clientes y Administrativo.
- Cierre semanal: la semana se edita hasta el domingo a las 23:59. Después queda en solo lectura.
- Recordatorio diario: aviso en la app y notificación del sistema a la hora configurada (18:00 por defecto) con las horas registradas en el día.
- Mi historial: cada registro con el día trabajado y la fecha y hora en que se capturó y se modificó. Exporta a Excel.
- Mis reportes: por semana, mes, trimestre o año, con gráficas. Exporta a Excel.
- Gastos por recuperar: comida, transporte, impresiones y papelería u otros (especificar), asociados a cliente y proyecto, con PDF de la factura obligatorio. Valida el plazo de 10 días sin exceder el fin de mes.
- Correcciones de periodos cerrados: llegan por correo a administración sin que la dirección se vea en la app.
- Sugerencias y reportes: sugerencias, acoso, abuso, conducta inapropiada y faltas de ética, con opción anónima.

Para socios (protegido con contraseña):

- Resumen con gráficas: horas, porcentaje cargable, costo, proyectos fuera de presupuesto y utilidad.
- Proyectos: horas y costo contra presupuesto, precio al cliente, utilidad y margen, con semáforo (en control, en riesgo desde 80%, fuera de presupuesto arriba de 100%). Botón para cerrar proyecto: queda inactivo y ya no se puede cambiar su nombre ni sus horas.
- Clientes: alta, edición y archivo. Nunca se eliminan.
- Equipo: horas por persona, porcentaje cargable y horas no cargadas.
- Gastos: revisión de facturas y cambio de estado (enviada, aprobada, rechazada, pagada).
- Bitácora: quién registró qué y cuándo.
- Configuración: tarifa interna de costo por hora por cargo, jornada y hora del recordatorio.
- Exportación general a Excel.

## Probarla en modo demo

Con `config.js` sin datos de Supabase, la app funciona en modo demo: guarda todo en el navegador y carga empresas de ejemplo (Empresa A a Empresa F) y diez usuarios ficticios.

1. Abre una terminal en esta carpeta y ejecuta `python3 -m http.server 8000`.
2. Entra a `http://localhost:8000`.
3. Crea tu perfil o elige un usuario de ejemplo. Para el módulo de socios elige un usuario con cargo Socio. La contraseña inicial del demo es `crdp2026` y se cambia en Socios, Configuración.

El modo demo sirve para probar. No comparte datos entre personas ni envía correos.

## Publicar en GitHub

1. Crea un repositorio privado en GitHub y sube el contenido de esta carpeta.
2. En el repositorio ve a Settings, Pages, y elige la rama `main` y la carpeta raíz.
3. GitHub te dará una dirección del tipo `https://usuario.github.io/crdp-horas/`. Desde el navegador, cada persona puede instalarla como app (icono de instalar en la barra de direcciones, o "Agregar a pantalla de inicio" en el celular).

Nota: GitHub Pages desde un repositorio privado requiere un plan de pago de GitHub. Con el plan gratuito el repositorio debe ser público; el código queda visible, pero los datos no, porque viven en Supabase y requieren cuenta. Otra opción es publicar la carpeta en Netlify o Vercel desde un repositorio privado.

## Pasar a producción con Supabase

Para que las 50 personas compartan información y los correos se envíen, conecta Supabase (tiene plan gratuito suficiente para este uso).

1. Crea un proyecto en supabase.com.
2. En SQL Editor ejecuta completo `supabase/schema.sql`. Crea las tablas, las reglas de acceso, el almacenamiento privado de facturas y los proyectos administrativos.
3. En Project Settings, API, copia la URL y la clave `anon` y pégalas en `config.js` (`SUPABASE_URL` y `SUPABASE_ANON_KEY`). La clave `anon` es pública por diseño; la seguridad la dan las reglas del paso 2.
4. Correo: crea una cuenta en resend.com, verifica el dominio del despacho y configura los secretos de la función:

   ```
   supabase secrets set ADMIN_EMAIL=<correo de administración> RESEND_API_KEY=<clave> MAIL_FROM="CRDP Horas <horas@dominio-del-despacho>"
   supabase functions deploy enviar-mensaje
   ```

   Opcional: `ETICA_EMAIL` para que los reportes de ética, acoso o abuso lleguen a otra persona (por ejemplo, un comité). El correo de destino solo existe como secreto del servidor; no aparece en el código ni en el navegador.
5. Cada persona crea su cuenta desde la app con su correo y registra su nombre completo y cargo.
6. Autoriza a los socios ejecutando en SQL Editor, por cada socio:

   ```sql
   insert into public.socios_autorizados (user_id, nombre)
     select id, 'Nombre del socio' from auth.users where email = 'correo del socio';
   ```

   Solo los socios autorizados ven precios, costos, utilidad, tarifas, bitácora y gastos de todos, aunque alguien se registre con el cargo Socio.

### Reglas que aplica la base de datos

- Nadie puede eliminar registros.
- Solo se aceptan horas de la semana en curso y de días que ya pasaron.
- Un proyecto cerrado no acepta cambios ni horas.
- Cada persona ve solo sus horas y gastos; los socios ven todo.
- Las facturas se guardan en un almacenamiento privado.

## Recordatorios diarios

La app avisa a la hora configurada cuando está abierta o instalada. Para que el aviso llegue aunque la app esté cerrada, el siguiente paso sería un correo diario automático desde Supabase (función programada), que se puede agregar después.

## Estructura

```
index.html                  Página principal
config.js                   Configuración (Supabase, contraseña demo, tarifas iniciales)
manifest.webmanifest, sw.js Instalación como app y uso sin conexión
assets/app.js               Pantallas y lógica
assets/store.js             Datos (demo en navegador o Supabase)
assets/styles.css           Estilo CRDP (Albert Sans Regular, Medium y Semibold)
assets/img, assets/fonts    Logotipos, isotipo, pattern y tipografía
supabase/schema.sql         Base de datos y reglas de acceso
supabase/functions/         Envío de correos a administración
```
