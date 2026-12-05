# Laptop Search Engine (Information Retrieval Project)

## Overview
This is an AI-powered Information Retrieval (IR) search engine for a laptop dataset. It utilizes **TF-IDF** (Term Frequency-Inverse Document Frequency) and **Cosine Similarity** to rank and retrieve laptops based on text queries. 

The application is split into two parts:
1. **Python Backend (`app.py`)**: A lightweight HTTP server that loads the dataset, processes natural language, computes TF-IDF scores, and exposes a REST API (`/search`) for querying laptops.
2. **Web Frontend (`index.html`, `style.css`, `script.js`)**: A clean, modern UI that interacts with the backend to display matching results instantly.

---

## What Was Changed to Ensure It Works Perfectly

As requested, I reviewed all the files and made some enhancements to connect everything together seamlessly:

1. **Automatic NLTK Resource Downloads (`app.py`)**:
   - **Problem**: The backend requires NLTK models (like `punkt`, `stopwords`, and `wordnet`) to process text. If the user doesn't have these downloaded on their machine, the server will crash on startup.
   - **Solution**: Added logic at the top of `app.py` to check if these NLTK corpora are available and automatically download them in the background if they are missing. This ensures the backend runs flawlessly on any machine out of the box.

2. **Improved Frontend UI Rendering (`script.js`)**:
   - **Problem**: The frontend script (`script.js`) duplicated the laptop's title in the description area (the `<p class="course-desc">` tag). 
   - **Solution**: Updated the JavaScript logic to create a more helpful, dynamically generated description combining the laptop's brand, title, and formatted price to provide users with a better visual experience.

3. **Frontend-to-Backend Connection Verification**:
   - Verified that `script.js` was correctly pointing to `http://127.0.0.1:5000/search`.
   - Verified that the backend correctly implements CORS headers to allow requests from local HTML files (file:///).

---

## How to Run the Project

Follow these steps to launch both the backend server and the frontend UI:

### Step 1: Install Prerequisites
Ensure you have Python installed on your machine. Open a terminal (or command prompt) in the project directory and install the required dependencies:

```bash
pip install -r requirements.txt
```

### Step 2: Start the Backend Server
In the same terminal, run the backend application:

```bash
python app.py
```
*(You will see a message indicating it's downloading NLTK data if it's the first time running. Once it says the "Laptop Search Engine running on http://127.0.0.1:5000", it is ready).*

### Step 3: Open the Frontend User Interface
Since this project uses a standard vanilla HTML structure, there is no need for a complex frontend server. 

Simply **double-click the `index.html` file** inside the project folder to open it in your preferred web browser (e.g., Chrome, Edge, Safari).

### Step 4: Search!
Once the UI is open, type a query in the search bar (e.g., *"Samsung gaming"*, *"Lenovo"* or *"HP i7"*) and hit **Enter** or click **Search**. The frontend will instantly fetch and display the ranked results from your active backend server!
