// // ──────────────────────────────────────────────
// // Laptop Search Engine — Frontend Script
// // Connects to Flask backend at http://127.0.0.1:5000
// // ──────────────────────────────────────────────

// const API_BASE = "http://127.0.0.1:5000";

// // DOM Elements
// const searchInput = document.getElementById("searchInput");
// const searchButton = document.getElementById("searchButton");
// const resultsGrid = document.getElementById("resultsGrid");

// // ──────────────────────────────────────────────
// // Event Listeners
// // ──────────────────────────────────────────────

// // Search on Enter key
// searchInput.addEventListener("keypress", function (e) {
//     if (e.key === "Enter") {
//         performSearch();
//     }
// });

// // Search on button click
// searchButton.addEventListener("click", function () {
//     performSearch();
// });

// // Quick-tag pills
// document.querySelectorAll(".quick-tag").forEach(tag => {
//     tag.addEventListener("click", function () {
//         searchInput.value = this.dataset.q;
//         performSearch();
//     });
// });

// // ──────────────────────────────────────────────
// // Skeleton Loader (loading animation)
// // ──────────────────────────────────────────────

// function showSkeletons(count = 5) {
//     resultsGrid.innerHTML = "";
//     for (let i = 0; i < count; i++) {
//         const skeleton = document.createElement("div");
//         skeleton.className = "course-card skeleton";
//         skeleton.innerHTML = `
//             <div class="card-content">
//                 <div class="card-header">
//                     <div class="tags">
//                         <div class="skeleton-tag"></div>
//                         <div class="skeleton-tag"></div>
//                     </div>
//                 </div>
//                 <div class="skeleton-title"></div>
//                 <div class="skeleton-desc"></div>
//                 <div class="skeleton-desc short"></div>
//             </div>
//             <div class="card-score">
//                 <div class="skeleton-score-box"></div>
//             </div>
//         `;
//         resultsGrid.appendChild(skeleton);
//     }
// }

// // ──────────────────────────────────────────────
// // Build a result card
// // ──────────────────────────────────────────────

// function createResultCard(laptop, index) {
//     const card = document.createElement("div");
//     card.className = "course-card";
//     card.style.animationDelay = `${index * 0.08}s`;

//     // Format the price with commas
//     const formattedPrice = Number(laptop.price).toLocaleString();

//     card.innerHTML = `
//         <div class="card-content">
//             <div class="card-header">
//                 <div class="tags">
//                     <span class="tag tag-brand">${laptop.brand}</span>
//                     <span class="tag tag-price">₹${formattedPrice}</span>
//                 </div>
//             </div>
//             <h3 class="course-title">${laptop.title}</h3>
//             <p class="course-desc">Explore the ${laptop.title}. A premium laptop from ${laptop.brand} available at ₹${formattedPrice}, engineered for peak performance and reliability.</p>
//             <div class="card-footer">
//                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
//                     <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
//                     <circle cx="12" cy="7" r="4"/>
//                 </svg>
//                 <span>${laptop.brand}</span>
//                 <span style="margin: 0 0.4rem;">•</span>
//                 <span>Laptop</span>
//             </div>
//         </div>
//         <div class="card-score">
//             <span class="match-score">${laptop.score} Match</span>
//         </div>
//     `;

//     return card;
// }

// // ──────────────────────────────────────────────
// // Main Search Function
// // ──────────────────────────────────────────────

// async function performSearch() {
//     const query = searchInput.value.trim();

//     if (query === "") {
//         showMessage("Please enter a search query first!", "info");
//         return;
//     }

//     // Show loading skeletons
//     showSkeletons(5);

//     try {
//         const response = await fetch(
//             `${API_BASE}/search?q=${encodeURIComponent(query)}`
//         );

//         if (!response.ok) {
//             throw new Error(`Server responded with status ${response.status}`);
//         }

//         const data = await response.json();

//         // Clear the loading skeletons
//         resultsGrid.innerHTML = "";

//         if (data.length === 0) {
//             showMessage(
//                 `No laptops found matching "<strong>${query}</strong>". Try a different search term.`,
//                 "empty"
//             );
//             return;
//         }

