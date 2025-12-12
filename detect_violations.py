"""
Real-time Environmental Violation Detection using Trained Model
Integrates with the web application for live monitoring
"""

import cv2
import numpy as np
from ultralytics import YOLO
import torch
from pathlib import Path
import json
from datetime import datetime
import time


class ViolationDetector:
    """Real-time violation detection system"""
    
    def __init__(self, model_path, confidence_threshold=0.4):
        """
        Initialize the violation detector
        
        Args:
            model_path: Path to trained YOLO model
            confidence_threshold: Minimum confidence for detections
        """
        self.model_path = model_path
        self.confidence = confidence_threshold
        
        # Class names
        self.classes = [
            "tree_cutting",
            "hunter",
            "gun",
            "illegal_fire",
            "chainsaw",
            "axe"
        ]
        
        # Risk levels for each violation
        self.risk_levels = {
            "tree_cutting": "مرتفع",
            "hunter": "مرتفع",
            "gun": "مرتفع",
            "illegal_fire": "مرتفع",
            "chainsaw": "متوسط",
            "axe": "متوسط"
        }
        
        # Arabic translations
        self.arabic_names = {
            "tree_cutting": "قطع أشجار غير قانوني",
            "hunter": "صياد",
            "gun": "سلاح ناري",
            "illegal_fire": "حريق غير قانوني",
            "chainsaw": "منشار كهربائي",
            "axe": "فأس"
        }
        
        # Load model
        self.load_model()
        
        # Detection history
        self.detection_history = []
        
        print(f"✓ Violation Detector initialized")
        print(f"  Model: {model_path}")
        print(f"  Confidence threshold: {confidence_threshold}")
        print(f"  Device: {'GPU' if torch.cuda.is_available() else 'CPU'}")
    
    def load_model(self):
        """Load the trained YOLO model"""
        try:
            self.model = YOLO(self.model_path)
            print(f"✓ Model loaded successfully")
        except Exception as e:
            print(f"✗ Error loading model: {e}")
            raise
    
    def detect_from_image(self, image_path, save_result=True):
        """
        Detect violations in a single image
        
        Args:
            image_path: Path to image file
            save_result: Whether to save annotated image
            
        Returns:
            List of detections with details
        """
        # Read image
        img = cv2.imread(str(image_path))
        if img is None:
            print(f"✗ Could not read image: {image_path}")
            return []
        
        # Run inference
        results = self.model.predict(
            source=img,
            conf=self.confidence,
            verbose=False
        )
        
        # Process detections
        detections = self._process_results(results[0], img)
        
        # Save annotated image if requested
        if save_result and detections:
            annotated_img = results[0].plot()
            output_path = Path("detections") / f"detection_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
            output_path.parent.mkdir(exist_ok=True)
            cv2.imwrite(str(output_path), annotated_img)
            print(f"✓ Saved annotated image: {output_path}")
        
        return detections
    
    def detect_from_video(self, video_path, output_path=None):
        """
        Detect violations in video file
        
        Args:
            video_path: Path to video file
            output_path: Path to save annotated video (optional)
        """
        cap = cv2.VideoCapture(str(video_path))
        
        # Get video properties
        fps = int(cap.get(cv2.CAP_PROP_FPS))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        # Setup video writer if output requested
        writer = None
        if output_path:
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            writer = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
        
        frame_count = 0
        detection_count = 0
        
        print(f"Processing video: {video_path}")
        print(f"Resolution: {width}x{height} @ {fps}fps")
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            
            frame_count += 1
            
            # Run detection every N frames for efficiency
            if frame_count % 5 == 0:  # Process every 5th frame
                results = self.model.predict(
                    source=frame,
                    conf=self.confidence,
                    verbose=False
                )
                
                detections = self._process_results(results[0], frame)
                
                if detections:
                    detection_count += len(detections)
                    print(f"Frame {frame_count}: Found {len(detections)} violations")
                    
                    # Log to history
                    for det in detections:
                        det['frame'] = frame_count
                        det['timestamp'] = frame_count / fps
                        self.detection_history.append(det)
                
                # Get annotated frame
                frame = results[0].plot()
            
            # Write frame
            if writer:
                writer.write(frame)
        
        cap.release()
        if writer:
            writer.release()
        
        print(f"\n✓ Video processing completed")
        print(f"  Total frames: {frame_count}")
        print(f"  Total detections: {detection_count}")
        
        return self.detection_history
    
    def detect_from_camera(self, camera_id=0, display=True):
        """
        Real-time detection from camera/webcam
        
        Args:
            camera_id: Camera device ID (0 for default webcam)
            display: Whether to display video feed
        """
        cap = cv2.VideoCapture(camera_id)
        
        if not cap.isOpened():
            print(f"✗ Could not open camera {camera_id}")
            return
        
        print(f"✓ Camera opened. Press 'q' to quit")
        
        fps_counter = 0
        start_time = time.time()
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            # Run detection
            results = self.model.predict(
                source=frame,
                conf=self.confidence,
                verbose=False
            )
            
            # Process detections
            detections = self._process_results(results[0], frame)
            
            if detections:
                # Send alert (integrate with web app)
                self._send_alert(detections)
            
            # Get annotated frame
            annotated_frame = results[0].plot()
            
            # Calculate FPS
            fps_counter += 1
            if fps_counter % 30 == 0:
                elapsed = time.time() - start_time
                fps = fps_counter / elapsed
                print(f"FPS: {fps:.2f}")
            
            # Display
            if display:
                cv2.imshow('Violation Detection', annotated_frame)
                
                if cv2.waitKey(1) & 0xFF == ord('q'):
                    break
        
        cap.release()
        cv2.destroyAllWindows()
        
        print("✓ Camera detection stopped")
    
    def _process_results(self, results, image):
        """Process YOLO detection results"""
        detections = []
        
        if results.boxes is None or len(results.boxes) == 0:
            return detections
        
        for box in results.boxes:
            # Get detection info
            class_id = int(box.cls[0])
            confidence = float(box.conf[0])
            bbox = box.xyxy[0].cpu().numpy()  # x1, y1, x2, y2
            
            if class_id >= len(self.classes):
                continue
            
            class_name = self.classes[class_id]
            
            detection = {
                'class': class_name,
                'class_ar': self.arabic_names[class_name],
                'confidence': confidence,
                'bbox': bbox.tolist(),
                'risk_level': self.risk_levels[class_name],
                'timestamp': datetime.now().isoformat()
            }
            
            detections.append(detection)
        
        return detections
    
    def _send_alert(self, detections):
        """
        Send alert to web application
        Saves detection data to JSON file for web app to read
        """
        alert_dir = Path("alerts")
        alert_dir.mkdir(exist_ok=True)
        
        alert_data = {
            'timestamp': datetime.now().isoformat(),
            'detections': detections,
            'location': 'Camera Feed',  # Can be enhanced with GPS
            'severity': 'مرتفع' if any(d['risk_level'] == 'مرتفع' for d in detections) else 'متوسط'
        }
        
        # Save to JSON file
        alert_file = alert_dir / "latest_alert.json"
        with open(alert_file, 'w', encoding='utf-8') as f:
            json.dump(alert_data, f, ensure_ascii=False, indent=2)
        
        print(f"⚠ ALERT: {len(detections)} violations detected!")
    
    def get_detection_summary(self):
        """Get summary of all detections"""
        if not self.detection_history:
            return "No detections recorded"
        
        summary = {
            'total_detections': len(self.detection_history),
            'by_class': {},
            'high_risk_count': 0
        }
        
        for det in self.detection_history:
            class_name = det['class']
            summary['by_class'][class_name] = summary['by_class'].get(class_name, 0) + 1
            
            if det['risk_level'] == 'مرتفع':
                summary['high_risk_count'] += 1
        
        return summary
    
    def export_report(self, output_path="detection_report.json"):
        """Export detection history to JSON report"""
        report = {
            'generated_at': datetime.now().isoformat(),
            'summary': self.get_detection_summary(),
            'detections': self.detection_history
        }
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(report, f, ensure_ascii=False, indent=2)
        
        print(f"✓ Report exported: {output_path}")


