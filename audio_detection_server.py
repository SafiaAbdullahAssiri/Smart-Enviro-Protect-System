from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import tensorflow as tf
import tensorflow_hub as hub
import base64
import io
import wave
import struct
import warnings
warnings.filterwarnings('ignore')

app = Flask(__name__)
CORS(app)

# Load YAMNet model from TensorFlow Hub
print("Loading YAMNet model...")
model = hub.load('https://tfhub.dev/google/yamnet/1')
print("Model loaded successfully!")

# Load class names
class_names_url = 'https://raw.githubusercontent.com/tensorflow/models/master/research/audioset/yamnet/yamnet_class_map.csv'
class_map_path = tf.keras.utils.get_file('yamnet_class_map.csv', class_names_url)
class_names = []
with open(class_map_path) as f:
    for line in f:
        parts = line.strip().split(',')
        if len(parts) >= 3:
            class_names.append(parts[2])

# Environmental violation sound mappings
VIOLATION_SOUNDS = {
    'vehicle': ['Vehicle', 'Car', 'Truck', 'Motor vehicle', 'Engine', 'Motorcycle', 'Bus', 'Traffic', 'Accelerating', 'Revving'],
    'chainsaw': ['Chainsaw', 'Wood', 'Sawing', 'Tools', 'Power tool', 'Saw', 'Cutting'],
    'machinery': ['Machine', 'Jackhammer', 'Drill', 'Heavy machinery', 'Construction', 'Industrial', 'Bulldozer', 'Equipment'],
    'gunshot': ['Gunshot', 'Gun', 'Explosion', 'Firecracker', 'Burst', 'Shot', 'Bang', 'Gunfire'],
    'animal': ['Animal', 'Dog', 'Bird', 'Livestock', 'Domestic animals', 'Wild animals', 'Bark', 'Howl', 'Meow', 'Chirp'],
    'human': ['Speech', 'Conversation', 'Shout', 'Voice', 'Human voice', 'Speak', 'Talk', 'Yell', 'Screaming', 'Laughter'],
    'ambient': ['Wind', 'Rain', 'Thunder', 'Nature', 'Water', 'Stream']
}

def map_to_arabic(class_name, confidence):
    """Map English class names to Arabic environmental categories"""
    class_lower = class_name.lower()
    
    for category, keywords in VIOLATION_SOUNDS.items():
        for keyword in keywords:
            if keyword.lower() in class_lower:
                arabic_map = {
                    'vehicle': 'صوت مركبة',
                    'chainsaw': 'صوت قطع أشجار',
                    'machinery': 'صوت معدات ثقيلة',
                    'gunshot': 'أصوات طلقات نارية',
                    'animal': 'أصوات حيوانات',
                    'human': 'صوت بشري',
                    'ambient': 'ضوضاء خلفية'
                }
                color_map = {
                    'vehicle': '#ff5722',
                    'chainsaw': '#f44336',
                    'machinery': '#e91e63',
                    'gunshot': '#d32f2f',
                    'animal': '#4caf50',
                    'human': '#2196f3',
                    'ambient': '#9e9e9e'
                }
                return {
                    'type': arabic_map[category],
                    'confidence': confidence,
                    'color': color_map[category],
                    'original': class_name
                }
    
    return {
        'type': 'صوت غير محدد',
        'confidence': confidence,
        'color': '#757575',
        'original': class_name
    }

@app.route('/detect_audio', methods=['POST'])
def detect_audio():
    try:
        data = request.json
        
        # Get audio data from base64
        audio_base64 = data.get('audio')
        if not audio_base64:
            return jsonify({'success': False, 'error': 'No audio data'})
        
        # Decode base64 audio
        audio_bytes = base64.b64decode(audio_base64.split(',')[1] if ',' in audio_base64 else audio_base64)
        
        # Read WAV file
        audio_io = io.BytesIO(audio_bytes)
        with wave.open(audio_io, 'rb') as wav_file:
            sample_rate = wav_file.getframerate()
            n_channels = wav_file.getnchannels()
            sampwidth = wav_file.getsampwidth()
            n_frames = wav_file.getnframes()
            audio_bytes_raw = wav_file.readframes(n_frames)
        
        # Convert bytes to numpy array
        if sampwidth == 2:  # 16-bit PCM
            audio_data = np.frombuffer(audio_bytes_raw, dtype=np.int16)
        elif sampwidth == 4:  # 32-bit PCM
            audio_data = np.frombuffer(audio_bytes_raw, dtype=np.int32)
        else:
            audio_data = np.frombuffer(audio_bytes_raw, dtype=np.uint8)
        
        # Convert to mono if stereo
        if n_channels > 1:
            audio_data = audio_data.reshape(-1, n_channels)
            audio_data = np.mean(audio_data, axis=1)
        
        # Normalize to [-1, 1]
        audio_data = audio_data.astype(np.float32)
        if audio_data.max() > 1.0 or audio_data.min() < -1.0:
            max_val = np.max(np.abs(audio_data))
            if max_val > 0:
                audio_data = audio_data / max_val
        
        # Simple resampling if not 16kHz (linear interpolation)
        if sample_rate != 16000:
            target_length = int(len(audio_data) * 16000 / sample_rate)
            indices = np.linspace(0, len(audio_data) - 1, target_length)
            audio_data = np.interp(indices, np.arange(len(audio_data)), audio_data)
        
        # Run YAMNet inference
        scores, embeddings, spectrogram = model(audio_data)
        scores_np = scores.numpy()
        
        # Use max scores across frames for better detection of transient sounds
        max_scores = np.max(scores_np, axis=0)
        mean_scores = np.mean(scores_np, axis=0)
        
        # Combine max and mean for robust detection
        combined_scores = (max_scores * 0.6) + (mean_scores * 0.4)
        
        # Get top 5 predictions for better coverage
        top_indices = np.argsort(combined_scores)[-5:][::-1]
        
        # Filter out generic/ambient sounds
        skip_keywords = ['silence', 'inside', 'outside', 'background', 'white noise', 'static']
        
        detections = []
        for idx in top_indices:
            confidence = float(combined_scores[idx])
            if confidence > 0.2:  # Raised threshold to 20% for better accuracy
                class_name = class_names[idx]
                class_lower = class_name.lower()
                
                # Skip generic ambient sounds
                if any(skip in class_lower for skip in skip_keywords):
                    continue
                    
                detection = map_to_arabic(class_name, round(confidence, 2))
                detections.append(detection)
                
                # Limit to top 3 relevant detections
                if len(detections) >= 3:
                    break
        
        # If no good detections, return silence
        if not detections:
            detections = [{
                'type': 'لا يوجد صوت',
                'confidence': 0.95,
                'color': '#bdbdbd',
                'original': 'Silence'
            }]
        
        return jsonify({
            'success': True,
            'detections': detections,
            'sample_rate': sample_rate
        })
        
    except Exception as e:
        print(f"Error in audio detection: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'model': 'YAMNet'})

if __name__ == '__main__':
    print("Starting Audio Detection Server on port 5001...")
    print("YAMNet model ready for inference")
    app.run(host='0.0.0.0', port=5001, debug=False, threaded=True)
