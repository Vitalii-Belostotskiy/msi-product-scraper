const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const PRODUCT_URL =
  "https://us-store.msi.com/Motherboards/Intel-Platform-Motherboard/INTEL-Z890/MAG-Z890-TOMAHAWK-WIFI";

async function main() {
  const browser = await chromium.launch({
    headless: true,
    channel: "chrome",
  });
  // We have headless blocking
  // Add context to avoid detection
  try {
    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      viewport: { width: 1366, height: 768 },
      locale: "en-US",
    });

    const page = await context.newPage();

    await page.goto(PRODUCT_URL, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("h2");

    const data = await page.evaluate(() => {
      const title = document.querySelector("h2")?.textContent.trim() || null;

      const breadCrumbLinks = Array.from(
        document.querySelectorAll(".breadcrumb .breadcrumb-item"),
      );

      const category_tree = breadCrumbLinks
        .filter((li) => !li.classList.contains("active"))
        .filter((li) => li.querySelector("a")?.textContent.trim() !== "Home")
        .map((li) => {
          const link = li.querySelector("a");

          return {
            name: link ? link.textContent.trim() : li.textContent.trim(),
            url: link ? link.href : null,
          };
        });

      const priceRaw =
        document.querySelector("#prices-new").textContent || null;
      const price = priceRaw
        ? parseFloat(priceRaw.replace(/[^0-9.]/g, ""))
        : null;

      //The discount price was not found on this page
      //if it appears, a separate selector will be required
      const sale_price = null;

      const availabilityText =
        document.querySelector(".text-right")?.textContent || "";

      let availability = null;

      if (availabilityText.includes("In Stock")) {
        availability = "in_stock";
      } else if (availabilityText.includes("Out of Stock")) {
        availability = "out_of_stock";
      } else if (availabilityText.includes("Pre-Order")) {
        availability = "pre_order";
      }

      //main image
      const image_url = document.querySelector("#imagePopup")?.src || null;

      //taking images from swiper
      //deduplicate them
      const additional_image_urls = [
        ...new Set(
          Array.from(document.querySelectorAll(".product-detail-thumb-bto"))
            .map((img) => img.getAttribute("popup_img"))
            .filter((url) => url && url !== image_url),
        ),
      ];

      const specs = Array.from(
        document.querySelectorAll("table.table-borderless tr"),
      ).map((tr) => {
        const name = tr.querySelector("th")?.textContent.trim() || null;
        const valueRaw =
          tr
            .querySelector("td")
            ?.innerText.trim()
            .replace(/\n{2,}/g, "\n") || null;

        return {
          name,
          value: valueRaw,
        };
      });

      //we have description inside div without class
      //find element h2 and take next to him element div
      //find inside element p
      const description =
        document
          .querySelector("h2.title")
          ?.nextElementSibling?.querySelector("p")
          ?.textContent.trim() || null;

      const ratingInfoText =
        document.querySelector("#average-rating-info")?.textContent.trim() ||
        "";

      const ratingMatch = ratingInfoText.match(/([\d.]+)\s*\((\d+)\)/);

      const star_rating = ratingMatch ? parseFloat(ratingMatch[1]) : null;
      const review_count = ratingMatch ? parseInt(ratingMatch[2], 10) : null;

      const ratingLink =
        document.querySelector('a[href*="product_id="]')?.href || "";

      const itemMatch = ratingLink.match(/product_id=(\d+)/);
      const item_id = itemMatch ? itemMatch[1] : null;

      const mpn =
        specs.find((s) => s.name === "Manufacturer Number")?.value || null;

      const gtin = null;

      return {
        title,
        category_tree,
        price,
        sale_price,
        availability,
        image_url,
        additional_image_urls,
        specs,
        description,
        star_rating,
        review_count,
        item_id,
        mpn,
        gtin,
      };
    });

    const finalURL = page.url();
    const scraped_at = new Date().toISOString();
    const product_category = data.category_tree
      .map((category) => category.name)
      .join(" > ");

    const product = {
      url: finalURL,
      item_id: data.item_id,
      title: data.title,
      brand: "MSI",
      product_category: product_category,
      category_tree: data.category_tree,
      description: data.description,
      price: data.price,
      sale_price: data.sale_price,
      availability: data.availability,
      image_url: data.image_url,
      additional_image_urls: data.additional_image_urls,
      specs: data.specs,
      star_rating: data.star_rating,
      review_count: data.review_count,
      gtin: data.gtin,
      mpn: data.mpn,
      scraped_at: scraped_at,
    };

    fs.mkdirSync(path.join(__dirname, "..", "output"), { recursive: true });
    fs.writeFileSync(
      path.join(__dirname, "..", "output", "product.json"),
      JSON.stringify(product, null, 2),
    );

    console.log("Saved to output/product.json");
  } catch (error) {
    console.error("Error scraping product:", error.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main();
