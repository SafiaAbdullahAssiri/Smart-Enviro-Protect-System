"""
Web Application Integration Script
Connects the violation detection system with the web interface
"""

import json
from pathlib import Path
from datetime import datetime
import threading
import time
from detect_violations import ViolationDetector


class WebAppIntegration:
    """Integration layer between detection system and web app"""
    
    def __init__(self, model_path="models/best.pt"):
        self.model_path = model_path
        self.detector = None
        self.monitoring_active = False
        
        # Paths for web integration
        self.alerts_file = Path("alerts/latest_alert.json")
        self.history_file = Path("alerts/alert_history.json")
        
        # Create directories
        self.alerts_file.parent.mkdir(exist_ok=True)
        
        print("✓ Web integration initialized")
    
    def initialize_detector(self):
        """Initialize the violation detector"""
        if not Path(self.model_path).exists():
            print(f"⚠ Custom model not found: {self.model_path}")
            print("Using pre-trained YOLOv8 model instead...")
            self.model_path = "yolov8n.pt"
        
        self.detector = ViolationDetector(self.model_path, confidence_threshold=0.4)
        print("✓ Detector loaded and ready")
        return True
    
    def create_violation_alert(self, detections, camera_id="Camera 1", location="المحمية"):
        """
        Create violation alert in format for web app
        Matches the format used by app.js
        """
        if not detections:
            return None
        
        # Get highest risk detection
        high_risk = any(d['risk_level'] == 'مرتفع' for d in detections)
        
        # Create alert matching web app format
        alert = {
            'type': detections[0]['class_ar'],  # Primary violation type
            'location': location,
            'time': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'risk': 'مرتفع' if high_risk else 'متوسط',
            'top': self._generate_map_position()[0],
            'left': self._generate_map_position()[1],
            'camera_id': camera_id,
            'all_detections': detections,
            'detection_count': len(detections)
        }
        
        return alert
    
    def _generate_map_position(self):
        """Generate random position on map for demo purposes"""
        import random
        positions = [
            ("30%", "45%"),
            ("55%", "20%"),
            ("65%", "60%"),
            ("40%", "70%"),
            ("50%", "50%")
        ]
        return random.choice(positions)
    
    def save_alert(self, alert):
        """Save alert to JSON file for web app to read"""
        # Save as latest alert
        with open(self.alerts_file, 'w', encoding='utf-8') as f:
            json.dump(alert, f, ensure_ascii=False, indent=2)
        
        # Append to history
        history = []
        if self.history_file.exists():
            with open(self.history_file, 'r', encoding='utf-8') as f:
                try:
                    history = json.load(f)
                except:
                    history = []
        
        history.insert(0, alert)  # Add to beginning
        history = history[:100]  # Keep last 100 alerts
        
        with open(self.history_file, 'w', encoding='utf-8') as f:
            json.dump(history, f, ensure_ascii=False, indent=2)
        
        print(f"✓ Alert saved: {alert['type']} at {alert['location']}")
    
    def process_camera_feed(self, camera_id=0, location="المحمية الشمالية"):
        """Process camera feed and generate alerts"""
        import cv2
        
        if not self.detector:
            if not self.initialize_detector():
                return
        
        cap = cv2.VideoCapture(camera_id)
        
        if not cap.isOpened():
            print(f"✗ Could not open camera {camera_id}")
            return
        
        print(f"✓ Monitoring camera {camera_id}...")
        print("Press Ctrl+C to stop")
        
        frame_count = 0
        last_alert_time = 0
        alert_cooldown = 10  # seconds between alerts
        
        try:
            while self.monitoring_active:
                ret, frame = cap.read()
                if not ret:
                    break
                
                frame_count += 1
                
                # Process every 30 frames (1 second at 30fps)
                if frame_count % 30 == 0:
                    # Run detection
                    results = self.detector.model.predict(
                        source=frame,
                        conf=self.detector.confidence,
                        verbose=False
                    )
                    
                    # Process detections
                    detections = self.detector._process_results(results[0], frame)
                    
                    # If violations detected and cooldown passed
                    current_time = time.time()
                    if detections and (current_time - last_alert_time) > alert_cooldown:
                        # Create and save alert
                        alert = self.create_violation_alert(
                            detections, 
                            camera_id=f"Camera {camera_id}",
                            location=location
                        )
                        self.save_alert(alert)
                        last_alert_time = current_time
                        
                        # Print to console
                        print(f"\n⚠ VIOLATION DETECTED!")
                        print(f"  Type: {alert['type']}")
                        print(f"  Location: {alert['location']}")
                        print(f"  Risk: {alert['risk']}")
                        print(f"  Detections: {alert['detection_count']}")
                
                # Small delay
                time.sleep(0.01)
        
        except KeyboardInterrupt:
            print("\n✓ Monitoring stopped by user")
        finally:
            cap.release()
    
    def start_monitoring(self, camera_id=0, location="المحمية"):
        """Start monitoring in background thread"""
        self.monitoring_active = True
        
        monitor_thread = threading.Thread(
            target=self.process_camera_feed,
            args=(camera_id, location)
        )
        monitor_thread.daemon = True
        monitor_thread.start()
        
        print("✓ Background monitoring started")
        return monitor_thread
    
    def stop_monitoring(self):
        """Stop monitoring"""
        self.monitoring_active = False
        print("✓ Monitoring stopped")
    
    def get_alert_history(self, limit=10):
        """Get recent alert history"""
        if not self.history_file.exists():
            return []
        
        with open(self.history_file, 'r', encoding='utf-8') as f:
            history = json.load(f)
        
        return history[:limit]
    
    def simulate_violation(self, violation_type="tree_cutting"):
        """Simulate a violation for testing (without camera)"""
        # Create fake detection
        detection = {
            'class': violation_type,
            'class_ar': self.detector.arabic_names.get(violation_type, "مخالفة"),
            'confidence': 0.85,
            'risk_level': 'مرتفع',
            'timestamp': datetime.now().isoformat()
        }
        
        alert = self.create_violation_alert(
            [detection],
            camera_id="Simulation",
            location="محمية تجريبية"
        )
        
        self.save_alert(alert)
        print("✓ Simulated violation created")
        return alert


