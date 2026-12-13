# Boost Level — Frontend EFT

Frontend de Boost Level para el Examen Final Transversal DSY1104. Aplicación React + Vite conectada a la API REST independiente.

## Equipo

- Jordan Guzmán
- Mario Tepe
- Luis Contreras

## Procedencia e historial

Este repositorio independiente se preparó para el EFT a partir del frontend React actualizado de EP3, tomado del commit `49e4811017a7e6add8acf7e62127b1c7221a5f68` del monorepo [Boost-Level--EP3](https://github.com/Jordan1798/Boost-Level--EP3). La versión EP3 reemplaza la antigua versión React EP2 como árbol de trabajo actual.

Se conserva el historial previo del frontend y se conecta mediante un merge técnico con el historial filtrado de frontend del monorepo EP3. Los commits mantienen sus autores y fechas originales. `ORIGEN_EP3.md` describe la importación del árbol y el motivo por el que no se pudo usar `git subtree split`.

La API vive en el repositorio separado [Boost-Level-EFT-Backend](https://github.com/Jordan1798/Boost-Level-EFT-Backend). Los dos repositorios tienen historias y ciclos de publicación independientes.

## Requisitos e instalación

- Node.js `>=22.12.0` y npm.
- Backend disponible en `http://localhost:8080` para integración local.

Desde la raíz de este repositorio:

```powershell
npm ci
$env:VITE_API_BASE_URL = 'http://localhost:8080/api/v1'
npm run dev
```

## Verificación

```powershell
npm run test:ejecutar
npm run lint
npm run build
```

Las pruebas usan Vitest y no se conectan a Supabase. El frontend usa Bootstrap 5 y React-Bootstrap.

## Estructura

- `src/paginas/` y `src/componentes/`: vistas y componentes.
- `src/contexto/`: estado de tienda y sesión.
- `src/api/` y `src/services/`: conexión con la API.
- `src/domain/`: reglas de dominio y validaciones.
- `src/test/` y archivos `*.test.*`: pruebas.
