import streamlit as st
import numpy as np
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.preprocessing import image
from PIL import Image

# Config 
CLASS_LABELS = ['brain_glioma', 'brain_menin', 'brain_tumor']
MODEL_PATH = 'brain_cancer_efficientnet_model.keras'

# Load model 
@st.cache_resource
def load_my_model():
    return load_model(MODEL_PATH)

model = load_my_model()

# UI 
st.title("🧠 Brain Cancer Classification")
st.write("Upload an MRI scan and the model will classify it.")

uploaded_file = st.file_uploader("Upload MRI Image", type=["jpg", "jpeg", "png"])

if uploaded_file:
    img = Image.open(uploaded_file).convert("RGB")
    st.image(img, caption="Uploaded Image", use_container_width=True)

    # Preprocess 
    img_resized = img.resize((224, 224))
    img_array = image.img_to_array(img_resized)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)

    # Predict
    with st.spinner("Classifying..."):
        predictions = model.predict(img_array)
        pred_index = np.argmax(predictions)
        pred_label = CLASS_LABELS[pred_index]
        confidence = predictions[0][pred_index] * 100

    # Results
    st.success(f"**Prediction: {pred_label}** ({confidence:.1f}% confidence)")

    # Show all class probabilities
    st.subheader("Class Probabilities")
    for label, prob in zip(CLASS_LABELS, predictions[0]):
        st.progress(float(prob), text=f"{label}: {prob*100:.1f}%")