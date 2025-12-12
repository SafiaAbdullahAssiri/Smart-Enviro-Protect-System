"""
Continuous Violation Simulator for Web App
Generates violations every few seconds for testing
"""

import time
import random
import cv2
import numpy as np
from pathlib import Path
from web_integration import WebAppIntegration

def create_camera_frame(camera_id, violation_type):
    """Create a simulated camera frame with violation"""
    # Create blank frame (1280x720)
    frame = np.zeros((720, 1280, 3), dtype=np.uint8)
    
    # Add background gradient
    for i in range(720):
        color_val = int(30 + (i / 720) * 50)
        frame[i, :] = [color_val, color_val + 20, color_val + 10]
    
    # Add camera info
    cv2.putText(frame, f"Camera {camera_id}", (20, 40), 
                cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 2)
    
    # Add timestamp
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    cv2.putText(frame, timestamp, (20, 680), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (200, 200, 200), 1)
    
    # Add violation detection box
    if violation_type:
        x1, y1, x2, y2 = 400, 200, 880, 520
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 3)
        
        label = f"DETECTED: {violation_type}"
        cv2.putText(frame, label, (x1, y1 - 10), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
        
        # Add warning icon
        cv2.circle(frame, (640, 360), 80, (0, 0, 255), 3)
        cv2.putText(frame, "!", (625, 385), 
                    cv2.FONT_HERSHEY_SIMPLEX, 2, (0, 0, 255), 4)
    
    return frame

def main():
    print("="*60)
    print("Continuous Violation Simulator")
    print("="*60)
    print("\nThis will generate random violations every 5 seconds")
    print("Your web app can read from: alerts/latest_alert.json")
    print("\nPress Ctrl+C to stop\n")
    
    # Initialize
    integration = WebAppIntegration()
    
    # Create detections directory
    detections_dir = Path("detections")
    detections_dir.mkdir(exist_ok=True)
    
    if not integration.initialize_detector():
        return
    
    # Violation types
    violations = ["tree_cutting", "hunter", "gun", "illegal_fire", "chainsaw", "axe"]
    locations = [
        "المحمية الشمالية",
        "المحمية الغربية", 
        "المحمية الشرقية",
        "المحمية الجنوبية",
        "منطقة الغابات",
        "المنطقة الصحراوية"
    ]
    
    count = 0
    camera_locations = {
        1: "المحمية الشمالية",
        2: "منطقة الغابات", 
        3: "منطقة الوادي"
    }
    
    try:
        while True:
            count += 1
            
            # Random camera and violation
            camera_id = random.choice([1, 2, 3])
            violation_type = random.choice(violations)
            location = camera_locations[camera_id]
            
            # Create simulated camera frame
            frame = create_camera_frame(camera_id, violation_type)
            
            # Save camera frame
            camera_image_path = detections_dir / f"camera_{camera_id}_latest.jpg"
            cv2.imwrite(str(camera_image_path), frame)
            
            # Create violation alert
            print(f"\n[{count}] Camera {camera_id} - Generating violation...")
            alert = integration.simulate_violation(violation_type)
            alert['location'] = location
            alert['camera_id'] = camera_id
            
            # Update location
            integration.save_alert(alert)
            
            print(f"✓ Created: {alert['type']}")
            print(f"  Camera: {camera_id}")
            print(f"  Location: {location}")
            print(f"  Risk: {alert['risk']}")
            print(f"  Time: {alert['time']}")
            print(f"  Image: {camera_image_path}")
            
            # Wait before next violation
            wait_time = random.randint(3, 8)
            print(f"\n  Next violation in {wait_time} seconds...")
            time.sleep(wait_time)
    
    except KeyboardInterrupt:
        print("\n\n✓ Simulator stopped")
        print(f"  Total violations generated: {count}")
        print("  Check alerts/alert_history.json for all alerts")

if __name__ == "__main__":
    main()
