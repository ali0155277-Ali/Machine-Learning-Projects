// ──────────────────────────────────────────────
// Laptop Search Engine — Frontend Script (index.html)
// Connects to backend at http://127.0.0.1:5000
// TF-IDF + Cosine Similarity Information Retrieval
// ──────────────────────────────────────────────

const API_BASE = "http://127.0.0.1:5000";

// DOM Elements
const searchInput  = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const resultsGrid  = document.getElementById("resultsGrid");
const micBtn       = document.getElementById("micBtn");

// ──────────────────────────────────────────────
// Event Listeners
// ──────────────────────────────────────────────

// Search on Enter key
searchInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
        performSearch();
    }
});

// Search on button click
searchButton.addEventListener("click", performSearch);

// Quick-tag pills
document.querySelectorAll(".quick-tag").forEach(tag => {
    tag.addEventListener("click", function () {
        searchInput.value = this.dataset.q;
        performSearch();
    });
});

// ──────────────────────────────────────────────
// Skeleton Loader (loading animation)
// ──────────────────────────────────────────────

function showSkeletons(count = 5) {
    resultsGrid.innerHTML = "";
    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement("div");
        skeleton.className = "course-card skeleton";
        skeleton.innerHTML = `
            <div class="card-content">
                <div class="card-header">
                    <div class="tags">
                        <div class="skeleton-tag"></div>
                        <div class="skeleton-tag"></div>
                    </div>
                </div>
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
// Build a result card
// ──────────────────────────────────────────────

function createResultCard(laptop, index) {
    const card = document.createElement("div");
    card.className = "course-card";
    card.style.animationDelay = `${index * 0.08}s`;

    const formattedPrice = Number(laptop.price || 0).toLocaleString();
    const score = laptop.score || "";
    const fullModel = laptop.title || "Laptop";

    // Score label — always "X% Match" for percentage scores
    const scoreLabel = score.includes("%") ? score + " Match" : (score || "Match");

    card.innerHTML = `
        <div class="card-content">
            <div class="card-header">
                <div class="tags">
                    <span class="tag tag-brand">${laptop.brand || "Unknown"}</span>
                    <span class="tag tag-price">${formattedPrice} EGP</span>
                </div>
            </div>
            <h3 class="course-title">${fullModel}</h3>
            <p class="course-desc">${fullModel}${laptop.url ? ` &nbsp;<a href="${laptop.url}" target="_blank" class="card-link">🔗 View</a>` : ""}</p>
            <div class="card-footer">
                <span class="footer-icon"></span>
                <span class="footer-label">Laptop</span>
            </div>
        </div>
        <div class="card-score">
            <span class="match-score">${scoreLabel}</span>
        </div>
    `;

    return card;
}

// ──────────────────────────────────────────────
// Main Search Function (TF-IDF)
// ──────────────────────────────────────────────

async function performSearch() {
    const query = searchInput.value.trim();

    if (!query) {
        showMessage("Please enter a search query first!", "info");
        return;
    }

    // Save query for Analytics page state-awareness
    localStorage.setItem("lastLaptopSearch", query);

    showSkeletons(5);

    try {
        const response = await fetch(
            `${API_BASE}/search?q=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
            throw new Error(`Server responded with status ${response.status}`);
        }

        const data = await response.json();

        resultsGrid.innerHTML = "";

        if (!data || data.length === 0) {
            showMessage(
                `No laptops found matching "<strong>${query}</strong>". Try a different search term.`,
                "empty"
            );
            return;
        }

        // Show result count
        const countBadge = document.createElement("div");
        countBadge.className = "results-count";
        countBadge.textContent = `Found ${data.length} result${data.length > 1 ? "s" : ""} for "${query}"`;
        resultsGrid.appendChild(countBadge);

        // Render each laptop card with staggered animation
        data.forEach((laptop, index) => {
            const card = createResultCard(laptop, index);
            resultsGrid.appendChild(card);
        });

    } catch (error) {
        console.error("Search error:", error);
        showMessage(
            `<strong>Connection Error:</strong> Could not reach the search server.<br>
             Make sure the backend is running:<br>
             <code>python app.py</code>`,
            "error"
        );
    }
}

// ──────────────────────────────────────────────
// Status Messages
// ──────────────────────────────────────────────

function showMessage(html, type = "info") {
    resultsGrid.innerHTML = "";

    const colors = {
        info:  { bg: "rgba(88, 166, 255, 0.08)",  border: "#58a6ff", text: "#58a6ff" },
        empty: { bg: "rgba(201, 209, 217, 0.06)", border: "#30363d", text: "#8b949e" },
        error: { bg: "rgba(248, 81, 73, 0.08)",   border: "#f85149", text: "#f85149" }
    };
    const c = colors[type] || colors.info;

    const msg = document.createElement("div");
    msg.className = "status-message";
    msg.style.cssText = `
        text-align: center;
        padding: 2rem;
        border-radius: 12px;
        background: ${c.bg};
        border: 1px solid ${c.border};
        color: ${c.text};
        font-size: 0.95rem;
        line-height: 1.7;
        margin-top: 1rem;
    `;
    msg.innerHTML = html;
    resultsGrid.appendChild(msg);
}

// ──────────────────────────────────────────────
// Voice Search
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
        const orig = searchInput.placeholder;
        searchInput.placeholder = "Listening...";

        recognition.onresult = function (event) {
            const transcript = event.results[0][0].transcript;
            console.log("Voice Input:", transcript);
            searchInput.value = transcript;
            searchInput.placeholder = orig;
            micBtn.classList.remove("listening");
            performSearch();
        };

        recognition.onerror = function (event) {
            console.error("Speech Error:", event.error);
            micBtn.classList.remove("listening");
            searchInput.placeholder = orig;
        };

        recognition.onend = function () {
            micBtn.classList.remove("listening");
            searchInput.placeholder = orig;
        };
    });

} else {
    console.warn("Speech Recognition not supported in this browser.");
    if (micBtn) micBtn.style.display = "none";
}
