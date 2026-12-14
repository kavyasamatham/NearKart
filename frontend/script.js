const API = "http://localhost:5000/api";

const productList = document.getElementById("productList");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const resultCount = document.getElementById("resultCount");
const locationSelect = document.getElementById("locationSelect");

let allProducts = [];
let selectedCategory = "";
let selectedCity = "all";


const productImages = {
  Medicines:
    "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=700&q=80",
  Electronics:
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80",
  Groceries:
    "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80",
  Fashion:
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80",
  "Personal Care":
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=80",
  Stationery:
    "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80"
};

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getProductImage(product) {
  return productImages[product.category] || productImages.Electronics;
}

// Load products from backend
async function loadProducts() {
  if (!productList) return;

  try {
    const response = await fetch(`${API}/products`);

    if (!response.ok) {
      throw new Error("Products request failed");
    }

    const data = await response.json();
    allProducts = Array.isArray(data.products) ? data.products : [];

    filterProducts();
  } catch (error) {
    productList.innerHTML =
      '<p class="empty-message">Products load avvaledu. Backend check cheyyi.</p>';

    if (resultCount) {
      resultCount.textContent = "Unavailable";
    }

    console.error("Unable to load products:", error);
  }
}

// Display product cards
function displayProducts(products) {
  if (!productList) return;

  if (resultCount) {
    resultCount.textContent = `${products.length} products`;
  }

  if (products.length === 0) {
    productList.innerHTML =
      '<p class="empty-message">No products found.</p>';
    return;
  }

  productList.innerHTML = products.map(product => `
    <article class="product-card" data-product-id="${Number(product.id)}">

      <img
        class="product-photo"
        src="${getProductImage(product)}"
        alt="${escapeHTML(product.name)}"
        loading="lazy"
        onerror="this.style.display='none'"
      >

      <p class="product-category">
        ${escapeHTML(product.category || "Other")}
      </p>

      <h3>${escapeHTML(product.name)}</h3>

      <p>
        Brand: ${escapeHTML(product.brand || "Not specified")}
      </p>

      <p>${escapeHTML(product.description || "")}</p>

      <button
        type="button"
        class="details-btn"
        data-id="${Number(product.id)}"
      >
        View Details
      </button>

      <button
        type="button"
        class="compare-btn"
        data-id="${Number(product.id)}"
      >
        Compare Prices
      </button>

    </article>
  `).join("");

  // View Details opens a separate page
  productList.querySelectorAll(".details-btn").forEach(button => {
    button.addEventListener("click", () => {
      const productId = Number(button.dataset.id);

      window.location.href = `product.html?id=${productId}`;
    });
  });

  // Compare Prices opens the separate page with comparison enabled
  productList.querySelectorAll(".compare-btn").forEach(button => {
    button.addEventListener("click", () => {
      const productId = Number(button.dataset.id);

      window.location.href =
        `product.html?id=${productId}&compare=1`;
    });
  });
}

// Search and category filtering
function filterProducts() {
  const query = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  const filtered = allProducts.filter(product => {
    const searchable = [
      product.name,
      product.brand,
      product.category,
      product.description
    ].join(" ").toLowerCase();

    return (
      searchable.includes(query) &&
      (!selectedCategory || product.category === selectedCategory)
    );
  });

  displayProducts(filtered);
}

if (searchBtn) {
  searchBtn.addEventListener("click", filterProducts);
}

if (searchInput) {
  searchInput.addEventListener("input", filterProducts);
}

// Category buttons
document.querySelectorAll(".category").forEach(button => {
  button.addEventListener("click", () => {
    const category = button.dataset.category;

    selectedCategory =
      selectedCategory === category ? "" : category;

    document.querySelectorAll(".category").forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.category === selectedCategory
      );
    });

    filterProducts();
  });
});


/* ==========================================
   NEARKART - IMPROVED SHOP MAP & DIRECTIONS
   ========================================== */

let map = null;
let shopMarkers = [];
let userMarker = null;
let userAccuracyCircle = null;

const MAP_DEFAULT_CENTER = [16.5449, 81.5212];
const MAP_DEFAULT_ZOOM = 13;

function escapeMapText(value) {
  const element = document.createElement("span");
  element.textContent = value ?? "";
  return element.innerHTML;
}

// Initialize Leaflet map
function initializeMap() {
  const mapElement = document.getElementById("shopMap");

  if (!mapElement) {
    console.warn("Map element #shopMap not found.");
    return;
  }

  if (typeof L === "undefined") {
    console.error("Leaflet library is not loaded.");
    mapElement.innerHTML =
      "<p>Map load avvaledu. Internet connection check cheyyandi.</p>";
    return;
  }

  if (map) return;

  map = L.map("shopMap").setView(
    MAP_DEFAULT_CENTER,
    MAP_DEFAULT_ZOOM
  );

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(map);

  // Add a control to locate the user's current position.
  const locationControl = L.control({ position: "topright" });

  locationControl.onAdd = function () {
    const container = L.DomUtil.create(
      "div",
      "leaflet-bar nearkart-location-control"
    );

    const button = L.DomUtil.create("button", "", container);
    button.type = "button";
    button.title = "Find my current location";
    button.setAttribute("aria-label", "Find my current location");
    button.textContent = "📍 My Location";
    button.style.cssText =
      "padding:8px 10px;background:white;border:0;cursor:pointer;font-weight:600;white-space:nowrap;";

    L.DomEvent.disableClickPropagation(container);

    L.DomEvent.on(button, "click", function () {
      locateUser(button);
    });

    return container;
  };

  locationControl.addTo(map);

  // Fix map sizing if it loads inside a section lower on the page.
  setTimeout(() => {
    map.invalidateSize();
  }, 300);
}