//         // Show result count
//         const countBadge = document.createElement("div");
//         countBadge.className = "results-count";
//         countBadge.textContent = `Found ${data.length} result${data.length > 1 ? "s" : ""}`;
//         resultsGrid.appendChild(countBadge);

//         // Render each laptop card with staggered animation
//         data.forEach((laptop, index) => {
//             const card = createResultCard(laptop, index);
//             resultsGrid.appendChild(card);
//         });

//     } catch (error) {
//         console.error("Search error:", error);
//         showMessage(
//             `<strong>Connection Error:</strong> Could not reach the search server.<br>
//              Make sure the Flask backend is running:<br>
//              <code>python app.py</code>`,
//             "error"
//         );
//     }
// }

// // ──────────────────────────────────────────────
// // Status Messages
// // ──────────────────────────────────────────────

// function showMessage(html, type = "info") {
//     resultsGrid.innerHTML = "";

//     const colors = {
//         info: { bg: "rgba(88, 166, 255, 0.08)", border: "#58a6ff", text: "#58a6ff" },
//         empty: { bg: "rgba(201, 209, 217, 0.06)", border: "#30363d", text: "#8b949e" },
//         error: { bg: "rgba(248, 81, 73, 0.08)", border: "#f85149", text: "#f85149" }
//     };
//     const c = colors[type] || colors.info;

//     const msg = document.createElement("div");
//     msg.className = "status-message";
//     msg.style.cssText = `
//         text-align: center;
//         padding: 2rem;
//         border-radius: 12px;
//         background: ${c.bg};
//         border: 1px solid ${c.border};
//         color: ${c.text};
//         font-size: 0.95rem;
//         line-height: 1.7;
//         margin-top: 1rem;
//     `;
//     msg.innerHTML = html;
//     resultsGrid.appendChild(msg);
// }
// // -------------------------------------
// // Voice Search + Normal Search
// // -------------------------------------

// const micBtn = document.getElementById("micBtn");
// const searchInput = document.getElementById("searchInput");
// const resultsContainer = document.getElementById("results");

// // دعم المتصفحات
// const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// let recognition;

// if (SpeechRecognition) {
//     recognition = new SpeechRecognition();

//     recognition.lang = "en-US"; // أو "ar-EG"
//     recognition.continuous = false;
//     recognition.interimResults = false;

//     // لما تضغطي على المايك
//     micBtn.addEventListener("click", () => {
//         recognition.start();
//         micBtn.innerText = "🎙 Listening...";
//     });

//     // لما يخلص تسجيل الصوت
//     recognition.onresult = function (event) {
//         const text = event.results[0][0].transcript;

//         console.log("Voice Input:", text);

//         // نحط الكلام في input
//         searchInput.value = text;

//         // نشغل السيرش
//         doSearch(text);

//         micBtn.innerText = "🎤";
//     };

//     // لو حصل error
//     recognition.onerror = function (event) {
//         console.error("Speech Error:", event.error);
//         micBtn.innerText = "🎤";
//     };

//     recognition.onend = function () {
//         micBtn.innerText = "🎤";
//     };

// } else {
//     console.warn("Speech Recognition not supported");
//     micBtn.style.display = "none";
// }


// // -------------------------------------
// // Normal Search Function (زي ما عندك)
// // -------------------------------------
// function doSearch(query) {
//     if (!query.trim()) return;

//     fetch(`http://127.0.0.1:5000/search?q=${encodeURIComponent(query)}`)
//         .then(res => res.json())
//         .then(data => {
//             displayResults(data);
//         })
//         .catch(err => {
//             console.error("Search Error:", err);
//         });
// }


// // -------------------------------------
// // عرض النتائج
// // -------------------------------------
// function displayResults(results) {
//     resultsContainer.innerHTML = "";

//     if (!results.length) {
//         resultsContainer.innerHTML = "<p>No results found</p>";
//         return;
//     }

//     results.forEach(item => {
//         const div = document.createElement("div");
//         div.className = "result-card";

//         div.innerHTML = `
//             <h3>${item.title}</h3>
//             <p>Brand: ${item.brand}</p>
//             <p>Price: ${item.price} EGP</p>
//             <p>Score: ${item.score}</p>
//         `;

