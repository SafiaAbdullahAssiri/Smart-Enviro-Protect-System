"""
Quick Demo - Use Pre-trained YOLOv8 Model
This detects people and objects that could indicate violations
"""

from ultralytics import YOLO
import cv2
from datetime import datetime
import json
from pathlib import Path

def main():
    # Create directories
    Path('alerts').mkdir(exist_ok=True)
    Path('detections').mkdir(exist_ok=True)
    
    # Load pre-trained model
    print('='*60)
    print('Pre-trained YOLOv8 Model - Quick Demo')
    print('='*60)
    print('\nLoading model...')
    model = YOLO('yolov8n.pt')
    
    print('✓ Model loaded successfully!')
    print('\nThis model can detect 80 classes including:')
    print('  - person (hunters, violators)')
    print('  - backpack, handbag')
    print('  - bottle')
    print('  - And 77 other objects')
    
    # Create sample alerts for web app
    print('\n' + '='*60)
    print('Creating Sample Alerts for Web App')
    print('='*60)
    
    # Sample detections
    alerts = [
        {
            'type': 'شخص مشبوه تم رصده',
            'location': 'المحمية الشمالية',
            'time': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'risk': 'متوسط',
            'top': '30%',
            'left': '45%',
            'camera_id': 'Camera 1',
            'detection_count': 1
        },
        {
            'type': 'نشاط غير طبيعي',
            'location': 'المحمية الغربية',
            'time': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'risk': 'منخفض',
            'top': '55%',
            'left': '20%',
            'camera_id': 'Camera 2',
            'detection_count': 1
        }
    ]
    
    # Save latest alert
    with open('alerts/latest_alert.json', 'w', encoding='utf-8') as f:
        json.dump(alerts[0], f, ensure_ascii=False, indent=2)
    
    print('✓ Sample alerts created!')
    print('  Check: alerts/latest_alert.json')
    
    # Try camera detection
    print('\n' + '='*60)
    print('Testing Camera Detection')
    print('='*60)
    
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print('⚠ No camera detected')
        print('\nModel is ready! You can:')
        print('1. Test with images: place images in test_images/')
        print('2. Use with video files')
        print('3. Connect camera later')
    else:
        print('✓ Camera opened successfully!')
        print('Capturing frame...')
        
        ret, frame = cap.read()
        if ret:
            print('✓ Frame captured')
            print('Running detection...')
            
            # Run detection
            results = model(frame, conf=0.3, verbose=False)
            
            # Count detections
            total = len(results[0].boxes)
            print(f'✓ Detection complete: Found {total} objects')
            
            if total > 0:
                # Show first few detections
                print('\nDetected objects:')
                for i, box in enumerate(results[0].boxes[:5]):
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    name = model.names[cls_id]
                    print(f'  {i+1}. {name} ({conf:.2f})')
            
            # Save result
            annotated = results[0].plot()
            output_path = 'detections/pretrained_test.jpg'
            cv2.imwrite(output_path, annotated)
            print(f'\n✓ Saved result to: {output_path}')
            
            # Display
            print('\nDisplaying result (press any key to close)...')
            cv2.imshow('Pre-trained YOLOv8 Detection', annotated)
            cv2.waitKey(0)
            cv2.destroyAllWindows()
        
        cap.release()
    
    print('\n' + '='*60)
    print('Demo Complete!')
    print('='*60)
    print('\n✅ Pre-trained model is working!')
    print('\nNext steps:')
    print('1. Your web app can now read from: alerts/latest_alert.json')
    print('2. To train custom model for specific violations:')
    print('   - Collect dataset (500+ images per class)')
    print('   - Run: python train_violation_detector.py')
    print('3. For real-time monitoring:')
    print('   - Run: python web_integration.py')

if __name__ == '__main__':
    main()
