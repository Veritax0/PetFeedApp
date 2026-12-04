# PetFeedApp

**PetFeedApp** es una aplicación IoT para la gestión de un sistema de alimentación automática de mascotas. El proyecto integra una interfaz web, un backend desarrollado en Python y un sistema de comunicación MQTT que permite intercambiar información con los dispositivos físicos del comedero.

La solución está diseñada para centralizar la gestión de la información del dispositivo, procesar los datos recibidos desde los sensores y proporcionar una interfaz para la interacción con el sistema.

## Tecnologías utilizadas

### Backend
- **Python 3.11+:** lenguaje principal.
- **FastAPI:** desarrollo de la API REST.
- **Uvicorn:** servidor ASGI.
- **SQLAlchemy:** gestión de persistencia e interacción con la base de datos.
- **Paho MQTT:** comunicación mediante el protocolo MQTT.
- **Mosquitto:** broker encargado de gestionar la mensajería MQTT.
- **uv:** gestión de dependencias y entorno de desarrollo.

### Frontend

El directorio `frontend/` contiene la aplicación web, encargada de proporcionar la interfaz gráfica para interactuar con los servicios del backend.

La interfaz se comunica con la API REST para consultar y gestionar la información de la solución PetFeed.

### Infraestructura y pruebas
- **Systemd:** administración de servicios en sistemas Linux.
- **pytest:** ejecución de pruebas automatizadas.
- **HTTPX:** cliente HTTP utilizado en las pruebas.

## Estructura del proyecto

```text
PetFeedApp/
│
├── comedero/
│   └── ...                 # Código fuente del backend
│
├── frontend/
│   └── ...                 # Aplicación web
│
├── mosquitto/
│   └── ...                 # Configuración del broker MQTT
│
├── infraestructura/
│   └── systemd/
│       └── ...             # Configuración de servicios
│
├── tests/
│   └── ...                 # Pruebas automatizadas
│
├── pyproject.toml          # Configuración y dependencias del backend
├── uv.lock                 # Versiones bloqueadas de dependencias
└── README.md               # Documentación del proyecto
```

### Descripción de los componentes

- **comedero:** contiene la lógica del backend, incluyendo los servicios de procesamiento, la API REST, la comunicación MQTT y la persistencia de información.
- **frontend:** contiene la interfaz web de la aplicación, desde la cual los usuarios pueden interactuar con las funcionalidades proporcionadas por el backend.
- **mosquitto:** contiene los archivos de configuración del broker MQTT, responsable de gestionar el intercambio de mensajes entre los dispositivos IoT y los servicios backend.
- **infraestructura/systemd:** incluye los archivos necesarios para configurar y administrar los servicios del sistema mediante Systemd.
- **tests:** contiene las pruebas automatizadas utilizadas para verificar el funcionamiento del backend.

## Arquitectura general

La aplicación está organizada en tres componentes principales:

1. **Frontend:** proporciona la interfaz de usuario y realiza solicitudes HTTP a los servicios del backend.
2. **Backend:** procesa las solicitudes, gestiona la información y coordina la comunicación con los dispositivos mediante MQTT.
3. **Broker MQTT:** administra el intercambio de mensajes entre el backend y los dispositivos físicos de la solución IoT.

El flujo general de comunicación es el siguiente:

```text
        Usuario
           |
           v
    +-------------+
    |  Frontend   |
    | Aplicación  |
    |    Web      |
    +-------------+
           |
         HTTP
           |
           v
    +-------------+
    |   FastAPI   |
    |   Backend   |
    +-------------+
       |       |
       |       v
       |   +----------+
       |   | Database |
       |   +----------+
       |
      MQTT
       |
       v
    +-------------+
    |  Mosquitto  |
    | MQTT Broker |
    +-------------+
           |
           v
    +-------------+
    | Dispositivo |
    |    ESP32    |
    +-------------+
```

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