def main():
    """Example usage"""
    print("="*60)
    print("Web Application Integration")
    print("="*60)
    
    # Initialize integration
    integration = WebAppIntegration()
    
    print("\nOptions:")
    print("1. Start camera monitoring")
    print("2. Simulate violation (testing)")
    print("3. View alert history")
    
    choice = input("\nSelect option (1-3): ")
    
    if choice == "1":
        # Initialize detector
        if integration.initialize_detector():
            # Get camera settings
            camera_id = input("Camera ID (0 for default): ") or "0"
            location = input("Location name (Arabic): ") or "المحمية الشمالية"
            
            print("\nStarting monitoring... Press Ctrl+C to stop")
            integration.start_monitoring(int(camera_id), location)
            
            # Keep main thread alive
            try:
                while True:
                    time.sleep(1)
            except KeyboardInterrupt:
                integration.stop_monitoring()
    
    elif choice == "2":
        # Simulate violations for testing
        if integration.initialize_detector():
            violations = ["tree_cutting", "hunter", "gun", "illegal_fire"]
            
            print("\nSimulating violations...")
            for violation in violations:
                alert = integration.simulate_violation(violation)
                print(f"  Created: {alert['type']}")
                time.sleep(2)
            
            print("\n✓ Simulation complete")
            print("Check alerts/latest_alert.json for results")
    
    elif choice == "3":
        # View history
        history = integration.get_alert_history(10)
        
        if history:
            print("\nRecent Alerts:")
            print("-"*60)
            for i, alert in enumerate(history, 1):
                print(f"{i}. {alert['type']} - {alert['time']}")
                print(f"   Location: {alert['location']}")
                print(f"   Risk: {alert['risk']}")
                print()
        else:
            print("\nNo alerts in history")
    
    print("\n✓ Integration script completed")


if __name__ == "__main__":
    main()
