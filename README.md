# Boost Level — Frontend EFT

Tienda gamer de demostración para el Examen Final Transversal DSY1104. React 19, Vite 8, Bootstrap 5, React Bootstrap y Axios consumen la API REST independiente de Spring Boot. El backend persiste catálogo, cuentas, sesiones y boletas en PostgreSQL; las imágenes nuevas pasan por Supabase Storage a través del servidor.

## Equipo y procedencia

Jordán Guzmán, Mario Tepe y Luis Contreras. El historial conserva las contribuciones históricas verificables. Los cambios EFT locales finales se registraron con la identidad de Jordan cuando no se pudo confirmar la autoría individual. Este frontend EFT procede de la versión React actualizada de [Boost-Level--EP3](https://github.com/Jordan1798/Boost-Level--EP3), base `49e4811017a7e6add8acf7e62127b1c7221a5f68`, e integra el historial frontend previo de [Boost-Level-](https://github.com/MarioTepe/Boost-Level-). `ORIGEN_EP3.md` documenta la importación. La API reside en [Boost-Level-EFT-Backend](https://github.com/Jordan1798/Boost-Level-EFT-Backend).

## Funcionalidades

- Catálogo, filtros, carrito, compra simulada, descuento institucional para CLIENTE con `@duoc.cl`, boletas e historial.
- Registro con validación matemática del RUN (módulo 11), inicio de sesión y restauración verificada con el backend.
- Rutas protegidas y paneles distintos para CLIENTE, VENDEDOR y ADMIN.
- Video comercial original integrado bajo «Conoce Boost Level», con controles y audio, sin autoplay. Archivo: `public/videos/boost-level-comercial.mp4` (45.755.156 bytes). La etiqueta `<video>` usa formato responsive 16:9.

## Ejecutar

Requiere Node.js 22.12 o superior, npm y el backend EFT en `http://localhost:8080`. El backend necesita acceso a una PostgreSQL compatible y variables privadas entregadas al docente por canal separado; el repositorio frontend por sí solo no proporciona esa base.

```powershell
npm ci
$env:VITE_API_BASE_URL = 'http://localhost:8080/api/v1'
npm run dev -- --port 5173
```

Inicio: http://127.0.0.1:5173/. Swagger: http://localhost:8080/swagger-ui/index.html. Vite puede usar `localhost` y `127.0.0.1`; ambos deben estar permitidos por CORS en el backend.

## Cuentas DEMO de Supabase

Para la evaluación, utiliza los correos y las contraseñas de la tabla. La contraseña distingue mayúsculas y minúsculas: **L y B mayúsculas**.

Estas cuentas históricas se verificaron iniciando sesión desde React contra el backend EFT conectado al proyecto Supabase existente el 13 de diciembre de 2026. La contraseña DEMO de las cinco es **`LosBros@duoc`** (B mayúscula). No es una contraseña de infraestructura. La variante `Losbros@duoc` corresponde al entorno local anterior y falla contra Supabase.

| Cuenta | Correo | Contraseña DEMO | Rol | Sección comprobada |
|---|---|---|---|---|
| Cliente Duoc | `cliente.demo.boostlevel@duoc.cl` | `LosBros@duoc` | CLIENTE | Perfil y catálogo |
| Cliente normal | `cliente.prueba@gmail.com` | `LosBros@duoc` | CLIENTE | Perfil e historial |
| Vendedor histórico | `vendedor.boostlevel@gmail.com` | `LosBros@duoc` | VENDEDOR | Productos y pedidos |
| Vendedor de prueba | `vendedor.prueba.boostlevel@gmail.com` | `LosBros@duoc` | VENDEDOR | Perfil, productos y pedidos |
| Administrador | `admin.boostlevel@gmail.com` | `LosBros@duoc` | ADMIN | Panel administrativo |

El beneficio Duoc corresponde al CLIENTE autenticado con correo `@duoc.cl`; el correo del vendedor histórico no es institucional.

## Calidad y estructura

```powershell
npm run lint
npm run build
npm run test:cobertura
npm audit --audit-level=low
```

Medición del 13-12-2026: 84 pruebas aprobadas; sentencias 80,67 %, ramas 81,00 %, funciones 83,61 %, líneas 82,66 %. `src/paginas` contiene vistas, `src/componentes` UI, `src/contexto` sesión/tienda, `src/api` Axios y `src/domain` validaciones. El HTML de cobertura se genera en `coverage/index.html`.

La compra es una simulación académica: no solicita tarjetas ni efectúa cobros reales. No incluya en Git archivos `.env`, tokens ni credenciales de PostgreSQL, JWT o Storage.
