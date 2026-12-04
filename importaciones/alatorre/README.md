# Experiencias de A La Torre GT

`alatorre-experiencias.json` tiene las 23 experiencias de https://alatorregt.pages.dev
convertidas al formato de INVITÁ (con fotos, modalidades, precios por punto de
recogida e itinerarios).

- Se importan **ocultas**: revisalas y publicalas desde el panel (Editar → "¿Se muestra en el sitio?").
- **Sin fechas inventadas**: sólo tienen fecha las salidas grupales del sitio que todavía no pasaron
  (Atitlán, Rostro Maya y Tikal). Las demás muestran "Me interesa".
- **Tres precios** según el sitio: individual, grupo privado ("grupo") y grupo público ("grupal").

## Cómo subirlas

1. Entrá al panel como **admin** → **Experiencias** → **Importar experiencias**.
2. Elegí `alatorre-experiencias.json`, confirmá el anfitrión (A La Torre GT) y tocá **Agregar**.

No se borra nada de lo que ya existe. Si volvés a importar, las que ya están se saltan
(o se actualizan si marcás "Actualizar las que ya existen").

## Cómo regenerarlo

Los datos salen de `destinos-data.js` del repositorio público del sitio
(`dxnnix16/a-la-torre-gt`). El archivo se analiza como texto, sin ejecutarlo.

```bash
npm install acorn@8                       # en una carpeta aparte
node extraer.cjs destinos-data.js destinos.json
python3 -I convertir.py destinos.json alatorre-experiencias.json
```
