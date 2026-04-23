import streamlit as st
import tensorflow as tf
from PIL import Image
import numpy as np
import h5py
import json

# --- Page Configuration ---
st.set_page_config(page_title="Malaria Detector", page_icon="🔬")

# --- FIXED MODEL LOADER ---
@st.cache_resource
def load_my_model():
    try:
        with h5py.File("malaria_model.h5", "r") as f:
            config = json.loads(f.attrs.get("model_config").decode("utf-8"))

            # 🔥 Remove incompatible keys
            for layer in config["config"]["layers"]:
                if "config" in layer:
                    layer["config"].pop("batch_shape", None)
                    layer["config"].pop("batch_input_shape", None)

            # Rebuild model
            model = tf.keras.models.model_from_config(config)
            model.load_weights("malaria_model.h5")

        return model

    except Exception as e:
        st.error(f"Error loading model: {e}")
        return None


model = load_my_model()

# --- Image Preprocessing ---
def preprocess(image):
    img = image.convert("RGB")
    img = img.resize((224, 224))
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)
    return img_array


# --- UI ---
st.title("🔬 Malaria Cell Classification")
st.write("Upload a blood smear image to detect infected or healthy cells.")

uploaded_file = st.file_uploader("Upload Image", type=["png", "jpg", "jpeg"])

if uploaded_file is not None:

    if model is None:
        st.error("Model failed to load. Check your model file.")
    else:
        image = Image.open(uploaded_file)
        st.image(image, caption="Uploaded Image", use_container_width=True)

        with st.spinner("Analyzing image..."):
            processed_image = preprocess(image)
            prediction = model.predict(processed_image)
            confidence = float(prediction[0][0])

            # Binary classification
            if confidence > 0.5:
                label = "UNINFECTED"
                score = confidence * 100
                st.success(f"✅ Prediction: {label}")
            else:
                label = "PARASITIZED"
                score = (1 - confidence) * 100
                st.error(f"⚠️ Prediction: {label}")

            st.write(f"**Confidence:** {score:.2f}%")
            st.progress(score / 100)


# --- Footer ---
st.caption("⚠️ This is an AI prediction and not a medical diagnosis.")