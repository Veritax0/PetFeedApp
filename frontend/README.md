# Front del comedero

Interfaz web sencilla para el backend de PetFeedApp. No modifica nada del código en `comedero/`.

## Qué permite hacer

- **Ver la comida del recipiente**: muestra el último peso que envía la celda de carga (se actualiza cada 5 s) y una gráfica con las últimas 60 lecturas. Si el comedero aún no está calibrado, muestra el valor crudo e incluye un asistente de calibración (tara → objeto de peso conocido → guardar).
- **Agregar una mascota**: nombre + tag RFID. El tag se puede escribir a mano (10 caracteres hexadecimales) o leer del sensor con el botón **Leer del sensor** y acercando el llavero al lector del comedero. Por defecto también queda autorizada en el comedero seleccionado (si no se autoriza, la puerta no se abre para ella).
- **Administrar mascotas**: activar/desactivar tags, agregar tags nuevos y marcar en qué comedero puede comer cada mascota.
- **Ponerle nombre a un comedero nuevo** (los comederos se crean solos cuando el ESP32 envía su primer mensaje).

## Cómo correrlo

1. Arranca el backend como siempre (por ejemplo en la Raspberry, puerto 8000).
2. En otra terminal, desde la raíz del repositorio:

   ```bash
   python3 frontend/servidor.py --backend http://localhost:8000 --puerto 8080
   ```

3. Abre `http://<ip-de-la-raspberry>:8080` en el navegador e ingresa el usuario y la clave de la API (`USUARIO_API` / `CLAVE_API` del `.env`).

`servidor.py` solo usa la librería estándar de Python (no hay que instalar nada). Sirve los archivos del front y reenvía todo lo que empieza por `/api/` al backend; así el navegador no choca con CORS, que el backend no tiene habilitado.

## Endpoints que usa

| Acción | Endpoint |
|---|---|
| Listar comederos / renombrar | `GET /comederos`, `PATCH /comederos/{id}` |
| Peso actual e historial | `GET /comederos/{id}/lecturas?limite=60` |
| Calibrar báscula | `GET /comederos/{id}/pesoCrudoPromedio`, `POST /comederos/{id}/calibracion` |
| Listar / crear mascotas | `GET /mascotas`, `POST /mascotas` |
| Registrar tag | `POST /mascotas/{id}/tags` |
| Leer tag del sensor | `GET /tags/pendiente?segundos=N&comederoId=...` |
| Activar / desactivar tag | `PATCH /tags/{id}` |
| Autorizar / quitar mascota del comedero | `PUT` / `DELETE /comederos/{id}/mascotas/{mascotaId}` |
