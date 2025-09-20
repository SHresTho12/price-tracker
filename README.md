# Shwapno Price Tracker Chrome Extension

A Chrome extension that tracks product prices from Shwapno and other e-commerce sites in Bangladesh.

## Features

- **Real-time Price Fetching**: Get current prices from Shwapno's API
- **Price History Tracking**: Monitor price changes over time
- **Visual Indicators**: See which products are being tracked
- **Background Monitoring**: Automatic price checks every 6 hours
- **Price Change Notifications**: Get notified of significant price changes (≥5%)
- **Statistics Dashboard**: View price analytics and trends
- **Category Support**: Track entire product categories

## Installation

1. **Download/Clone the Extension Files**:

   - Download all the extension files to a folder on your computer
   - Make sure you have all these files:
     - `manifest.json`
     - `popup.html`
     - `popup.js`
     - `background.js`
     - `content.js`

2. **Create Icons Folder** (optional):

   ```
   mkdir icons
   ```

   Add icon files: `icon16.png`, `icon48.png`, `icon128.png`

3. **Load Extension in Chrome**:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the folder containing your extension files

## Usage

### Method 1: Using the Extension Popup

1. **Click the extension icon** in your browser toolbar
2. **Select a category** from the dropdown (currently includes Fresh Fish & Meat)
3. **Click "Fetch Prices"** to get current prices
4. **View results** with statistics and product listings

### Method 2: Using Custom Category ID

1. **Find a category ID** from Shwapno's website or API
2. **Select "Custom Category ID"** from the dropdown
3. **Enter the category ID** (24-character hex string like `65ed45e0e429af37f903adef`)
4. **Click "Fetch Prices"**

### Method 3: On-Page Tracking

1. **Visit Shwapno's website**
2. **Look for the floating "Track Prices" button** in the top-right corner
3. **Click the button** to extract category/product data from the current page

## API Information

The extension uses Shwapno's API endpoint:

```
POST https://www.shwapno.com/api/category/products
Content-Type: application/json

{
  "id": "category_id_here"
}
```

### Finding Category IDs

You can find category IDs by:

1. Inspecting network requests on Shwapno's website
2. Looking at API responses that contain category information
3. Using the browser developer tools to examine page data

## Features Explained

### Price Statistics

- **Total Products**: Count of all products in the category
- **Average Price**: Mean price of all products
- **Price Range**: Lowest to highest price

### Background Monitoring

- Automatically checks prices every 6 hours
- Compares with previous prices
- Shows notifications for changes ≥5%
- Maintains 30-day price history

### Visual Indicators

- Products being tracked show a small green indicator
- In-stock/out-of-stock status displayed
- Delivery information included

## Data Storage

The extension stores data locally in Chrome using:

- `chrome.storage.local` for price data and history
- No data is sent to external servers (except Shwapno's API)
- Data persists between browser sessions

## Permissions Required

- `storage`: To save price data and preferences
- `activeTab`: To interact with the current tab
- `https://www.shwapno.com/*`: To fetch price data

## Troubleshooting

### Common Issues

1. **"Failed to fetch prices" error**:

   - Check your internet connection
   - Verify the category ID is valid (24 hex characters)
   - Make sure Shwapno's API is accessible

2. **No products showing**:

   - The category might be empty
   - API might have changed format
   - Try a different category ID

3. **Extension not loading**:
   - Check all files are present
   - Verify manifest.json is valid
   - Check browser console for errors

### Getting Category IDs

To find valid category IDs:

1. **Visit Shwapno's website**
2. **Open browser Developer Tools** (F12)
3. **Go to Network tab**
4. **Browse categories** on the site
5. **Look for API calls** to `/api/category/products`
6. **Copy the ID** from the request payload

## Development

### File Structure

```
shwapno-price-tracker/
├── manifest.json          # Extension configuration
├── popup.html            # Extension popup UI
├── popup.js              # Popup functionality
├── background.js         # Background service worker
├── content.js            # Content script for web pages
├── icons/               # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md            # This file
```

### Adding New Sites

To add support for other e-commerce sites:

1. **Update manifest.json** with new host permissions
2. **Modify content.js** to handle new site patterns
3. **Add API endpoints** in popup.js and background.js
4. **Update category selection** in popup.html

## Contributing

This extension can be extended to support:

- Multiple e-commerce sites
- Price comparison features
- Advanced filtering and sorting
- Export functionality
- Price alerts with custom thresholds

## License

This project is for educational and personal use. Please respect the terms of service of the websites you're tracking.