//         resultsContainer.appendChild(div);
//     });
// }


// // -------------------------------------
// // Enter key search (اختياري)
// // -------------------------------------
// searchInput.addEventListener("keypress", function (e) {
//     if (e.key === "Enter") {
//         doSearch(searchInput.value);
//     }
// });
const API_BASE = "http://127.0.0.1:5000";

// DOM Elements
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const resultsGrid = document.getElementById("resultsGrid");
const micBtn = document.getElementById("micBtn");

// ──────────────────────────────────────────────
// Event Listeners
// ──────────────────────────────────────────────

// Search on Enter key
searchInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
        handleTypedSearch();
    }
});

// Search on button click
searchButton.addEventListener("click", handleTypedSearch);

// Quick tags — price examples + brand
document.querySelectorAll(".quick-tag").forEach(tag => {
    tag.addEventListener("click", function () {
        searchInput.value = this.dataset.q;
        handleTypedSearch();
    });
});

// ──────────────────────────────────────────────
// handleTypedSearch
// Decides: is this a price query or a brand/name query?
// ──────────────────────────────────────────────
function handleTypedSearch() {
    const raw = searchInput.value.trim();
    if (!raw) return;

    // Try to parse it as a price query first
    const priceQuery = parsePriceQuery(raw);
    if (priceQuery) {
        performSearch(priceQuery);   // price-filtered mode
    } else {
        performSearch(null);         // normal TF-IDF name/brand search
    }
}

// ──────────────────────────────────────────────
// Skeleton Loader
// ──────────────────────────────────────────────
function showSkeletons(count = 5) {
    resultsGrid.innerHTML = "";

    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement("div");
        skeleton.className = "course-card skeleton";

        skeleton.innerHTML = `
            <div class="card-content">
                <div class="skeleton-title"></div>
                <div class="skeleton-desc"></div>
                <div class="skeleton-desc short"></div>
            </div>
            <div class="card-score">
                <div class="skeleton-score-box"></div>
            </div>
        `;

        resultsGrid.appendChild(skeleton);
    }
}

// ──────────────────────────────────────────────
// Create Result Card
// ──────────────────────────────────────────────
function createResultCard(laptop, index) {
    const card = document.createElement("div");
    card.className = "course-card";
    card.style.animationDelay = `${index * 0.08}s`;

    const formattedPrice = Number(laptop.price || 0).toLocaleString();

    // Determine score badge color based on match tier
    const score = laptop.score || "";
    let scoreBadgeStyle = "";
    let scoreIcon = "";
    if (score === "Exact Match") {
        scoreBadgeStyle = "background:rgba(0,230,118,0.15); color:#00e676; border:1px solid rgba(0,230,118,0.3);";
        scoreIcon = "🎯";
    } else if (score === "Similar Price") {
        scoreBadgeStyle = "background:rgba(100,181,246,0.15); color:#64b5f6; border:1px solid rgba(100,181,246,0.3);";
        scoreIcon = "📊";
    } else if (score === "Under Budget") {
        scoreBadgeStyle = "background:rgba(255,183,77,0.15); color:#ffb74d; border:1px solid rgba(255,183,77,0.3);";
        scoreIcon = "💰";
    } else if (score === "Above Budget") {
        scoreBadgeStyle = "background:rgba(239,83,80,0.15); color:#ef5350; border:1px solid rgba(239,83,80,0.3);";
        scoreIcon = "📈";
    } else if (score === "Budget Match") {
        scoreBadgeStyle = "background:rgba(171,71,188,0.15); color:#ab47bc; border:1px solid rgba(171,71,188,0.3);";
        scoreIcon = "💎";
    } else {
        scoreBadgeStyle = "";
        scoreIcon = "⚡";
    }

    card.innerHTML = `
        <div class="card-content">
            <div class="tags">
                <span class="tag tag-brand">${laptop.brand || "Unknown"}</span>
                <span class="tag tag-price">${formattedPrice} EGP</span>
            </div>

            <h3 class="course-title">${laptop.brand || "Laptop"} ${laptop.title ? laptop.title.split('-')[0] : ""}</h3>

            <div class="course-desc">
                <strong style="color: #64b5f6;">Specifications:</strong> 
                <p style="margin-top: 5px; font-size: 0.9rem; line-height: 1.5;">${laptop.title || "Standard configuration"}</p>
            </div>

            <div class="card-footer" style="margin-top: 15px;">
                <span>💻 Laptop Category</span>
                ${laptop.store ? `<span style="margin:0 0.4rem;">•</span><span>🏪 ${laptop.store}</span>` : ""}
            </div>

            ${laptop.url
            ? `<a href="${laptop.url}" target="_blank" style="color:#00c8ff; font-size:0.85rem;">
                        🔗 View Product
                      </a>`
            : ""
        }
        </div>

        <div class="card-score">
            <span class="match-score" style="${scoreBadgeStyle} padding:4px 10px; border-radius:8px; font-size:0.82rem;">
                ${scoreIcon} ${score || "Match"}
            </span>
        </div>
    `;

    return card;
}

