import os
import json
import numpy as np
import tensorflow as tf
from PIL import Image
import h5py
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import io

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# --- MODEL LOADING LOGIC ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "malaria_model.h5")
load_error = "Not attempted"

def load_my_model():
    global load_error
    try:
        # Try the standard loading method first
        model = tf.keras.models.load_model(MODEL_PATH, compile=False)
        print(f"✅ Model loaded successfully from {MODEL_PATH}")
        return model
    except Exception as e:
        load_error = f"Standard load failed: {str(e)}"
        print(f"⚠️ {load_error}")
        try:
            with h5py.File(MODEL_PATH, "r") as f:
                # ... (rest of manual rebuild logic)
                config_data = f.attrs.get("model_config")
                if isinstance(config_data, bytes):
                    config_data = config_data.decode("utf-8")
                config = json.loads(config_data)

                # Clean the config for Keras 3 compatibility
                import copy
                clean_config = copy.deepcopy(config)
                
                # Dig into the layers list
                layers_list = []
                if 'config' in clean_config and 'layers' in clean_config['config']:
                    layers_list = clean_config['config']['layers']
                elif 'layers' in clean_config:
                    layers_list = clean_config['layers']

                for i, layer in enumerate(layers_list):
                    if 'config' in layer:
                        l_conf = layer['config']
                        l_conf.pop('quantization_config', None)
                        
                        # Keras 3 needs the shape for the first layer
                        if i == 0 or layer.get('class_name') == 'InputLayer':
                            if 'batch_shape' not in l_conf:
                                l_conf['batch_shape'] = [None, 224, 224, 3]
                        # Also remove any nested quantization
                        if 'layers' in l_conf:
                            for sub in l_conf['layers']:
                                if 'config' in sub:
                                    sub['config'].pop('quantization_config', None)

                # Rebuild using the cleaned config
                from tensorflow.keras.models import Sequential
                actual_config = clean_config['config'] if 'config' in clean_config else clean_config
                model = Sequential.from_config(actual_config)
                model.load_weights(MODEL_PATH)
                print("✅ Model loaded successfully via manual rebuild.")
                return model
        except Exception as e2:
            load_error = f"Manual rebuild failed: {str(e2)}"
            print(f"❌ {load_error}")
            return None

# Load the model once at startup
model = load_my_model()

# --- Image Preprocessing ---
def preprocess_image(image):
    img = image.convert("RGB")
    img = img.resize((224, 224))
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)
    return img_array

# --- ROUTES ---

@app.route('/')
def index():
    """Serve the gateway page."""
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve other static files (CSS, JS, etc.)."""
    return send_from_directory('.', path)

@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({"error": f"Model not loaded. {load_error}"}), 500

    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files['image']
    try:
        # Read and preprocess the image
        img_bytes = file.read()
        image = Image.open(io.BytesIO(img_bytes))
        processed_image = preprocess_image(image)

        # Predict
        prediction = model.predict(processed_image)
        confidence = float(prediction[0][0])

        # Binary classification
        # Note: In the original app.py, > 0.5 was UNINFECTED
        if confidence > 0.5:
            label = "Healthy"
            score = confidence * 100
            raw_output = confidence
        else:
            label = "Infected"
            score = (1 - confidence) * 100
            raw_output = confidence

        return jsonify({
            "prediction": label,
            "confidence_percent": round(score, 2),
            "raw_sigmoid_output": round(float(raw_output), 6)
        })

    except Exception as e:
        import traceback
        err_msg = traceback.format_exc()
        print(err_msg)
        return jsonify({
            "error": str(e),
            "traceback": err_msg
        }), 500

if __name__ == '__main__':
    # Use port 7860 for Hugging Face deployment
    port = int(os.environ.get("PORT", 7860))
    print(f"🚀 MalariaScope API Server starting on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=False)