// Find user's location only after they click the button.
function locateUser(button) {
  if (!navigator.geolocation) {
    alert("Mee browser location feature ni support cheyyatledu.");
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Locating...";
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const accuracy = position.coords.accuracy;

      if (userMarker) map.removeLayer(userMarker);
      if (userAccuracyCircle) map.removeLayer(userAccuracyCircle);

      userMarker = L.marker([latitude, longitude])
        .addTo(map)
        .bindPopup("<strong>Your current location</strong>");

      userAccuracyCircle = L.circle([latitude, longitude], {
        radius: accuracy,
        color: "#176b55",
        fillOpacity: 0.10
      }).addTo(map);

      map.setView([latitude, longitude], 15);
      userMarker.openPopup();

      if (button) {
        button.disabled = false;
        button.textContent = "📍 My Location";
      }
    },
    error => {
      let message = "Mee location dorakaledu.";

      if (error.code === 1) {
        message =
          "Location permission allow cheyyandi. Browser address bar lo site permissions check cheyyandi.";
      } else if (error.code === 2) {
        message =
          "Current location unavailable. Device location/GPS check cheyyandi.";
      } else if (error.code === 3) {
        message =
          "Location request time out ayyindi. Malli try cheyyandi.";
      }

      alert(message);

      if (button) {
        button.disabled = false;
        button.textContent = "📍 My Location";
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 30000
    }
  );
}

// Load shops from the backend, optionally filtered by city.
async function loadShops(city = "all") {
  if (!map) return;

  try {
    const url = city === "all"
      ? `${API}/shops`
      : `${API}/shops?city=${encodeURIComponent(city)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Shop request failed");
    }

    updateMap(data.shops || []);
  } catch (error) {
    console.error("Unable to load shops:", error);

    const mapElement = document.getElementById("shopMap");
    if (mapElement) {
      let message = document.getElementById("mapErrorMessage");

      if (!message) {
        message = document.createElement("p");
        message.id = "mapErrorMessage";
        message.style.cssText =
          "padding:10px;color:#b42318;text-align:center;";
        mapElement.parentNode.insertBefore(message, mapElement);
      }

      message.textContent =
        "Shop locations load avvaledu. Backend and database check cheyyandi.";
    }
  }
}

// Remove old markers and display the currently selected shops.
function updateMap(shops) {
  if (!map) return;

  shopMarkers.forEach(marker => map.removeLayer(marker));
  shopMarkers = [];

  const validShops = shops.filter(shop => {
    if (
      shop.latitude === null ||
      shop.longitude === null ||
      shop.latitude === "" ||
      shop.longitude === ""
    ) {
      return false;
    }

    const latitude = Number(shop.latitude);
    const longitude = Number(shop.longitude);

    return Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 && latitude <= 90 &&
      longitude >= -180 && longitude <= 180;
  });

  const mapErrorMessage = document.getElementById("mapErrorMessage");
  if (mapErrorMessage) mapErrorMessage.textContent = "";

  validShops.forEach(shop => {
    const latitude = Number(shop.latitude);
    const longitude = Number(shop.longitude);

    const name = shop.name || "Local shop";
    const address = [shop.address, shop.city]
      .filter(Boolean)
      .join(", ");

    // Use coordinates for directions when available.
    const destination =
      `${latitude},${longitude}`;

    const directionsUrl =
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

    const marker = L.marker([latitude, longitude]).addTo(map);

    marker.bindPopup(`
      <div style="min-width:190px">
        <strong>${escapeMapText(name)}</strong>
        <p>${escapeMapText(address || "Address not provided")}</p>
        <p>Phone: ${escapeMapText(shop.phone || "Not provided")}</p>
        <p><small>Demo listing — confirm the shop location before visiting.</small></p>
        <a
          href="${directionsUrl}"
          target="_blank"
          rel="noopener noreferrer"
          style="display:inline-block;padding:8px 12px;background:#176b55;color:white;border-radius:6px;text-decoration:none"
        >
          📍 Get Directions
        </a>
      </div>
    `);

    shopMarkers.push(marker);
  });

  // Fit the map to the shop markers.
  if (shopMarkers.length > 0) {
    const group = L.featureGroup(shopMarkers);
    map.fitBounds(group.getBounds().pad(0.15), {
      maxZoom: 15
    });
  } else {
    map.setView(MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM);
  }
}

// City dropdown filter
if (locationSelect) {
  locationSelect.addEventListener("change", () => {
    selectedCity = locationSelect.value;
    loadShops(selectedCity);
  });
}

// Start the map and load the selected city's shops.
initializeMap();
loadShops(selectedCity);
