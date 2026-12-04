## Instalación y ejecución

### Requisitos previos

Para ejecutar el proyecto se requiere:

- Python 3.11 o superior.
- [uv](https://docs.astral.sh/uv/).
- Node.js y un gestor de paquetes compatible con el frontend.
- Mosquitto instalado y configurado.
- Una instancia de base de datos compatible con la configuración del backend.

### 1. Clonar el repositorio

```bash
git clone https://github.com/Veritax0/PetFeedApp.git
cd PetFeedApp
```

### 2. Configurar el backend

Instalar las dependencias desde el directorio raíz:

```bash
uv sync
```

Verificar que los parámetros de conexión a la base de datos y al broker MQTT estén correctamente configurados.

### 3. Ejecutar el backend

El backend puede ejecutarse directamente desde Linux utilizando Python o Uvicorn.

**Mediante Uvicorn:**

```bash
uv run uvicorn <modulo>:app --host 0.0.0.0 --port 8000
```

**Mediante Python:**

```bash
uv run python <archivo_principal>.py
```

Los nombres del módulo y del archivo principal deben corresponder con el punto de entrada definido en el proyecto.

Para desarrollo se puede agregar `--reload` al comando de Uvicorn.

### 4. Ejecutar el frontend

Ingresar al directorio del frontend:

```bash
cd frontend
```

Instalar las dependencias utilizando el gestor de paquetes definido por el proyecto y ejecutar el script de desarrollo correspondiente.

Para producción, compilar la aplicación y servir los archivos generados mediante un servidor web.

### 5. Ejecutar las pruebas

Desde el directorio raíz:

```bash
uv run pytest
```

## Despliegue en Raspberry Pi

El proyecto incluye archivos de configuración `.service` en `infraestructura/systemd/`, que permiten registrar y ejecutar el backend como un servicio de Linux.

Este mecanismo permite mantener la aplicación ejecutándose en segundo plano, iniciarla automáticamente con el sistema y administrarla mediante Systemd.

### 1. Configurar el servicio

Copiar el archivo `.service` correspondiente al directorio de servicios del sistema:

```bash
sudo cp infraestructura/systemd/<archivo>.service /etc/systemd/system/
```

Verificar que las rutas de ejecución, el entorno virtual y los parámetros de configuración definidos en el archivo correspondan con la ubicación real del proyecto en la Raspberry Pi.

### 2. Registrar el servicio

Actualizar la configuración de Systemd:

```bash
sudo systemctl daemon-reload
```

### 3. Iniciar el servicio

```bash
sudo systemctl start <nombre-servicio>
```

### 4. Habilitar el inicio automático

```bash
sudo systemctl enable <nombre-servicio>
```

### 5. Verificar el estado

```bash
sudo systemctl status <nombre-servicio>
```

Para consultar los registros de ejecución:

```bash
sudo journalctl -u <nombre-servicio> -f
```

### 6. Administrar el servicio

Detener el servicio:

```bash
sudo systemctl stop <nombre-servicio>
```

Reiniciar el servicio:

```bash
sudo systemctl restart <nombre-servicio>
```

Deshabilitar el inicio automático:

```bash
sudo systemctl disable <nombre-servicio>
```

### Ejecución del frontend en producción

El frontend debe compilarse y desplegarse como una aplicación web independiente del servicio backend.

Se recomienda utilizar un servidor web como Nginx para servir los archivos estáticos y gestionar las solicitudes hacia la API, evitando ejecutar el servidor de desarrollo del frontend en producción.
