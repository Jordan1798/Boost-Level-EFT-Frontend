# Boost Level — Frontend EP3

Interfaz web React + Vite para la API de Boost Level. En el punto de entrada, tienda y sesión usan modo API; no se publican cuentas demo ni secretos.

## Requisitos e instalación

- Node.js `>=22.12.0` y npm.
- Backend disponible en `http://localhost:8080` para integración local.

Desde `frontend/`:

```powershell
npm ci
$env:VITE_API_BASE_URL = 'http://localhost:8080/api/v1'
npm run dev
```

Vite anuncia el origen local, normalmente `http://127.0.0.1:5173`. El backend debe permitir ese origen en `CORS_ALLOWED_ORIGINS`. La configuración del servidor se documenta en el [repositorio backend](https://github.com/Jordan1798/Boost-Level--EP3/tree/main/docs).

## Operación

- `src/paginas/` y `src/componentes/`: vistas y componentes reutilizables.
- `src/contexto/`: estado compartido de la tienda y sesión.
- `src/api/`: cliente Axios, mappers y persistencia de sesión de la pestaña.
- `src/domain/`: reglas del carrito y validaciones del cliente.
- `src/services/`: adaptación entre vistas y API.
- `src/test/` y `*.test.*`: setup y pruebas Vitest.

Axios usa `VITE_API_BASE_URL`, agrega el Access Token en rutas protegidas y coordina la renovación con Refresh Token. La UI limita rutas por rol, y la autorización definitiva también se aplica en Spring Security. El carrito se conserva en el navegador; el servidor valida precios, disponibilidad y totales al procesar compras.

## Verificación

```powershell
npm run test:ejecutar
npm run build
```

Vitest usa proveedores de prueba locales y no se conecta a Supabase. Para contratos, roles y resultados de integración, consultar la [documentación backend](https://github.com/Jordan1798/Boost-Level--EP3/tree/main/docs).

## Alojamiento

`npm run build` genera `dist/`. El alojamiento debe devolver `index.html` para las rutas de BrowserRouter. La configuración de AWS vigente está descrita en la [guía de despliegue del backend](https://github.com/Jordan1798/Boost-Level--EP3/blob/main/docs/DEPLIEGUE_AWS.md); esta rama no modifica el despliegue.
