from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
from ultralytics import YOLO
import base64
from pathlib import Path

app = Flask(__name__)
CORS(app)

model_path = Path("yolov8n.pt")
model = YOLO(str(model_path))

print("✓ Test Server Ready")
print("  Model: yolov8n.pt")
print("  Server: http://localhost:5000")

@app.route('/detect', methods=['POST'])
def detect():
    try:
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'No image provided'})
        
        file = request.files['image']
        
        img_bytes = file.read()
        nparr = np.frombuffer(img_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'success': False, 'error': 'Invalid image'})
        
        results = model(image, conf=0.4)
        
        original_height, original_width = image.shape[:2]
        
        detections = []
        for r in results:
            for box in r.boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                class_name = model.names[cls_id]
                
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                
                detections.append({
                    'class_name': class_name,
                    'class': class_name,
                    'confidence': conf,
                    'box': [float(x1), float(y1), float(x2), float(y2)]
                })
        
        annotated = results[0].plot()
        
        _, buffer = cv2.imencode('.jpg', annotated)
        img_base64 = base64.b64encode(buffer).decode('utf-8')
        
        return jsonify({
            'success': True,
            'detections': detections,
            'image': img_base64,
            'original_width': original_width,
            'original_height': original_height
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