// ──────────────────────────────────────────────
// Create Main Spec Card
// ──────────────────────────────────────────────
function createMainSpecCard(laptop) {
    const card = document.createElement("div");
    card.className = "course-card";
    card.style.cssText = `
        width: 100%; 
        grid-column: 1 / -1; 
        border: 2px solid #64b5f6; 
        background: rgba(100, 181, 246, 0.05);
        box-shadow: 0 8px 32px rgba(100, 181, 246, 0.1);
        margin-bottom: 1.5rem;
        animation-delay: 0s;
    `;

    const formattedPrice = Number(laptop.price || 0).toLocaleString();

    card.innerHTML = `
        <div class="card-content" style="padding: 1rem;">
            <div class="tags" style="margin-bottom: 1rem;">
                <span class="tag tag-brand" style="font-size: 1rem; padding: 4px 12px; background: rgba(100, 181, 246, 0.2); border-color: #64b5f6; color: #fff;">⭐ Featured Description & Specs</span>
                <span class="tag tag-brand">${laptop.brand || "Unknown"}</span>
                <span class="tag tag-price">${formattedPrice} EGP</span>
            </div>

            <h2 style="font-size: 1.6rem; margin-bottom: 1rem; color: #fff;">${laptop.brand || "Laptop"} ${laptop.title ? laptop.title.split('-')[0] : ""}</h2>

            <div class="course-desc" style="font-size: 1rem; padding: 1.2rem; background: rgba(0,0,0,0.3); border-radius: 12px; border: 1px solid rgba(255,255,255,0.08);">
                <strong style="color: #64b5f6; font-size: 1.1rem; display: block; margin-bottom: 8px;">📋 Full Specifications:</strong> 
                <p style="margin-top: 5px; font-size: 1rem; line-height: 1.6; color: #e0e0e0;">${laptop.title || "Standard configuration"}</p>
            </div>

            <div class="card-footer" style="margin-top: 15px;">
                <span>🎯 Exact Price Match</span>
                ${laptop.store ? `<span style="margin:0 0.4rem;">•</span><span>🏪 ${laptop.store}</span>` : ""}
            </div>

            ${laptop.url
            ? `<a href="${laptop.url}" target="_blank" style="display: inline-block; margin-top: 15px; color:#00c8ff; font-size:0.95rem; font-weight: bold;">
                        🔗 View Product Deal
                      </a>`
            : ""
        }
        </div>
    `;

    return card;
}

