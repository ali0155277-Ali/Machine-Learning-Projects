# -*- coding: utf-8 -*-
"""
price_search.py — Laptop Price-Range Search Module
===================================================
Loads all available laptop CSV datasets, cleans and unifies the price column,
and exposes search_laptops_by_price(min_price, max_price, df) for use by the
HTTP server (app.py) or interactively from a notebook/REPL.

Supported CSV files
-------------------
  Combined_Laptops_Data.csv   — master combined set  (brand_name / model / price / URL)
  IR_Laptops_Data.csv         — IR aggregated set    (Brand / Description / Price)
  project_Laptops_Data.csv    — project combined     (brand_name / model / price / brand / Model / Price)
  IR_DATA.csv                 — primary IR data      (brand_name / model / price)
  IR_DATA (2).csv             — EGP string prices    (brand_name / model / price)
  IR_DATA (3).csv             — EGP string prices    (brand_name / model / price)
  IR_DATA (5).csv             — alt column names     (brand / Model / Price)
  jumia_laptops.csv           — Jumia scrape + URLs  (Brand / Description / Price / URL)
  laptops_cleaned.csv         — cleaned numeric      (brand_name / model / price)
  2b_laptops.csv              — 2B store + URLs       (Brand / Description / Price / URL)
  amazon_laptop_data.csv      — Amazon scrape        (product_title / product_brand / price*)
"""

import os
import re
import pandas as pd

# ---------------------------------------------------------------------------
# 1.  Price Cleaning Utility
# ---------------------------------------------------------------------------

def clean_price(val) -> float:
    """
    Convert any price representation to a plain float.

    Handles:
        39990          →  39990.0
        39990.0        →  39990.0
        'EGP 53,999.00'→  53999.0
        'EGP\xa055,899'→  55899.0
        '$1,299.99'    →  1299.99
        ''  / NaN      →  0.0
    """
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return 0.0

    s = str(val).strip()

    # Remove all Unicode non-breaking spaces and control chars
    s = re.sub(r'[\u00a0\u200b\u202f\ufeff]', '', s)

    # Remove known currency labels (EGP, USD, $, £, €, ₹, ¥, etc.)
    s = re.sub(r'(?i)(egp|usd|gbp|eur|inr|jpy|cny|sar|aed)', '', s)
    s = re.sub(r'[£€₹¥$₩₦]', '', s)

    # Remove commas used as thousands separators
    s = s.replace(',', '').strip()

    try:
        return float(s)
    except ValueError:
        return 0.0


# ---------------------------------------------------------------------------
# 2.  Per-source CSV Loader
# ---------------------------------------------------------------------------

def _load_one(path: str,
              brand_col: str,
              model_col: str,
              price_col: str,
              url_col: str | None = None) -> pd.DataFrame:
    """
    Load a single CSV file and normalise its columns to:
        brand_name | model | price (float) | url

    Parameters
    ----------
    path       : absolute path to the CSV file
    brand_col  : column name for the laptop brand
    model_col  : column name for the laptop name / description
    price_col  : column name for the price
    url_col    : optional column name for a product URL
    """
    if not os.path.exists(path):
        print(f"  [SKIP] File not found: {os.path.basename(path)}")
        return pd.DataFrame(columns=['brand_name', 'model', 'price', 'url'])

    # Try UTF-8 first, fall back to latin-1 for Windows-encoded files
    for enc in ('utf-8', 'utf-8-sig', 'latin-1'):
        try:
            raw = pd.read_csv(path, encoding=enc, on_bad_lines='skip')
            break
        except Exception:
            raw = None

    if raw is None or raw.empty:
        print(f"  [SKIP] Could not read: {os.path.basename(path)}")
        return pd.DataFrame(columns=['brand_name', 'model', 'price', 'url'])

    out = pd.DataFrame()

    # Brand
    out['brand_name'] = (
        raw[brand_col].fillna('Unknown').astype(str).str.strip()
        if brand_col in raw.columns else 'Unknown'
    )

    # Model / laptop name
    out['model'] = (
        raw[model_col].fillna('').astype(str).str.strip()
        if model_col in raw.columns else ''
    )

    # Price — apply clean_price to every cell
    out['price'] = (
        raw[price_col].apply(clean_price)
        if price_col in raw.columns else 0.0
    )

    # Optional URL
    out['url'] = (
        raw[url_col].fillna('').astype(str).str.strip()
        if (url_col and url_col in raw.columns) else ''
    )

    return out


# ---------------------------------------------------------------------------
# 3.  Master Dataset Builder
# ---------------------------------------------------------------------------

