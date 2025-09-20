// Background script for price tracking extension

chrome.runtime.onInstalled.addListener((details) => {
  console.log("Price Tracker Extension installed/updated");

  // Set up periodic price checking (optional)
  // setupPeriodicChecks();
});

// Set up alarms for periodic price checking
// function setupPeriodicChecks() {
//   // Create an alarm to check prices periodically (every 6 hours)
//   chrome.alarms.create("priceCheck", {
//     periodInMinutes: 360, // 6 hours
//   });
// }

// // Handle alarm events
// chrome.alarms.onAlarm.addListener(async (alarm) => {
//   if (alarm.name === "priceCheck") {
//     await performBackgroundPriceCheck();
//   }
// });

// Perform background price checking
async function performBackgroundPriceCheck() {
  try {
    const result = await chrome.storage.local.get("priceData");

    if (result.priceData && result.priceData.categoryId) {
      const categoryId = result.priceData.categoryId;
      const previousPrices = result.priceData.products;

      // Fetch new prices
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

      if (response.ok) {
        const data = await response.json();

        if (data.products && Array.isArray(data.products)) {
          const newProducts = data.products.map((product) => ({
            id: product.id,
            name: product.name,
            sku: product.sku,
            price: product.price.priceValue,
            priceText: product.price.price,
            unit: product.unit,
            deliveryInfo: product.deliveryInfo,
            inStock: product.allowAddToCart,
            imageUrl: product.picture?.largeDeviceUrl?.imageUrl || "",
          }));

          // Check for price changes
          const priceChanges = detectPriceChanges(previousPrices, newProducts);

          if (priceChanges.length > 0) {
            // Show notification for significant price changes
            showPriceChangeNotification(priceChanges);
          }

          // Update stored data
          const updatedPriceData = {
            categoryId: categoryId,
            products: newProducts,
            lastUpdated: new Date().toISOString(),
            totalItems: data.totalItems,
            priceHistory: await addToPriceHistory(
              result.priceData.priceHistory,
              newProducts
            ),
          };

          await chrome.storage.local.set({ priceData: updatedPriceData });
        }
      }
    }
  } catch (error) {
    console.error("Background price check failed:", error);
  }
}

// Detect significant price changes
function detectPriceChanges(oldProducts, newProducts) {
  const changes = [];
  const oldPriceMap = new Map(oldProducts.map((p) => [p.id, p.price]));

  newProducts.forEach((newProduct) => {
    const oldPrice = oldPriceMap.get(newProduct.id);
    if (oldPrice && oldPrice !== newProduct.price) {
      const percentChange = ((newProduct.price - oldPrice) / oldPrice) * 100;

      // Only notify for changes >= 5%
      if (Math.abs(percentChange) >= 5) {
        changes.push({
          product: newProduct,
          oldPrice: oldPrice,
          newPrice: newProduct.price,
          percentChange: percentChange,
        });
      }
    }
  });

  return changes;
}

// Show notification for price changes
async function showPriceChangeNotification(changes) {
  if (changes.length === 0) return;

  const majorChanges = changes.slice(0, 3); // Show up to 3 changes
  const titles = majorChanges.map((change) => {
    const direction = change.percentChange > 0 ? "📈" : "📉";
    const percent = Math.abs(change.percentChange).toFixed(1);
    return `${direction} ${change.product.name.substring(
      0,
      30
    )}... ${percent}%`;
  });

  // Request notification permission if not granted
  if (await requestNotificationPermission()) {
    chrome.notifications.create({
      type: "basic",
      iconUrl: "icons/icon48.png",
      title: "Price Changes Detected!",
      message: `${
        changes.length
      } products have significant price changes:\n${titles.join("\n")}`,
      priority: 1,
    });
  }
}

// Request notification permission
async function requestNotificationPermission() {
  try {
    const permission = await chrome.permissions.request({
      permissions: ["notifications"],
    });
    return permission;
  } catch (error) {
    console.error("Failed to request notification permission:", error);
    return false;
  }
}

// Add to price history for tracking trends
async function addToPriceHistory(existingHistory = [], products) {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD format
  const history = existingHistory || [];

  // Remove old entries (keep only last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const filteredHistory = history.filter(
    (entry) => new Date(entry.date) >= thirtyDaysAgo
  );

  // Add today's prices
  const todayEntry = {
    date: today,
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
    })),
  };

  // Replace if same date exists, otherwise add
  const existingTodayIndex = filteredHistory.findIndex(
    (entry) => entry.date === today
  );
  if (existingTodayIndex >= 0) {
    filteredHistory[existingTodayIndex] = todayEntry;
  } else {
    filteredHistory.push(todayEntry);
  }

  return filteredHistory;
}

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchPrices") {
    performBackgroundPriceCheck()
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep the message channel open for async response
  }

  if (request.action === "getPriceHistory") {
    chrome.storage.local
      .get("priceData")
      .then((result) => {
        sendResponse({
          success: true,
          history: result.priceData?.priceHistory || [],
        });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }
});
