// Content script for Shwapno website interaction

(function () {
  "use strict";

  // Initialize content script
  console.log("Shwapno Price Tracker content script loaded");

  // Function to extract category ID from current page
  function extractCategoryId() {
    // Try to extract category ID from URL or page elements
    const url = window.location.href;

    // Look for category ID in URL patterns
    const categoryMatch = url.match(/category\/([a-f0-9]{24})/i);
    if (categoryMatch) {
      return categoryMatch[1];
    }

    // Look for category ID in page data
    try {
      // Check if there's any embedded category data in scripts
      const scripts = document.querySelectorAll("script");
      for (let script of scripts) {
        const content = script.textContent;
        if (content.includes("categoryId") || content.includes("category")) {
          const idMatch = content.match(/"id"\s*:\s*"([a-f0-9]{24})"/i);
          if (idMatch) {
            return idMatch[1];
          }
        }
      }
    } catch (error) {
      console.error("Error extracting category ID:", error);
    }

    return null;
  }

  // Function to extract product information from current page
  function extractProductInfo() {
    const products = [];

    try {
      // Look for product cards or containers
      const productElements = document.querySelectorAll(
        "[data-product-id], .product-card, .product-item"
      );

      productElements.forEach((element) => {
        try {
          const nameEl = element.querySelector(
            ".product-name, .product-title, h3, h4"
          );
          const priceEl = element.querySelector(
            '.price, .product-price, [class*="price"]'
          );
          const imageEl = element.querySelector("img");

          if (nameEl && priceEl) {
            const product = {
              name: nameEl.textContent.trim(),
              price: priceEl.textContent.trim(),
              imageUrl: imageEl ? imageEl.src : null,
              url: window.location.href,
            };

            products.push(product);
          }
        } catch (error) {
          console.error("Error extracting product:", error);
        }
      });
    } catch (error) {
      console.error("Error extracting products:", error);
    }

    return products;
  }

  // Function to inject price tracking button
  function injectPriceTrackingButton() {
    // Check if button already exists
    if (document.getElementById("price-tracker-btn")) {
      return;
    }

    // Create floating button
    const button = document.createElement("button");
    button.id = "price-tracker-btn";
    button.innerHTML = "💰 Track Prices";
    button.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 12px 20px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            transition: all 0.3s ease;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;

    // Add hover effects
    button.addEventListener("mouseenter", () => {
      button.style.transform = "translateY(-2px)";
      button.style.boxShadow = "0 8px 20px rgba(102, 126, 234, 0.3)";
    });

    button.addEventListener("mouseleave", () => {
      button.style.transform = "translateY(0)";
      button.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
    });

    // Handle button click
    button.addEventListener("click", async () => {
      const categoryId = extractCategoryId();
      const products = extractProductInfo();

      if (categoryId) {
        // Send category ID to extension
        chrome.runtime.sendMessage({
          action: "setCategoryId",
          categoryId: categoryId,
        });

        button.innerHTML = "✅ Category Detected";
        setTimeout(() => {
          button.innerHTML = "💰 Track Prices";
        }, 2000);
      } else if (products.length > 0) {
        // Send extracted products to extension
        chrome.runtime.sendMessage({
          action: "setProducts",
          products: products,
        });

        button.innerHTML = `✅ ${products.length} Products Found`;
        setTimeout(() => {
          button.innerHTML = "💰 Track Prices";
        }, 2000);
      } else {
        button.innerHTML = "❌ No Data Found";
        setTimeout(() => {
          button.innerHTML = "💰 Track Prices";
        }, 2000);
      }
    });

    document.body.appendChild(button);
  }

  // Function to monitor price changes on product pages
  function monitorPriceChanges() {
    const priceElements = document.querySelectorAll(
      '.price, .product-price, [class*="price"]'
    );

    if (priceElements.length === 0) return;

    // Create observer to watch for price changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (
          mutation.type === "childList" ||
          mutation.type === "characterData"
        ) {
          const target = mutation.target;
          if (
            target.matches &&
            target.matches('.price, .product-price, [class*="price"]')
          ) {
            // Price element changed
            const newPrice = target.textContent.trim();
            console.log("Price change detected:", newPrice);

            // Send price change to background script
            chrome.runtime.sendMessage({
              action: "priceChanged",
              url: window.location.href,
              newPrice: newPrice,
              timestamp: new Date().toISOString(),
            });
          }
        }
      });
    });

    // Observe each price element
    priceElements.forEach((element) => {
      observer.observe(element, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });
  }

  // Function to add visual indicators for tracked products
  function addVisualIndicators() {
    // Add a small indicator to products that are being tracked
    chrome.storage.local
      .get("priceData")
      .then((result) => {
        if (result.priceData && result.priceData.products) {
          const trackedProducts = result.priceData.products;

          // Find product elements and mark tracked ones
          const productElements = document.querySelectorAll(
            "[data-product-id], .product-card, .product-item"
          );

          productElements.forEach((element) => {
            const nameEl = element.querySelector(
              ".product-name, .product-title, h3, h4"
            );
            if (nameEl) {
              const productName = nameEl.textContent.trim();
              const isTracked = trackedProducts.some(
                (p) =>
                  p.name.toLowerCase().includes(productName.toLowerCase()) ||
                  productName.toLowerCase().includes(p.name.toLowerCase())
              );

              if (isTracked && !element.querySelector(".tracking-indicator")) {
                // Add tracking indicator
                const indicator = document.createElement("div");
                indicator.className = "tracking-indicator";
                indicator.innerHTML = "📊";
                indicator.style.cssText = `
                                position: absolute;
                                top: 5px;
                                right: 5px;
                                background: #4CAF50;
                                color: white;
                                border-radius: 50%;
                                width: 24px;
                                height: 24px;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-size: 12px;
                                z-index: 100;
                                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                            `;
                indicator.title = "This product is being tracked";

                element.style.position = "relative";
                element.appendChild(indicator);
              }
            }
          });
        }
      })
      .catch((error) => {
        console.error("Error adding visual indicators:", error);
      });
  }

  // Initialize content script functionality
  function init() {
    // Only run on Shwapno domain
    if (!window.location.hostname.includes("shwapno.com")) {
      return;
    }

    // Wait for page to be fully loaded
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
      return;
    }

    // Inject tracking button
    setTimeout(injectPriceTrackingButton, 1000);

    // Monitor price changes
    setTimeout(monitorPriceChanges, 2000);

    // Add visual indicators
    setTimeout(addVisualIndicators, 3000);
  }

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "refreshIndicators") {
      addVisualIndicators();
      sendResponse({ success: true });
    }

    if (request.action === "extractPageData") {
      const categoryId = extractCategoryId();
      const products = extractProductInfo();

      sendResponse({
        success: true,
        data: {
          categoryId: categoryId,
          products: products,
          url: window.location.href,
        },
      });
    }
  });

  // Start initialization
  init();
})();
