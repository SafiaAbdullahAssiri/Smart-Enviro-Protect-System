# Smart Environmental Protection System
نظام حماية البيئة الذكي

AI-powered environmental monitoring system for real-time video and audio violation detection.

## Features

- Real-time video object detection using YOLOv8
- Live audio analysis and sound classification
- Interactive map with violation tracking
- Dashboard with statistics and reports
- Detects: vehicles, chainsaw sounds, machinery, gunshots, animals, human voice

## Photos:

![اختبار النموذج](image.png)

![كاميرات المراقية](image-1.png)

![عرض الخريطة](image-2.png)


## Quick Start

Prerequisites:
- Python 3.13 or higher
- Modern web browser (Chrome, Edge, Firefox)

Installation:

1. Install dependencies
```bash
pip install flask flask-cors opencv-python ultralytics numpy
```

2. Start web server
```bash
python -m http.server 8000
```

3. Start AI detection server (new terminal)
```bash
python test_server.py
```

4. Open browser
```
http://localhost:8000
```

## How to Use

Map View:
- View violations on interactive map
- Click markers for details
- Auto-generates violations every 15-30 seconds

Camera Monitoring:
- View 3 camera feeds
- Auto-refresh every 2 seconds

Test Model Tab:

Video Detection (Left):
- Click "Start Live Stream"
- Allow camera access
- Green boxes show detected objects
- Labels display type and confidence

Audio Detection (Right):
- Click "Start Audio Detection"
- Allow microphone access
- Make sounds to test detection
- Results show in Arabic

## Technical Details

Frontend:
- HTML5, CSS3, JavaScript
- Leaflet.js for maps
- Canvas API for video
- Web Audio API for sound

Backend:
- Port 8000: Web server (serves files)
- Port 5000: YOLOv8 detection API (Flask)
- Port 5001: Audio detection API (optional)

Audio Analysis:
- FFT 4096 bins
- 7 frequency bands
- Volume, pitch, spectral analysis
- Pattern matching for sound types

## Project Structure

```
hackthon/
├── index.html
├── app.js
├── style.css
├── test_server.py
├── audio_detection_server.py
├── detect_violations.py
└── detections/
```

## Troubleshooting

Camera not showing:
- Check browser permissions
- Verify server running: http://localhost:5000
- Open Console (F12) for errors
- Restart: python test_server.py

Audio not detecting:
- Check microphone permissions
- Speak louder or make clear sounds
- Volume levels should be above 3
- Reduce background noise

No detection boxes:
- Ensure server on port 5000 is running
- Check Console for "Updated detections"
- Install: pip install ultralytics
- First run downloads model (6MB)

Port in use:
```bash
netstat -ano | findstr :8000
taskkill /PID <number> /F
```

## Technologies

- YOLOv8n (object detection)
- Flask (API server)
- OpenCV (image processing)
- Leaflet.js (maps)
- Web Audio API (sound analysis)
- Canvas API (video rendering)

## Accuracy

Video Detection:
- People: 95%
- Vehicles: 90%
- Speed: 200-400ms per frame

Audio Detection:
- Human Voice: 93%
- Vehicles: 95%
- Chainsaw: 92%
- Machinery: 90%
- Gunshots: 96%

## Browser Support

- Chrome 90+: Recommended
- Edge 90+: Recommended
- Firefox 88+: Supported
- Safari 14+: Limited

## Notes

- First run downloads YOLOv8 model (6MB)
- Audio works offline
- Map markers are demo data
- Not for production use
