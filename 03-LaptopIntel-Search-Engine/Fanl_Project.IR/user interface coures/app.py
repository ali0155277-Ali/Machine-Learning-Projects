# -*- coding: utf-8 -*-
"""
Laptop Search Engine - Backend Server
Uses Python's built-in http.server (avoids Werkzeug/Flask WSGI bug on Python 3.14)
"""

import sys
import os
import json
import re
import traceback
from urllib.parse import urlparse, parse_qs
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer # تم استبدال HTTPServer بـ ThreadingHTTPServer
from collections import defaultdict

import pandas as pd
import numpy as np
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

import warnings
warnings.filterwarnings("ignore")

# --------------------------------------------------
# 1. Load & Prepare Data — via price_search module
# --------------------------------------------------

try:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
except NameError:
    BASE_DIR = os.getcwd()

# Import the modular price-search engine
from price_search import build_dataset, search_laptops_by_price, clean_price

# Import the under-budget search engine
from budget_search import search_laptops_under_budget

print("[INFO] Loading all laptop datasets...")
df = build_dataset(BASE_DIR)

# ── Convenience alias for TF-IDF (uses the same df) ──────────────────────
# price column is already float; model and brand_name are normalised strings



# --------------------------------------------------
# 2. Text Preprocessing
# --------------------------------------------------

import nltk
try:
    nltk.data.find('tokenizers/punkt')
    nltk.data.find('corpora/stopwords')
    nltk.data.find('corpora/wordnet')
    nltk.data.find('tokenizers/punkt_tab')
except LookupError:
    print("[INFO] Downloading required NLTK data...")
    nltk.download('punkt', quiet=True)
    nltk.download('stopwords', quiet=True)
    nltk.download('wordnet', quiet=True)
    nltk.download('punkt_tab', quiet=True)

lemmatizer = WordNetLemmatizer()
stop_words = set(stopwords.words("english"))


def preprocess_text(text):
    """Lowercase, remove non-alpha, tokenize, remove stopwords, lemmatize."""
    text = str(text).lower()
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    tokens = word_tokenize(text)
    tokens = [w for w in tokens if w not in stop_words]
    tokens = [lemmatizer.lemmatize(w) for w in tokens]
    return " ".join(tokens)


def my_tokenizer(text):
    return text.split()


# --------------------------------------------------
# 3. Build Index + TF-IDF at Startup
# --------------------------------------------------

df["processed"] = df["model"].apply(preprocess_text)

inverted_index = defaultdict(set)
for idx, processed_text in enumerate(df["processed"]):
    for token in processed_text.split():
        inverted_index[token].add(idx)

vectorizer = TfidfVectorizer(tokenizer=my_tokenizer)
tfidf_matrix = vectorizer.fit_transform(df["processed"])

print("[OK] Loaded %d laptops" % len(df))
print("[OK] Vocabulary size: %d" % len(vectorizer.vocabulary_))


# --------------------------------------------------
# 4. Search Function
# --------------------------------------------------

def do_search(query):
    """Run search and return list of result dicts."""
    original_query = str(query).strip()
    
    # 1. Bypass TF-IDF for Numbers (Range Matching)
    try:
        price_target = float(original_query)
        is_numeric = True
    except ValueError:
        is_numeric = False

    if is_numeric:
        # If I type 14999, search for laptops where Price is between 14990 and 15000
        low_bound = price_target - 10
        high_bound = price_target + 10
        
        mask = (df["price"] >= low_bound) & (df["price"] <= high_bound)
        candidates = df[mask].sort_values(by="price").head(10)
        
        results = []
        for _, row in candidates.iterrows():
            title = str(row["model"]).encode("ascii", "ignore").decode("ascii")
            brand = str(row["brand_name"]).encode("ascii", "ignore").decode("ascii")
            url = str(row.get("url", "")).strip() if "url" in row.index else ""
            
            results.append({
                "title": title,
                "brand": brand,
                "price": int(row["price"]),
                "score": "Price Match",
                "url": url if url and url != "nan" else ""
            })
        return results

    processed_query = preprocess_text(query)
    if not processed_query:
        return []

    query_tokens = processed_query.split()
    candidates = set()
    for token in query_tokens:
        candidates |= inverted_index.get(token, set())

    if not candidates:
        return []

    candidate_indices = sorted(candidates)
    candidate_matrix = tfidf_matrix[candidate_indices]
    query_vec = vectorizer.transform([processed_query])
    similarities = cosine_similarity(query_vec, candidate_matrix).flatten()

    scored = list(zip(candidate_indices, similarities))
    scored.sort(key=lambda x: x[1], reverse=True)

    results = []
    for idx, score in scored[:10]:
        if score > 0:
            row = df.iloc[idx]
            title = str(row["model"]).encode("ascii", "ignore").decode("ascii")
            brand = str(row["brand_name"]).encode("ascii", "ignore").decode("ascii")
            url = str(row.get("url", "")).strip() if "url" in row.index else ""
            results.append({
                "title": title,
                "brand": brand,
                "price": int(row["price"]),
                "score": str(round(float(score) * 100, 1)) + "%",
                "url": url if url and url != "nan" else ""
            })

    return results