// ──────────────────────────────────────────────
// Price Query Parser
// Returns one of:
//   { mode: 'range', min, max }           ← "20000-40000"
//   { mode: 'under'|'above', value }       ← "under 50000" / "above 30000"
//   { mode: 'exact', value }               ← bare number "39990"
//   null                                   ← non-numeric text
// ──────────────────────────────────────────────
function parsePriceQuery(transcript) {
    const text = transcript.toLowerCase().trim();

    // ── 1. Range: "20000-40000" or "20000 to 40000" or "20000 ~ 40000" ──
    const rangeMatch = text.match(/(\d+[\d,]*)\s*(?:-|to|~|and)\s*(\d+[\d,]*)/);
    if (rangeMatch) {
        const mn = parseFloat(rangeMatch[1].replace(/,/g, ''));
        const mx = parseFloat(rangeMatch[2].replace(/,/g, ''));
        if (!isNaN(mn) && !isNaN(mx)) {
            return { mode: 'range', min: Math.min(mn, mx), max: Math.max(mn, mx) };
        }
    }

    // ── 2. Single number with keyword ──
    const numberMatch = text.match(/(\d+[\d,]*)/);
    if (!numberMatch) return null;
    const value = parseFloat(numberMatch[1].replace(/,/g, ''));

    if (/\b(under|less than|below|cheaper than|at most|up to|max|maximum)\b/.test(text)) {
        return { mode: 'under', value };
    }
    if (/\b(above|more than|over|greater than|at least|starting from|min|minimum)\b/.test(text)) {
        return { mode: 'above', value };
    }

    // ── 3. Bare number → treat as exact price ──
    return { mode: 'exact', value };
}

// ──────────────────────────────────────────────
// MAIN SEARCH FUNCTION
// Accepts an optional priceQuery object:
//   { mode: 'exact'|'under'|'above', value: number }
// When priceQuery is provided, filters results by price.
// Otherwise falls back to a normal name/text search.
// ──────────────────────────────────────────────
async function performSearch(priceQuery = null) {
    const query = searchInput.value.trim();
    if (!query && !priceQuery) return;

    showSkeletons(5);

    try {
        let data;

        if (priceQuery) {
            let url;
            let label;

            if (priceQuery.mode === 'range') {
                // ── Range mode: use /search_by_price_range ──
                url = `${API_BASE}/search_by_price_range?min=${priceQuery.min}&max=${priceQuery.max}`;
                label = `Price ${priceQuery.min.toLocaleString()} – ${priceQuery.max.toLocaleString()} EGP`;
            } else {
                // ── under / above / exact: use /search_by_price ──
                url = `${API_BASE}/search_by_price?mode=${priceQuery.mode}&value=${priceQuery.value}`;
                if (priceQuery.mode === 'under') {
                    label = `Budget ≤ ${priceQuery.value.toLocaleString()} EGP`;
                } else if (priceQuery.mode === 'above') {
                    label = `Price ≥ ${priceQuery.value.toLocaleString()} EGP`;
                } else {
                    label = `Smart Search: ${priceQuery.value.toLocaleString()} EGP`;
                }
            }

            const res = await fetch(url);
            if (res.ok) {
                data = await res.json();
            } else {
                // Fallback: broad search then client-side filter
                const fallback = await fetch(`${API_BASE}/search?q=laptop`);
                const all = await fallback.json();
                data = all.filter(item => {
                    const p = parseFloat(item.price);
                    if (isNaN(p)) return false;
                    if (priceQuery.mode === 'range')  return p >= priceQuery.min && p <= priceQuery.max;
                    if (priceQuery.mode === 'under')  return p <= priceQuery.value;
                    if (priceQuery.mode === 'above')  return p >= priceQuery.value;
                    if (priceQuery.mode === 'exact')  return p === priceQuery.value;
                    return false;
                });
            }

            resultsGrid.innerHTML = '';
            if (!data || data.length === 0) {
                showSearchMessage(`No laptops found — ${label}.`, 'empty');
                return;
            }
            const count = document.createElement('div');
            count.className = 'results-count';
            count.textContent = `Found ${data.length} laptop${data.length !== 1 ? 's' : ''} · ${label}`;
            resultsGrid.appendChild(count);

        } else {
            // ── Name / Brand: normal TF-IDF search ──
            const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
            if (!res.ok) throw new Error(`Server error: ${res.status}`);
            data = await res.json();

            resultsGrid.innerHTML = '';
            if (!data || data.length === 0) {
                showSearchMessage(`No results for "${query}". Try a different term.`, 'empty');
                return;
            }
            const count = document.createElement('div');
            count.className = 'results-count';
            count.textContent = `Found ${data.length} result${data.length !== 1 ? 's' : ''} for "${query}"`;
            resultsGrid.appendChild(count);
        }

        if (priceQuery && priceQuery.mode === 'exact' && data.length > 0) {
            // First item is the main description
            const mainItem = data[0];
            resultsGrid.appendChild(createMainSpecCard(mainItem));
            
            // Show separator for the rest
            if (data.length > 1) {
                const separator = document.createElement('h3');
                separator.textContent = "10 Laptops at the Same Price";
                separator.style.cssText = "width: 100%; color: #fff; text-align: center; margin: 1.5rem 0 1rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.5rem; grid-column: 1 / -1;";
                resultsGrid.appendChild(separator);
                
                data.slice(1).forEach((item, index) => {
                    resultsGrid.appendChild(createResultCard({
                        title: item.title,
                        brand: item.brand,
                        price: item.price,
                        score: item.score,
                        url:   item.url,
                        store: item.store || ""
                    }, index + 1));
                });
            }
        } else {
            data.forEach((item, index) => {
                resultsGrid.appendChild(createResultCard({
                    title: item.title,
                    brand: item.brand,
                    price: item.price,
                    score: item.score,
                    url:   item.url,
                    store: item.store || ""
                }, index));
            });
        }

    } catch (error) {
        console.error('Search error:', error);
        showSearchMessage('⚠️ Connection Error: Could not reach the search server. Make sure app.py is running.', 'error');
    }
}



