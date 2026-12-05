# -*- coding: utf-8 -*-
"""
budget_search.py — Under-Budget Laptop Search
==============================================
Implements search_laptops_under_budget(target_price, df) that returns the
10 best laptops whose price is <= target_price, sorted by price DESCENDING
(closest to the user's budget first — best value shown at the top).

Supported master datasets (tried in order; first found wins):
  1. Combined_Laptops_Data.csv   — recommended master set
  2. laptops_cleaned.csv         — fallback cleaned set

All 10 CSV sources are also merged for maximum coverage.

Usage
-----
  python budget_search.py               # runs a quick self-test
  python budget_search.py 30000         # search under 30 000 EGP
  python budget_search.py 50000 --top 5 # top-5 under 50 000
"""

import os
import re
import sys
import pandas as pd

# ─────────────────────────────────────────────────────────────
# 1.  Configuration — CSV sources with column mappings
# ─────────────────────────────────────────────────────────────

# (filename, brand_col, model_col, price_col, url_col, store_label)
_CSV_SOURCES = [
    # Primary / aggregated datasets (loaded first → dedup priority)
    ("Combined_Laptops_Data.csv",  "brand_name",    "model",        "price",  "URL",  "Combined"),
    ("laptops_cleaned.csv",        "brand_name",    "model",        "price",  None,   "Cleaned"),
    ("project_Laptops_Data.csv",   "brand_name",    "model",        "price",  "URL",  "Project"),

    # IR-specific datasets
    ("IR_DATA.csv",                "brand_name",    "model",        "price",  None,   "IR"),
    ("IR_DATA (3).csv",            "brand_name",    "model",        "price",  None,   "IR"),
    ("IR_DATA (5).csv",            "brand",         "Model",        "Price",  None,   "IR"),
    ("IR_Laptops_Data.csv",        "Brand",         "Description",  "Price",  "URL",  "IR"),

    # Store-scraped datasets
    ("jumia_laptops.csv",          "Brand",         "Description",  "Price",  "URL",  "Jumia"),
    ("2b_laptops.csv",             "Brand",         "Description",  "Price",  "URL",  "2B"),
    ("amazon_laptop_data.csv",     "product_brand", "product_title","price",  None,   "Amazon"),
]

# Output columns that will be shown / returned
_OUTPUT_COLUMNS = ["Laptop Name", "Brand", "Price (EGP)", "Store", "URL"]


# ─────────────────────────────────────────────────────────────
# 2.  Price Cleaning (handles EGP strings, $ symbols, commas)
# ─────────────────────────────────────────────────────────────

def _clean_price(val) -> float:
    """Convert any price representation to a plain float (0.0 on failure)."""
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return 0.0
    s = str(val).strip()
    # Remove non-breaking / zero-width spaces
    s = re.sub(r"[\u00a0\u200b\u202f\ufeff]", "", s)
    # Remove currency labels and symbols
    s = re.sub(r"(?i)(egp|usd|gbp|eur|inr|jpy|cny|sar|aed)", "", s)
    s = re.sub(r"[£€₹¥$₩₦]", "", s)
    # Remove thousands separators
    s = s.replace(",", "").strip()
    try:
        return float(s)
    except ValueError:
        return 0.0


# ─────────────────────────────────────────────────────────────
# 3.  Load & Merge All CSVs into a Unified DataFrame
# ─────────────────────────────────────────────────────────────

def load_dataset(base_dir: str = None) -> pd.DataFrame:
    """
    Load, clean, merge, and deduplicate all laptop CSV sources.

    Returns
    -------
    pd.DataFrame with columns:
        Laptop Name | Brand | Price (EGP) | Store | URL
    """
    if base_dir is None:
        try:
            base_dir = os.path.dirname(os.path.abspath(__file__))
        except NameError:
            base_dir = os.getcwd()

    frames = []

    for fname, brand_col, model_col, price_col, url_col, store_label in _CSV_SOURCES:
        fpath = os.path.join(base_dir, fname)
        if not os.path.exists(fpath):
            continue  # silently skip missing files

        # Try multiple encodings (Windows CSV files often use latin-1)
        raw = None
        for enc in ("utf-8", "utf-8-sig", "latin-1"):
            try:
                raw = pd.read_csv(fpath, encoding=enc, on_bad_lines="skip", low_memory=False)
                break
            except Exception:
                pass

        if raw is None or raw.empty:
            continue

        chunk = pd.DataFrame()

        # ── Laptop Name (model / description / product title)
        chunk["Laptop Name"] = (
            raw[model_col].fillna("").astype(str).str.strip()
            if model_col in raw.columns else ""
        )

        # ── Brand
        chunk["Brand"] = (
            raw[brand_col].fillna("Unknown").astype(str).str.strip()
            if brand_col in raw.columns else "Unknown"
        )

        # ── Price — cleaned to float
        chunk["Price (EGP)"] = (
            raw[price_col].apply(_clean_price)
            if price_col in raw.columns else 0.0
        )

        # ── Store label
        chunk["Store"] = store_label

        # ── URL (optional)
        chunk["URL"] = (
            raw[url_col].fillna("").astype(str).str.strip()
            if (url_col and url_col in raw.columns) else ""
        )

        # Drop rows with empty / too-short laptop names
        chunk = chunk[chunk["Laptop Name"].str.len() > 3]
        frames.append(chunk)

    if not frames:
        raise FileNotFoundError(
            "No CSV files found. Make sure the CSV files are in the same "
            f"directory as budget_search.py (looked in: {base_dir})"
        )

    master = pd.concat(frames, ignore_index=True)

    # Deduplicate on lowercase laptop name (keep first occurrence = highest-priority source)
    master["_key"] = master["Laptop Name"].str.lower().str.strip()
    master.drop_duplicates(subset=["_key"], keep="first", inplace=True)
    master.drop(columns=["_key"], inplace=True)
    master.reset_index(drop=True, inplace=True)

    return master


