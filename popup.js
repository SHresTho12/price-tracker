document.addEventListener("DOMContentLoaded", function () {
  const categorySelect = document.getElementById("categorySelect");
  const customIdGroup = document.getElementById("customIdGroup");
  const customId = document.getElementById("customId");
  const fetchBtn = document.getElementById("fetchBtn");
  const clearBtn = document.getElementById("clearBtn");
  const loading = document.getElementById("loading");
  const error = document.getElementById("error");
  const stats = document.getElementById("stats");
  const productsContainer = document.getElementById("products");

  // Show/hide custom ID input
  categorySelect.addEventListener("change", function () {
    if (this.value === "custom") {
      customIdGroup.style.display = "block";
    } else {
      customIdGroup.style.display = "none";
    }
  });

  // Load saved data on popup open
  loadSavedData();

  fetchBtn.addEventListener("click", fetchPrices);
  clearBtn.addEventListener("click", clearData);

  async function fetchPrices() {
    const categoryId =
      categorySelect.value === "custom"
        ? customId.value.trim()
        : categorySelect.value;

    if (!categoryId) {
      showError("Please select a category or enter a custom category ID.");
      return;
    }

    setLoading(true);
    hideError();

    try {
      const response = await fetch(
        "https://www.shwapno.com/api/category/products",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
          body: JSON.stringify({ id: categoryId }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (!data.products || !Array.isArray(data.products)) {
        throw new Error("Invalid response format");
      }

      // Save data to storage
      const priceData = {
        categoryId: categoryId,
        products: data.products.map((product) => ({
          id: product.id,
          name: product.name,
          sku: product.sku,
          price: product.price.priceValue,
          priceText: product.price.price,
          unit: product.unit,
          deliveryInfo: product.deliveryInfo,
          inStock: product.allowAddToCart,
          imageUrl: product.picture?.largeDeviceUrl?.imageUrl || "",
        })),
        lastUpdated: new Date().toISOString(),
        totalItems: data.totalItems,
      };

      await chrome.storage.local.set({ priceData });

      displayProducts(priceData);
      displayStats(priceData.products);
    } catch (err) {
      console.error("Fetch error:", err);
      showError("Failed to fetch prices: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadSavedData() {
    try {
      const result = await chrome.storage.local.get("priceData");
      if (result.priceData) {
        displayProducts(result.priceData);
        displayStats(result.priceData.products);
      }
    } catch (err) {
      console.error("Error loading saved data:", err);
    }
  }

  function displayProducts(data) {
    productsContainer.innerHTML = "";

    if (!data.products || data.products.length === 0) {
      productsContainer.innerHTML =
        '<div class="error">No products found.</div>';
      return;
    }

    // Sort products by price (lowest to highest)
    const sortedProducts = data.products.sort((a, b) => a.price - b.price);

    sortedProducts.forEach((product) => {
      const productCard = document.createElement("div");
      productCard.className = "product-card";

      productCard.innerHTML = `
                <div class="product-name">${escapeHtml(product.name)}</div>
                <div class="product-details">
                    <div class="product-price">${escapeHtml(
                      product.priceText
                    )}</div>
                    <div class="product-unit">${escapeHtml(product.unit)}</div>
                </div>
                <div class="product-meta">
                    <span>SKU: ${escapeHtml(product.sku)}</span>
                    <span>${
                      product.inStock ? "✅ In Stock" : "❌ Out of Stock"
                    }</span>
                </div>
                <div class="product-meta">
                    <span>${escapeHtml(product.deliveryInfo)}</span>
                    <span>৳${product.price}</span>
                </div>
            `;

      productsContainer.appendChild(productCard);
    });

    // Add last updated info
    const lastUpdated = document.createElement("div");
    lastUpdated.style.cssText = `
            text-align: center;
            font-size: 12px;
            opacity: 0.7;
            margin-top: 15px;
            padding-top: 15px;
            border-top: 1px solid rgba(255, 255, 255, 0.2);
        `;
    lastUpdated.textContent = `Last updated: ${formatDate(data.lastUpdated)}`;
    productsContainer.appendChild(lastUpdated);
  }

  function displayStats(products) {
    if (!products || products.length === 0) {
      stats.style.display = "none";
      return;
    }

    const prices = products.map((p) => p.price).filter((p) => p > 0);
    const total = products.length;
    const average =
      prices.length > 0
        ? (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2)
        : 0;
    const min = prices.length > 0 ? Math.min(...prices) : 0;
    const max = prices.length > 0 ? Math.max(...prices) : 0;

    document.getElementById("totalProducts").textContent = total;
    document.getElementById("averagePrice").textContent = `৳${average}`;
    document.getElementById("priceRange").textContent = `৳${min} - ৳${max}`;

    stats.style.display = "block";
  }

  async function clearData() {
    try {
      await chrome.storage.local.remove("priceData");
      productsContainer.innerHTML = "";
      stats.style.display = "none";
      hideError();
    } catch (err) {
      console.error("Error clearing data:", err);
      showError("Failed to clear data");
    }
  }

  function setLoading(isLoading) {
    if (isLoading) {
      loading.style.display = "block";
      fetchBtn.disabled = true;
      fetchBtn.textContent = "Fetching...";
    } else {
      loading.style.display = "none";
      fetchBtn.disabled = false;
      fetchBtn.textContent = "Fetch Prices";
    }
  }

  function showError(message) {
    error.textContent = message;
    error.style.display = "block";
  }

  function hideError() {
    error.style.display = "none";
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
});
