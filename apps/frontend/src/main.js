const apiBase = "http://127.0.0.1:3210/api";

const statsGrid = document.getElementById("statsGrid");
const productList = document.getElementById("productList");
const productDetail = document.getElementById("productDetail");
const listMeta = document.getElementById("listMeta");
const refreshButton = document.getElementById("refreshButton");

let currentProductId = null;
let items = [];

function formatCurrency(value) {
  return value == null ? "-" : `￥${Number(value).toFixed(2)}`;
}

function renderStats(stats) {
  const cards = [
    ["商品总数", stats.totalProducts],
    ["抓取批次", stats.totalBatches],
    ["平均价格", `￥${stats.averagePrice.toFixed(2)}`],
    ["平台", "京东玩具"]
  ];

  statsGrid.innerHTML = cards.map(([label, value]) => `
    <article class="stat-card">
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
    </article>
  `).join("");
}

function renderList() {
  listMeta.textContent = `共 ${items.length} 个商品`;
  productList.innerHTML = items.map((item) => `
    <article class="product-card ${item.productId === currentProductId ? "active" : ""}" data-product-id="${item.productId}">
      <div class="product-title">${item.title}</div>
      <div class="product-meta">
        <span>${formatCurrency(item.priceValue)}</span>
        <span>${item.shopName ?? "未知店铺"}</span>
        <span>${item.commentCount ?? 0} 评论</span>
        <span>${item.popularityLabel ?? "普通"}</span>
      </div>
    </article>
  `).join("");

  for (const card of productList.querySelectorAll(".product-card")) {
    card.addEventListener("click", () => loadDetail(card.dataset.productId));
  }
}

function renderDetail(detail) {
  if (!detail) {
    productDetail.innerHTML = `<div class="detail-empty">未找到商品详情</div>`;
    return;
  }

  const product = detail.product;
  const analysis = detail.analysis;

  productDetail.innerHTML = `
    <h3 class="detail-title">${product.title}</h3>
    <div class="detail-grid">
      <div class="detail-box"><strong>价格</strong>${formatCurrency(product.priceValue)}</div>
      <div class="detail-box"><strong>店铺</strong>${product.shopName ?? "未知店铺"}</div>
      <div class="detail-box"><strong>评论数</strong>${product.commentCount ?? 0}</div>
      <div class="detail-box"><strong>热度标签</strong>${product.popularityLabel ?? "无"}</div>
    </div>
    <div class="detail-box summary"><strong>评论摘要</strong>${analysis.commentSummary ?? "暂无摘要"}</div>
    <div class="detail-box"><strong>正向观点</strong><div class="tags">${analysis.positivePoints.map((x) => `<span class="tag">${x}</span>`).join("")}</div></div>
    <div class="detail-box"><strong>负向观点</strong><div class="tags">${analysis.negativePoints.map((x) => `<span class="tag negative">${x}</span>`).join("")}</div></div>
    <div class="detail-box link-line"><strong>商品链接</strong><a href="${product.productUrl}" target="_blank" rel="noreferrer">${product.productUrl}</a></div>
  `;
}

async function loadDetail(productId) {
  currentProductId = productId;
  renderList();
  const response = await fetch(`${apiBase}/products/${productId}`);
  const detail = await response.json();
  renderDetail(detail);
}

async function loadPage() {
  listMeta.textContent = "正在加载...";
  const [productsResponse, statsResponse] = await Promise.all([
    fetch(`${apiBase}/products?limit=20`),
    fetch(`${apiBase}/stats`)
  ]);

  const productsBody = await productsResponse.json();
  const statsBody = await statsResponse.json();
  items = productsBody.items;
  currentProductId = items[0]?.productId ?? null;

  renderStats(statsBody);
  renderList();
  if (currentProductId) {
    await loadDetail(currentProductId);
  } else {
    renderDetail(null);
  }
}

refreshButton.addEventListener("click", () => loadPage().catch(showError));

function showError(error) {
  console.error(error);
  listMeta.textContent = "数据加载失败，请确认 MCP API 已启动";
  productDetail.innerHTML = `<div class="detail-empty">${String(error)}</div>`;
}

loadPage().catch(showError);
