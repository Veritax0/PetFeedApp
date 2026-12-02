"""Servidor del front del comedero.

Sirve los archivos estáticos de esta carpeta y reenvía todo lo que empiece por
/api/ al backend (FastAPI). Así el navegador habla con un solo origen y no hace
falta tocar el backend para habilitar CORS.

Solo usa la librería estándar de Python.

Uso:
    python3 frontend/servidor.py                      # backend en http://localhost:8000
    python3 frontend/servidor.py --backend http://192.168.1.50:8000 --puerto 8080
"""

import argparse
import json
import urllib.error
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

carpetaFront = Path(__file__).resolve().parent
prefijoApi = "/api"
encabezadosReenviados = ("Authorization", "Content-Type", "Accept")


class ManejadorFront(SimpleHTTPRequestHandler):
    urlBackend = "http://localhost:8000"

    def esRutaApi(self) -> bool:
        return self.path == prefijoApi or self.path.startswith(prefijoApi + "/")

    def reenviarAlBackend(self) -> None:
        rutaBackend = self.path[len(prefijoApi):] or "/"
        largoCuerpo = int(self.headers.get("Content-Length") or 0)
        cuerpo = self.rfile.read(largoCuerpo) if largoCuerpo else None
        encabezados = {
            nombre: self.headers[nombre]
            for nombre in encabezadosReenviados
            if self.headers.get(nombre)
        }
        solicitud = urllib.request.Request(
            self.urlBackend + rutaBackend, data=cuerpo, headers=encabezados, method=self.command
        )
        try:
            with urllib.request.urlopen(solicitud, timeout=15) as respuesta:
                self.responder(respuesta.status, respuesta.read(), respuesta.headers.get("Content-Type"))
        except urllib.error.HTTPError as error:
            # No se reenvía WWW-Authenticate para que el navegador no muestre su ventana de login.
            self.responder(error.code, error.read(), error.headers.get("Content-Type"))
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            detalle = {"detail": f"No se pudo conectar con el backend ({self.urlBackend}): {error}"}
            self.responder(502, json.dumps(detalle).encode(), "application/json")

    def responder(self, codigo: int, cuerpo: bytes, tipoContenido: str | None) -> None:
        self.send_response(codigo)
        self.send_header("Content-Type", tipoContenido or "application/json")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        if self.esRutaApi():
            return self.reenviarAlBackend()
        return super().do_GET()

    def do_POST(self):
        return self.reenviarAlBackend() if self.esRutaApi() else self.send_error(405)

    def do_PUT(self):
        return self.reenviarAlBackend() if self.esRutaApi() else self.send_error(405)

    def do_PATCH(self):
        return self.reenviarAlBackend() if self.esRutaApi() else self.send_error(405)

    def do_DELETE(self):
        return self.reenviarAlBackend() if self.esRutaApi() else self.send_error(405)


def main() -> None:
    argumentos = argparse.ArgumentParser(description="Front del comedero de mascotas")
    argumentos.add_argument("--backend", default="http://localhost:8000", help="URL del backend FastAPI")
    argumentos.add_argument("--host", default="0.0.0.0")
    argumentos.add_argument("--puerto", type=int, default=8080)
    opciones = argumentos.parse_args()

    ManejadorFront.urlBackend = opciones.backend.rstrip("/")
    manejador = partial(ManejadorFront, directory=str(carpetaFront))
    servidor = ThreadingHTTPServer((opciones.host, opciones.puerto), manejador)
    print(f"Front en http://{opciones.host}:{opciones.puerto}  ->  backend {ManejadorFront.urlBackend}")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