# ─────────────────────────────────────────────────────────────
# 4.  Core Search Function
# ─────────────────────────────────────────────────────────────

def search_laptops_under_budget(
    target_price: float,
    df: pd.DataFrame,
    top_n: int = 10
) -> pd.DataFrame:
    """
    Return the best laptops whose price is <= target_price.

    Parameters
    ----------
    target_price : float
        The user's maximum budget.
    df           : pd.DataFrame
        Either a budget_search-style df (columns: Laptop Name, Brand, Price (EGP), Store, URL)
        or a price_search-style df (columns: model, brand_name, price, url).
    top_n        : int
        Maximum number of results to return (default = 10).

    Returns
    -------
    pd.DataFrame with columns: Laptop Name, Brand, Price (EGP), Store, URL
    Sorted by Price (EGP) DESCENDING — highest-priced (closest to budget) first.
    Strictly limited to `top_n` rows.
    """
    if target_price <= 0:
        raise ValueError("target_price must be a positive number.")

    # ── Auto-detect column schema ──────────────────────────────
    if "Price (EGP)" in df.columns:
        # budget_search-style columns
        price_col = "Price (EGP)"
        name_col  = "Laptop Name"
        brand_col = "Brand"
        store_col = "Store"
        url_col   = "URL"
    elif "price" in df.columns:
        # price_search-style columns (from app.py's df)
        price_col = "price"
        name_col  = "model"
        brand_col = "brand_name"
        store_col = None  # not available in this schema
        url_col   = "url"
    else:
        raise ValueError("DataFrame must have a 'price' or 'Price (EGP)' column.")

    # Filter: valid price AND within budget
    mask = (df[price_col] > 0) & (df[price_col] <= target_price)
    filtered = df[mask].copy()

    # Sort DESCENDING — user sees the laptops closest to their budget first
    filtered.sort_values(price_col, ascending=False, inplace=True)

    # Strictly limit to exactly top_n rows
    result = filtered.head(top_n).copy()

    # Normalise to output column names
    out = pd.DataFrame()
    out["Laptop Name"] = result[name_col].values
    out["Brand"]       = result[brand_col].values
    out["Price (EGP)"] = result[price_col].values
    out["Store"]       = result[store_col].values if store_col and store_col in result.columns else ""
    out["URL"]         = result[url_col].values if url_col in result.columns else ""

    return out.reset_index(drop=True)


# ─────────────────────────────────────────────────────────────
# 5.  Pretty-Print Helper
# ─────────────────────────────────────────────────────────────

def print_results(results: pd.DataFrame, target_price: float) -> None:
    """Print search results to the console in a readable table format."""
    print(f"\n{'═' * 70}")
    print(f"  🔍  Laptops under {target_price:,.0f} EGP  —  Top {len(results)} results")
    print(f"{'═' * 70}")

    if results.empty:
        print("  ⚠️  No laptops found within this budget.")
        return

    for rank, (_, row) in enumerate(results.iterrows(), start=1):
        name  = str(row["Laptop Name"])[:55]
        brand = str(row["Brand"])[:12]
        price = int(row["Price (EGP)"])
        store = str(row["Store"])[:8]
        url   = str(row["URL"]).strip()

        print(f"  {rank:>2}. [{price:>8,} EGP]  {brand:<13} {name}")
        print(f"       Store: {store:<10}  {'🔗 ' + url if url and url != 'nan' else ''}")
        print()

    print(f"{'═' * 70}\n")


# ─────────────────────────────────────────────────────────────
# 6.  Self-Test / CLI Entry Point
# ─────────────────────────────────────────────────────────────

if __name__ == "__main__":
    # Parse CLI arguments: budget_search.py [target_price] [--top N]
    import argparse

    parser = argparse.ArgumentParser(
        description="Search for laptops under a given budget."
    )
    parser.add_argument(
        "target_price",
        nargs="?",
        type=float,
        default=30_000,
        help="Maximum budget in EGP (default: 30000)",
    )
    parser.add_argument(
        "--top",
        type=int,
        default=10,
        help="Number of results to return (default: 10)",
    )
    args = parser.parse_args()

    print("\n[INFO] Loading laptop datasets...")
    master_df = load_dataset()

    valid_prices = master_df[master_df["Price (EGP)"] > 0]["Price (EGP)"]
    print(f"[OK]  {len(master_df):,} unique laptops loaded")
    if not valid_prices.empty:
        print(f"[OK]  Price range: {valid_prices.min():,.0f} – {valid_prices.max():,.0f} EGP")

    # ── Run the search ──
    results = search_laptops_under_budget(args.target_price, master_df, top_n=args.top)
    print_results(results, args.target_price)

    # ── Also show as a pandas DataFrame ──
    pd.set_option("display.max_colwidth", 55)
    pd.set_option("display.width", 120)
    print(results.to_string(index=True))
    print()