# Each entry: (filename, brand_col, model_col, price_col, url_col)
_CSV_SOURCES = [
    # ── Primary / aggregated datasets (load first for dedup priority) ──────
    ('Combined_Laptops_Data.csv',  'brand_name', 'model',         'price', 'URL'),
    ('laptops_cleaned.csv',        'brand_name', 'model',         'price', None),
    ('project_Laptops_Data.csv',   'brand_name', 'model',         'price', 'URL'),

    # ── IR-specific datasets ─────────────────────────────────────────────
    ('IR_DATA.csv',                'brand_name', 'model',         'price', None),
    ('IR_DATA (2).csv',            'brand_name', 'model',         'price', None),
    ('IR_DATA (3).csv',            'brand_name', 'model',         'price', None),
    ('IR_DATA (5).csv',            'brand',      'Model',         'Price', None),
    ('IR_Laptops_Data.csv',        'Brand',      'Description',   'Price', 'URL'),

    # ── Store-scraped datasets ────────────────────────────────────────────
    ('jumia_laptops.csv',          'Brand',      'Description',   'Price', 'URL'),
    ('2b_laptops.csv',             'Brand',      'Description',   'Price', 'URL'),
]


def build_dataset(base_dir: str) -> pd.DataFrame:
    """
    Load, clean, merge, and deduplicate all laptop CSV sources.

    Returns a unified DataFrame with columns:
        brand_name | model | price (float) | url

    Rows with price == 0 or empty model name are kept in the master df
    but flagged — callers can filter as needed.
    """
    frames = []

    for fname, bc, mc, pc, uc in _CSV_SOURCES:
        fpath = os.path.join(base_dir, fname)
        chunk = _load_one(fpath, bc, mc, pc, uc)

        # Drop rows with no meaningful model name
        chunk = chunk[chunk['model'].str.strip().str.len() > 3]
        frames.append(chunk)
        print(f"  [OK] {len(chunk):>6} rows  ← {fname}")

    master = pd.concat(frames, ignore_index=True)

    # Deduplicate on exact model string (case-insensitive)
    master['_model_lower'] = master['model'].str.lower().str.strip()
    master.drop_duplicates(subset=['_model_lower'], keep='first', inplace=True)
    master.drop(columns=['_model_lower'], inplace=True)
    master.reset_index(drop=True, inplace=True)

    valid_prices = master[master['price'] > 0]['price']
    print(f"\n  ✓ Combined: {len(master):,} unique laptops")
    if not valid_prices.empty:
        print(f"  ✓ Price range: {valid_prices.min():,.0f} – {valid_prices.max():,.0f}")

    return master


# ---------------------------------------------------------------------------
# 4.  Core Search Function
# ---------------------------------------------------------------------------

def search_laptops_by_price(
    min_price: float,
    max_price: float,
    df: pd.DataFrame,
    max_results: int = 100
) -> list[dict]:
    """
    Filter laptops whose price falls within [min_price, max_price].

    Parameters
    ----------
    min_price   : minimum price (inclusive)
    max_price   : maximum price (inclusive)
    df          : cleaned master DataFrame from build_dataset()
    max_results : cap on returned results (default 100)

    Returns
    -------
    List of dicts — each dict has keys:
        title  | brand | price (int) | url | score
    Sorted by price ascending.
    """
    if min_price < 0 or max_price < 0:
        raise ValueError("Prices must be non-negative.")
    if min_price > max_price:
        raise ValueError("min_price must be ≤ max_price.")

    # Filter: price must be > 0 and within range
    mask = (df['price'] > 0) & (df['price'] >= min_price) & (df['price'] <= max_price)
    filtered = (
        df[mask]
        .sort_values('price', ascending=True)
        .head(max_results)
    )

    results = []
    for _, row in filtered.iterrows():
        # Encode to ASCII to avoid JSON serialisation issues
        title = str(row['model']).encode('ascii', 'ignore').decode('ascii').strip()
        brand = str(row['brand_name']).encode('ascii', 'ignore').decode('ascii').strip()
        url   = str(row.get('url', '')).strip()

        results.append({
            'title': title,
            'brand': brand or 'Unknown',
            'price': int(row['price']),
            'url':   url if url and url.lower() != 'nan' else '',
            'score': 'Price Match'
        })

    return results


# ---------------------------------------------------------------------------
# 5.  Quick self-test (run: python price_search.py)
# ---------------------------------------------------------------------------

if __name__ == '__main__':
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    print("Loading datasets...\n")
    master_df = build_dataset(BASE_DIR)

    # Example: laptops between 20,000 and 40,000 EGP
    print("\n--- Example search: 20000 – 40000 EGP ---")
    hits = search_laptops_by_price(20_000, 40_000, master_df, max_results=10)
    for i, h in enumerate(hits, 1):
        print(f"  {i:>2}. [{h['price']:>7,}]  {h['brand'][:12]:<12}  {h['title'][:60]}")

    print(f"\nTotal results: {len(hits)}")
