import http.server
import socketserver
import os

PORT = 8000

os.chdir(os.path.dirname(os.path.abspath(__file__)))

Handler = http.server.SimpleHTTPRequestHandler

print("="*60)
print("Starting Web Server")
print("="*60)
print(f"\nOpen your browser and go to:")
print(f"  http://localhost:{PORT}")
print(f"  http://127.0.0.1:{PORT}")
print("\nPress Ctrl+C to stop the server\n")

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"✓ Server running on port {PORT}")
    httpd.serve_forever()
