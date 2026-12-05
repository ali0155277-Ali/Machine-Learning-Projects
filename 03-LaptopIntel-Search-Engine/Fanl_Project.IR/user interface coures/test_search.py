"""Quick test to verify the search logic works end-to-end."""
import pandas as pd
import re
from collections import defaultdict
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import warnings
warnings.filterwarnings("ignore")

df = pd.read_csv("IR_DATA.csv")
df["brand_name"] = df["brand_name"].fillna("Unknown")
df["model"] = df["model"].fillna("")
df["price"] = df["price"].fillna(0)

lemmatizer = WordNetLemmatizer()
stop_words = set(stopwords.words("english"))

def preprocess_text(text):
    text = str(text).lower()
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    tokens = word_tokenize(text)
    tokens = [w for w in tokens if w not in stop_words]
    tokens = [lemmatizer.lemmatize(w) for w in tokens]
    return " ".join(tokens)

def tokenizer(text):
    return text.split()

df["processed"] = df["model"].apply(preprocess_text)

inverted_index = defaultdict(set)
for idx, processed_text in enumerate(df["processed"]):
    for token in processed_text.split():
        inverted_index[token].add(idx)

vectorizer = TfidfVectorizer(tokenizer=tokenizer)
tfidf_matrix = vectorizer.fit_transform(df["processed"])

query = "samsung"
processed_query = preprocess_text(query)
print("Processed query:", processed_query)

query_tokens = processed_query.split()
candidates = set()
for token in query_tokens:
    candidates |= inverted_index.get(token, set())

print("Candidates found:", len(candidates))

if candidates:
    candidate_indices = sorted(candidates)
    candidate_matrix = tfidf_matrix[candidate_indices]
    query_vec = vectorizer.transform([processed_query])
    similarities = cosine_similarity(query_vec, candidate_matrix).flatten()

    scored = list(zip(candidate_indices, similarities))
    scored.sort(key=lambda x: x[1], reverse=True)

    for idx, score in scored[:3]:
        row = df.iloc[idx]
        brand = str(row["brand_name"])
        model = str(row["model"])[:60]
        price = int(row["price"])
        pct = round(float(score) * 100, 1)
        print(f"  {pct}% | {brand} | {model}... | price={price}")

    print("\nSUCCESS - search logic works!")
else:
    print("No candidates found")