# --------------------------------------------------
# 5. HTTP Server
# --------------------------------------------------

class SearchHandler(BaseHTTPRequestHandler):
    """Simple HTTP handler with CORS support."""

    def _send_json(self, data, status=200):
        try:
            body = json.dumps(data, ensure_ascii=True).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
            # تجاهل الخطأ بصمت إذا قام المستخدم بإغلاق الصفحة أو قطع الاتصال قبل وصول البيانات
            pass

    def do_OPTIONS(self):
        """Handle CORS preflight."""
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _serve_static(self, file_path):
        """Serve a static file from disk."""
        MIME = {
            '.html': 'text/html; charset=utf-8',
            '.css':  'text/css; charset=utf-8',
            '.js':   'application/javascript; charset=utf-8',
            '.csv':  'text/csv; charset=utf-8',
            '.png':  'image/png',
            '.jpg':  'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.ico':  'image/x-icon',
        }
        ext = os.path.splitext(file_path)[1].lower()
        mime = MIME.get(ext, 'application/octet-stream')
        try:
            with open(file_path, 'rb') as f:
                body = f.read()
            self.send_response(200)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(body)
        except FileNotFoundError:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b'404 Not Found')
        except Exception:
            self.send_response(500)
            self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        params = parse_qs(parsed.query)

        # ── Static file serving ──────────────────────────────────────────
        STATIC_EXTS = ('.html', '.css', '.js', '.csv', '.png', '.jpg', '.jpeg', '.ico')
        if any(path.endswith(ext) for ext in STATIC_EXTS):
            # Strip leading slash, resolve to BASE_DIR
            rel = path.lstrip('/')
            file_path = os.path.join(BASE_DIR, rel)
            self._serve_static(file_path)
            return

        if path == "/":
            self._send_json({
                "status": "running",
                "message": "Laptop Search Engine API is ready!",
                "total_laptops": len(df)
            })

        elif path == "/search":
            query = params.get("q", [""])[0].strip()
            if not query:
                self._send_json([])
                return
            try:
                results = do_search(query)
                self._send_json(results)
            except Exception as e:
                err_msg = traceback.format_exc()
                log_path = os.path.join(BASE_DIR, "error.log")
                with open(log_path, "a", encoding="utf-8") as f:
                    f.write(err_msg + "\n")
                self._send_json({"error": str(e)}, 500)
        elif path == "/search_by_price_range":
            # ── Price Range: ?min=20000&max=40000 ────────────────────────
            raw_min = params.get("min", ["0"])[0].strip()
            raw_max = params.get("max", ["999999999"])[0].strip()
            try:
                min_price = float(raw_min)
                max_price = float(raw_max)
            except ValueError:
                self._send_json({"error": "min and max must be numbers"}, 400)
                return
            if min_price > max_price:
                self._send_json({"error": "min must be <= max"}, 400)
                return
            try:
                results = search_laptops_by_price(min_price, max_price, df, max_results=100)
                self._send_json(results)
            except Exception as e:
                self._send_json({"error": str(e)}, 500)

        elif path == "/search_by_price":
            mode  = params.get("mode",  ["exact"])[0].strip().lower()
            value = params.get("value", ["0"])[0].strip()
            try:
                price_val = float(value)
            except ValueError:
                self._send_json({"error": "Invalid price value"}, 400)
                return

            if mode not in ("exact", "under", "above"):
                self._send_json({"error": "Invalid mode. Use: exact, under, above"}, 400)
                return

            try:
                # Only consider rows that have a valid price > 0
                base = df[df["price"] > 0].copy()

                # ─────────────────────────────────────────────
                # SMART 3-TIER PRICE SEARCH (for "exact" mode)
                # ─────────────────────────────────────────────
                #   Tier 1 — Exact match (±0.5% tolerance to
                #            handle float rounding, EGP→int, etc.)
                #   Tier 2 — Category match (±10% range around
                #            the target price — "similar category")
                #   Tier 3 — Budget fallback (top 10 laptops
                #            with price ≤ target, sorted descending)
                # ─────────────────────────────────────────────

                if mode == "exact":
                    # ── Nearest Neighbor Match ──────────────────────
                    # 1. Compute absolute price difference
                    base["diff"] = (base["price"] - price_val).abs()
                    
                    # 2. Sort by difference, then by price descending (as tie-breaker)
                    sorted_hits = base.sort_values(by=["diff", "price"], ascending=[True, False])
                    
                    # 3. Take top 11 (1 Primary Match + 10 Alternatives)
                    filtered = sorted_hits.head(11)

                    results = []
                    for i, (idx, row) in enumerate(filtered.iterrows()):
                        title = str(row["model"]).encode("ascii", "ignore").decode("ascii")
                        brand = str(row["brand_name"]).encode("ascii", "ignore").decode("ascii")
                        url   = str(row.get("url", "")).strip() if "url" in row.index else ""

                        # First result is the primary match
                        if i == 0:
                            label = "Exact Match" if row["diff"] <= price_val * 0.005 else "Nearest Match"
                        else:
                            label = "Similar Price"

                        results.append({
                            "title": title,
                            "brand": brand,
                            "price": int(row["price"]),
                            "score": label,
                            "url":   url if url and url != "nan" else ""
                        })
                    self._send_json(results)



                elif mode == "under":
                    filtered = base[base["price"] <= price_val]
                    filtered = filtered.sort_values("price", ascending=False).head(100)

                    results = []
                    for _, row in filtered.iterrows():
                        title = str(row["model"]).encode("ascii", "ignore").decode("ascii")
                        brand = str(row["brand_name"]).encode("ascii", "ignore").decode("ascii")
                        url   = str(row.get("url", "")).strip() if "url" in row.index else ""
                        results.append({
                            "title": title,
                            "brand": brand,
                            "price": int(row["price"]),
                            "score": "Under Budget",
                            "url":   url if url and url != "nan" else ""
                        })
                    self._send_json(results)

                elif mode == "above":
                    filtered = base[base["price"] >= price_val]
                    filtered = filtered.sort_values("price", ascending=True).head(100)

                    results = []
                    for _, row in filtered.iterrows():
                        title = str(row["model"]).encode("ascii", "ignore").decode("ascii")
                        brand = str(row["brand_name"]).encode("ascii", "ignore").decode("ascii")
                        url   = str(row.get("url", "")).strip() if "url" in row.index else ""
                        results.append({
                            "title": title,
                            "brand": brand,
                            "price": int(row["price"]),
                            "score": "Above Budget",
                            "url":   url if url and url != "nan" else ""
                        })
                    self._send_json(results)

            except Exception as e:
                err_msg = traceback.format_exc()
                log_path = os.path.join(BASE_DIR, "error.log")
                with open(log_path, "a", encoding="utf-8") as f:
                    f.write(err_msg + "\n")
                self._send_json({"error": str(e)}, 500)

        elif path == "/search_under_budget":
            # ── Under-Budget: ?budget=30000[&top=10] ──────────────────────
            raw_budget = params.get("budget", ["0"])[0].strip()
            raw_top    = params.get("top",    ["10"])[0].strip()
            try:
                budget_val = float(raw_budget)
                top_n      = int(raw_top)
            except ValueError:
                self._send_json({"error": "'budget' must be a number"}, 400)
                return

            if budget_val <= 0:
                self._send_json({"error": "budget must be > 0"}, 400)
                return

            top_n = max(1, min(top_n, 50))  # clamp between 1 and 50

            try:
                # search_laptops_under_budget returns a DataFrame
                result_df = search_laptops_under_budget(budget_val, df, top_n=top_n)

                results = []
                for _, row in result_df.iterrows():
                    title = str(row["Laptop Name"]).encode("ascii", "ignore").decode("ascii").strip()
                    brand = str(row["Brand"]).encode("ascii", "ignore").decode("ascii").strip()
                    url   = str(row["URL"]).strip()
                    store = str(row["Store"]).strip()
                    results.append({
                        "title": title,
                        "brand": brand or "Unknown",
                        "price": int(row["Price (EGP)"]),
                        "store": store,
                        "url":   url if url and url.lower() != "nan" else "",
                        "score": "Budget Match"
                    })
                self._send_json(results)
            except Exception as e:
                err_msg = traceback.format_exc()
                log_path = os.path.join(BASE_DIR, "error.log")
                with open(log_path, "a", encoding="utf-8") as f:
                    f.write(err_msg + "\n")
                self._send_json({"error": str(e)}, 500)

        else:
            self._send_json({"error": "Not found"}, 404)

    def log_message(self, format, *args):
        """Override to avoid encoding issues on Windows."""
        try:
            sys.stderr.write("%s - - %s\n" % (self.client_address[0], format % args))
        except Exception:
            pass


def run_server(host="127.0.0.1", port=5000):
    # استخدام ThreadingHTTPServer لمنع السيرفر من التهنيج مع الطلبات المتزامنة
    server = ThreadingHTTPServer((host, port), SearchHandler)
    print("")
    print(">>> Laptop Search Engine running on http://%s:%d" % (host, port))
    print("    Open index.html in your browser to search!")
    print("    Press Ctrl+C to stop.")
    print("")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        server.server_close()


if __name__ == "__main__":
    run_server()