// ──────────────────────────────────────────────
// Inline status/message helper
// ──────────────────────────────────────────────
function showSearchMessage(text, type = "info") {
    resultsGrid.innerHTML = "";
    const palette = {
        info:  { bg: "rgba(88,166,255,0.08)",  border: "#58a6ff", color: "#58a6ff" },
        empty: { bg: "rgba(201,209,217,0.06)", border: "#30363d", color: "#8b949e" },
        error: { bg: "rgba(248,81,73,0.08)",   border: "#f85149", color: "#f85149" },
    };
    const { bg, border, color } = palette[type] ?? palette.info;
    const msg = document.createElement("div");
    msg.style.cssText = `
        text-align:center; padding:2rem; border-radius:12px;
        background:${bg}; border:1px solid ${border}; color:${color};
        font-size:0.95rem; line-height:1.7; margin-top:1rem;
    `;
    msg.textContent = text;
    resultsGrid.appendChild(msg);
}

// ──────────────────────────────────────────────
// Voice Search — Price Mode
// Captures speech, extracts a price, and filters
// products by that price instead of by name.
// ──────────────────────────────────────────────
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    micBtn.addEventListener("click", () => {
        recognition.start();
        micBtn.classList.add("listening");

        const originalPlaceholder = searchInput.placeholder;
        // ── UI Feedback: let the user know we're in price mode ──
        searchInput.placeholder = "Searching by price...";

        recognition.onresult = function (event) {
            const transcript = event.results[0][0].transcript;
            console.log("Voice Input:", transcript);

            // ── Parse the price from the spoken phrase ──────────
            const priceQuery = parsePriceQuery(transcript);

            if (!priceQuery) {
                // No number detected → show error, restore UI
                searchInput.value = "";
                searchInput.placeholder = originalPlaceholder;
                micBtn.classList.remove("listening");
                showSearchMessage(
                    "⚠️ Please say a valid price — e.g. \"500\", \"under 1000\", or \"above 300\".",
                    "error"
                );
                return;
            }

            // ── Populate input with a human-readable description ─
            const modeLabel = { exact: "", under: "under ", above: "above " };
            searchInput.value = `${modeLabel[priceQuery.mode]}${priceQuery.value}`;

            // ── Trigger price-filtered search ───────────────────
            performSearch(priceQuery);
        };

        recognition.onerror = function (event) {
            console.error("Speech Error:", event.error);
            micBtn.classList.remove("listening");
            searchInput.placeholder = originalPlaceholder;
        };

        recognition.onend = function () {
            micBtn.classList.remove("listening");
            searchInput.placeholder = originalPlaceholder;
        };
    });

} else {
    console.warn("Speech Recognition not supported in this browser.");
    if (micBtn) micBtn.style.display = "none";
}
