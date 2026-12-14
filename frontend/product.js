
const API = "http://localhost:5000";

const params = new URLSearchParams(window.location.search);
const productId = Number(params.get("id"));
const shouldCompare = params.get("compare") === "1";

const nameElement = document.getElementById("productName");
const brandElement = document.getElementById("productBrand");
const categoryElement = document.getElementById("productCategory");
const descriptionElement = document.getElementById("productDescription");
const shopsSection = document.getElementById("shopsSection");
const shopsList = document.getElementById("shopsList");
const shareButton = document.getElementById("shareButton");
const compareButton = document.getElementById("compareButton");

let currentProduct = null;

function safe(value) {
  const element = document.createElement("span");
  element.textContent = value ?? "";
  return element.innerHTML;
}

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₹${amount.toFixed(2)}`
    : "Price unavailable";
}

function getDirections(shop) {
  const address = [shop.address, shop.city]
    .filter(Boolean)
    .join(", ");

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

async function loadProduct() {
  if (!productId || productId < 1) {
    nameElement.textContent = "Product not selected";
    descriptionElement.textContent =
      "Return to the home page and select a product.";
    return;
  }

  try {
    const response = await fetch(`${API}/api/products`);

    if (!response.ok) {
      throw new Error("Could not load products");
    }

    const result = await response.json();
    const products = Array.isArray(result)
      ? result
      : result.products || result.data || [];

    currentProduct = products.find(
      product => Number(product.id) === productId
    );

    if (!currentProduct) {
      nameElement.textContent = "Product not found";
      descriptionElement.textContent =
        "This product is not available in the database.";
      return;
    }

    nameElement.textContent = currentProduct.name || "Product";

    const imageElement = document.getElementById("productImage");

    if (imageElement) {
      const images = {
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

      imageElement.src =
        images[currentProduct.category] || images.Electronics;
      imageElement.alt = currentProduct.name || "Product";
      imageElement.style.display = "block";
    }

    brandElement.textContent =
      currentProduct.brand || "Not specified";

    categoryElement.textContent =
      currentProduct.category ||
      currentProduct.category_name ||
      "Other";

    descriptionElement.textContent =
      currentProduct.description || "No description available.";

    if (shareButton) {
      shareButton.onclick = shareProduct;
    }

    if (compareButton) {
      compareButton.onclick = () => loadComparisons(true);
    }

    // Load prices; scroll automatically only for Compare Prices links.
    await loadComparisons(shouldCompare);

  } catch (error) {
    console.error("Product loading error:", error);
    nameElement.textContent = "Unable to load product";
    descriptionElement.textContent =
      "Please check whether the backend server is running.";
  }
}

async function loadComparisons(scrollToSection = true) {
  if (!shopsSection || !shopsList) {
    console.error(
      "Add shopsSection and shopsList elements in product.html."
    );
    return;
  }

  shopsSection.hidden = false;
  shopsList.innerHTML = "<p>Loading shop prices...</p>";

  // Scroll after the section becomes visible.
  if (scrollToSection) {
  setTimeout(() => {
    shopsSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 500);
}

  try {
    const response = await fetch(
      `${API}/api/compare/${productId}`
    );
    const result = await response.json();

    if (!response.ok || result.success === false) {
      throw new Error("Comparison request failed");
    }

    const shops = result.comparisons || [];

    if (shops.length === 0) {
      shopsList.innerHTML = `
        <div class="details-card">
          <h3>No shop listings yet</h3>
          <p>No shops have listed this product in the database.</p>
        </div>
      `;
      return;
    }

    const availablePrices = shops
      .filter(shop =>
        Number(shop.stock_quantity) > 0 &&
        Number.isFinite(Number(shop.price))
      )
      .map(shop => Number(shop.price));

    const lowestPrice = availablePrices.length
      ? Math.min(...availablePrices)
      : null;

    shopsList.innerHTML = shops.map(shop => {
      const shopName = shop.shop_name || shop.name || "Local shop";
      const address = [shop.address, shop.city]
        .filter(Boolean)
        .join(", ");

      const price = Number(shop.price);
      const stock = Number(shop.stock_quantity);
      const inStock = stock > 0;

      const isCheapest =
        inStock &&
        lowestPrice !== null &&
        price === lowestPrice;

      const updatedAt = shop.updated_at
        ? new Date(shop.updated_at).toLocaleString()
        : "Update time not provided";

      return `
        <article class="details-card shop-detail-card">
          <p class="product-category">
            ${isCheapest ? "🏆 Lowest available price" : "Local shop"}
          </p>

          <h3>${safe(shopName)}</h3>

          <h2 class="shop-price">${money(shop.price)}</h2>

          <p>
            <strong>Address:</strong>
            ${safe(address || "Not provided")}
          </p>

          <p>
            <strong>Availability:</strong>
            <span class="${inStock ? "stock-available" : "stock-unavailable"}">
              ${inStock ? `In Stock (${stock})` : "Out of Stock"}
            </span>
          </p>

          <p>
            <strong>Phone:</strong>
            ${safe(shop.phone || "Not provided")}
          </p>

          <p>
            <strong>Last updated:</strong>
            ${safe(updatedAt)}
          </p>

          <div class="details-actions">
            <a
              class="back-link"
              href="${getDirections(shop)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              📍 Get Directions
            </a>

            <button
              type="button"
              class="secondary-btn share-shop"
              data-name="${safe(shopName)}"
              data-address="${safe(address)}"
              data-price="${Number.isFinite(price) ? price : ""}"
              data-phone="${safe(shop.phone || "")}"
            >
              ↗ Share Shop
            </button>
          </div>

          <small>
            Demo listing — confirm current price and stock with the shop.
          </small>
        </article>
      `;
    }).join("");

    shopsList.querySelectorAll(".share-shop").forEach(button => {
      button.addEventListener("click", async () => {
        const text =
          `${button.dataset.name}\n` +
          `${button.dataset.address}\n` +
          `Listed price: ₹${button.dataset.price}\n` +
          `Phone: ${button.dataset.phone || "Not provided"}\n` +
          "NearKart listing — confirm details with the shop.";

        await shareOrCopy("NearKart shop", text);
      });
    });

  } catch (error) {
    console.error("Price comparison error:", error);

    shopsList.innerHTML = `
      <div class="details-card">
        <h3>Unable to load shop prices</h3>
        <p>Check the backend server and comparison API.</p>
        <button
          type="button"
          id="retryCompare"
          class="secondary-btn"
        >
          Try Again
        </button>
      </div>
    `;

    document.getElementById("retryCompare").onclick =
      () => loadComparisons(false);
  }
}

async function shareOrCopy(title, text) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
    } else {
      await navigator.clipboard.writeText(text);
      alert("Details copied! You can now share them.");
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
        alert("Details copied!");
      } catch {
        alert("Unable to share or copy details.");
      }
    }
  }
}

async function shareProduct() {
  if (!currentProduct) return;

  const text =
    `${currentProduct.name}\n` +
    `Brand: ${currentProduct.brand || "Not specified"}\n` +
    `Category: ${currentProduct.category || "Other"}\n` +
    `${window.location.href}`;

  await shareOrCopy(currentProduct.name, text);
}

loadProduct();
