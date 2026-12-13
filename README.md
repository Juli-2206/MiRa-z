# MiRaíz

Plataforma web que conecta a pequeños agricultores de Colombia con compradores, sin intermediarios. El agricultor publica su cosecha con foto, precio y ubicación; el comprador la encuentra, pulsa **Me interesa**, obtiene el número del agricultor y acuerdan la venta directamente. El agricultor recibe el aviso en tiempo real.

Proyecto académico · Análisis y Diseño de Sistemas · Corporación Universitaria Iberoamericana.

## Funcionalidades del MVP

| Historia | Funcionalidad | Estado |
|---|---|---|
| HU01 | Registro e inicio de sesión con celular y contraseña, por rol (agricultor o comprador) | Operativa |
| HU02 | Publicar productos con foto (se reduce antes de subirla), precio por kilo o por unidad, departamento y municipio | Operativa |
| HU03 / HU07 | Galería pública con búsqueda y filtros por categoría y departamento | Operativa |
| HU04 | Preguntas y comentarios en cada producto | Operativa |
| HU05 | Avisos en tiempo real para el agricultor cuando alguien muestra interés o comenta | Operativa |
| HU06 | “Me interesa”: registra el interés y muestra el celular y el botón de WhatsApp | Operativa |
| HU09 | Editar, cambiar a “Solo exhibición” y eliminar publicaciones | Operativa |

## Tecnologías

- **Frontend:** HTML, CSS y JavaScript sin dependencias de compilación. Se publica en GitHub Pages.
- **Backend:** Supabase: base de datos PostgreSQL, autenticación, almacenamiento de fotos y tiempo real.
- **Seguridad:** reglas RLS (Row Level Security) en cada tabla. El celular del agricultor solo se entrega a quien pulsa “Me interesa”.

## Estructura

```
index.html            Página única de la aplicación
styles.css            Guía de estilos (tokens del UI Kit) y componentes
config.js             Conexión con Supabase (URL y clave pública)
cargar-ejemplos.html  Carga los datos de ejemplo en Supabase (usar una sola vez)
js/datos.js           Constantes, utilidades y datos de ejemplo
js/ilustraciones.js   Iconos e ilustraciones de producto
js/api.js             Capa de datos: Supabase o modo demostración
js/app.js             Pantallas, navegación y eventos
supabase/esquema.sql  Tablas, reglas de seguridad, funciones y almacenamiento
```

## Puesta en marcha

1. Crear un proyecto en [Supabase](https://supabase.com) (región São Paulo).
2. En **Authentication → Sign In / Providers → Email**, desactivar **Confirm email**.
3. En **SQL Editor**, ejecutar `supabase/esquema.sql`.
4. Copiar la **Project URL** y la clave **anon / publishable** en `config.js`. Nunca usar la clave *service_role*.
5. Publicar el repositorio con GitHub Pages (rama `main`, carpeta raíz).
6. Abrir `cargar-ejemplos.html` una vez para crear los datos de demostración.

Sin `config.js` configurado, la aplicación funciona en **modo demostración** y guarda los datos solo en el navegador.

## Cuentas de ejemplo

| Rol | Celular | Contraseña |
|---|---|---|
| Agricultor (Alirio Rojas) | 310 456 7821 | cosecha2026 |
| Compradora (Laura Gómez) | 300 123 4567 | cosecha2026 |