def main():
    """Example usage"""
    print("="*60)
    print("Environmental Violation Detection - Inference")
    print("="*60)
    
    # Initialize detector with trained model or pre-trained
    model_path = "models/best.pt"  # Path to your trained model
    
    if not Path(model_path).exists():
        print(f"\n⚠ Custom model not found: {model_path}")
        print("Using pre-trained YOLOv8 model instead...")
        print("This can detect: people, which may indicate hunters/violators\n")
        model_path = "yolov8n.pt"  # Use pre-trained model
    
    detector = ViolationDetector(model_path, confidence_threshold=0.4)
    
    # Example: Detect from image
    print("\n1. Image Detection Example:")
    test_image = "test_images/sample.jpg"
    if Path(test_image).exists():
        detections = detector.detect_from_image(test_image)
        print(f"Found {len(detections)} violations")
        for det in detections:
            print(f"  - {det['class_ar']} (confidence: {det['confidence']:.2f})")
    
    # Example: Real-time camera detection
    print("\n2. Real-time Camera Detection")
    user_input = input("Start camera detection? (y/n): ")
    if user_input.lower() == 'y':
        detector.detect_from_camera(camera_id=0, display=True)
    
    # Export report
    if detector.detection_history:
        detector.export_report()
        print("\n✓ Detection completed successfully")


if __name__ == "__main__":
    main()
