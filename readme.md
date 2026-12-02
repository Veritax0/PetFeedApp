# PetFeedApp

**PetFeedApp** es el backend de una solución IoT para la alimentación automática de mascotas. Su objetivo es gestionar la comunicación entre los dispositivos físicos del sistema y los servicios encargados de procesar la información, utilizando una API REST y el protocolo MQTT.

El proyecto centraliza la lógica de comunicación, el procesamiento de mensajes y la persistencia de información, proporcionando una base para la integración y administración del comedero automático.

## Tecnologías utilizadas

- **Python 3.11+:** lenguaje principal del proyecto.
- **FastAPI:** desarrollo de la API REST.
- **Uvicorn:** servidor ASGI para ejecutar la aplicación.
- **SQLAlchemy:** gestión de persistencia e interacción con la base de datos.
- **Paho MQTT:** comunicación mediante el protocolo MQTT.
- **Mosquitto:** broker encargado de gestionar la mensajería MQTT.
- **pytest:** ejecución de pruebas automatizadas.
- **HTTPX:** cliente HTTP utilizado en las pruebas.
- **uv:** gestión de dependencias y entorno de desarrollo.

## Estructura del proyecto

El repositorio está organizado de la siguiente manera:

```text
PetFeedApp/
│
├── comedero/
│   └── ...                 # Código fuente de la aplicación backend
│
├── mosquitto/
│   └── ...                 # Configuración del broker MQTT
│
├── infraestructura/
│   └── systemd/
│       └── ...             # Configuración de servicios del sistema
│
├── tests/
│   └── ...                 # Pruebas automatizadas
│
├── pyproject.toml          # Configuración y dependencias del proyecto
├── uv.lock                 # Versiones bloqueadas de dependencias
└── README.md               # Documentación del proyecto
```

### Descripción de los componentes

- **comedero:** contiene el código fuente del backend, incluyendo la API y los componentes encargados de gestionar la comunicación y el procesamiento de información.
- **mosquitto:** contiene los archivos de configuración relacionados con el broker MQTT, que permite el intercambio de mensajes entre los componentes del sistema.
- **infraestructura/systemd:** incluye los recursos necesarios para configurar y administrar la ejecución del servicio mediante Systemd en sistemas Linux.
- **tests:** contiene las pruebas automatizadas utilizadas para verificar el funcionamiento de la aplicación.
- **pyproject.toml:** define la configuración del proyecto y sus dependencias.
- **uv.lock:** garantiza la instalación de versiones consistentes de las dependencias.

## Instalación y ejecución

### Requisitos previos

Antes de ejecutar el proyecto, es necesario contar con:

- Python 3.11 o superior.
- [uv](https://docs.astral.sh/uv/).
- Mosquitto instalado y configurado.
- Una instancia de base de datos compatible con la configuración de la aplicación.

### 1. Clonar el repositorio

```bash
git clone https://github.com/Veritax0/PetFeedApp.git
cd PetFeedApp
```

### 2. Instalar las dependencias

Utilizar uv para crear el entorno virtual e instalar las dependencias:

```bash
uv sync
```

### 3. Configurar los servicios

Verificar la configuración del broker MQTT ubicada en el directorio `mosquitto/`.

También se debe comprobar que los parámetros de conexión a la base de datos y al broker MQTT coincidan con los valores esperados por la aplicación.

### 4. Ejecutar el backend

La aplicación utiliza FastAPI y Uvicorn para proporcionar sus servicios HTTP.

```bash
uv run uvicorn comedero.api:app --reload
```

La opción `--reload` permite reiniciar automáticamente el servidor cuando se realizan cambios en el código fuente.

### 5. Ejecutar las pruebas

Para ejecutar las pruebas automatizadas del proyecto:

```bash
uv run pytest
```

## Resumen

PetFeedApp proporciona la infraestructura backend necesaria para una solución de alimentación automática de mascotas basada en IoT. Mediante la integración de FastAPI, MQTT y SQLAlchemy, permite centralizar la comunicación entre los dispositivos, gestionar el procesamiento de información y mantener una estructura organizada para el desarrollo y despliegue del sistema.
