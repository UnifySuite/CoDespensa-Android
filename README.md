# CoDespensa 🏡🛒

Prototipo de aplicación móvil compartida en pareja para llevar el **inventario de la casa** y armar automáticamente la **lista de compras del supermercado**.

## Características principales

- **Inventario por zonas de la casa**:
  - 🧀 **Refri y Fiambrería** (jamón, queso, leche, huevos, frescos)
  - 🧊 **Congelados** (pollo, choclo congelado, hamburguesas, helados)
  - 🍝 **Despensa** (arroz, pastas, café, pan de molde, abarrotes)
  - 🧴 **Útiles de Aseo** (lavalozas, papel higiénico, detergente, bolsas de basura)
  - 🏡 **Otros y Hogar**
- **Conexión automática Inventario ↔ Lista de Compras**:
  - Al descontar stock (`−`) y quedar por debajo del stock mínimo (o llegar a `0`), el producto pasa solo a **Compras**.
  - Botón rápido **"Queda poquito"** para anotar algo al súper antes de que llegue a cero.
  - Al marcar un producto como comprado en el súper (`✓`), **repone automáticamente el inventario** en casa (con opción de **Deshacer**).
  - Permite sumar **antojos o extras** de una sola vez sin ensuciar el inventario fijo, o elegir dejarlos guardados en el inventario.
- **Modo compartido en pareja**:
  - Selector rápido de perfil arriba (`👩🏻 Camila` / `🧑🏻 Diego`, nombres y emojis 100% editables).
  - Historial de movimientos de quién descontó, agregó o compró cada cosa.
  - Simulador de avisos en vivo de la pareja + sincronización en tiempo real entre pestañas abiertas (`BroadcastChannel`).
  - Exportación directa de la lista agrupada por pasillos para **WhatsApp**.

## Comandos de desarrollo

```bash
npm install
npm run dev         # Abrir prototipo interactivo en navegador
npm test            # Ejecutar pruebas unitarias del motor de inventario
npm run build       # Compilar versión de producción en dist/
npx cap sync android # Sincronizar cambios con el proyecto Android nativo
```
