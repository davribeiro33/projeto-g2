const STORAGE_KEY = "precifica-facil-history-v1";
const THEME_KEY = "precifica-facil-theme";
const moneyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});
const percentFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 2
});
const materials = [
  { id: "pla", name: "PLA", unit: "g", rateUnit: "/kg" },
  { id: "pla-colorido", name: "PLA colorido", unit: "g", rateUnit: "/kg" },
  { id: "pla-silk", name: "PLA Silk", unit: "g", rateUnit: "/kg" },
  { id: "pla-matte", name: "PLA Matte", unit: "g", rateUnit: "/kg" },
  { id: "abs", name: "ABS", unit: "g", rateUnit: "/kg" },
  { id: "petg", name: "PETG", unit: "g", rateUnit: "/kg" },
  { id: "tpu", name: "TPU", unit: "g", rateUnit: "/kg" },
  { id: "asa", name: "ASA", unit: "g", rateUnit: "/kg" },
  { id: "nylon-pa", name: "Nylon (PA)", unit: "g", rateUnit: "/kg" },
  { id: "pc", name: "Policarbonato (PC)", unit: "g", rateUnit: "/kg" },
  { id: "hips", name: "HIPS", unit: "g", rateUnit: "/kg" },
  { id: "pva", name: "PVA solúvel", unit: "g", rateUnit: "/kg" },
  { id: "pla-carbon-fiber", name: "PLA com fibra de carbono", unit: "g", rateUnit: "/kg" },
  { id: "petg-carbon-fiber", name: "PETG com fibra de carbono", unit: "g", rateUnit: "/kg" },
  { id: "wood-pla", name: "PLA com madeira", unit: "g", rateUnit: "/kg" },
  { id: "resina-uv", name: "Resina UV", unit: "mL", rateUnit: "/L" },
  { id: "resina-water-washable", name: "Resina lavável em água", unit: "mL", rateUnit: "/L" },
  { id: "resina-abs-like", name: "Resina ABS-like", unit: "mL", rateUnit: "/L" }
];

const toast = document.querySelector("#toast");
const pageViews = Array.from(document.querySelectorAll(".page-view"));
let historyItems = [];
let toastTimeout;

function formatMoney(value) {
  return moneyFormatter.format(value);
}

function parseMoney(value) {
  const cleaned = value.trim().replace(/R\$\s?/gi, "").replace(/\s/g, "");
  if (!cleaned) return NaN;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  return Number(normalized);
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.hidden = true;
  }, 4500);
}

function navigateTo(pageId) {
  const target = document.getElementById(pageId);
  if (!target || !target.classList.contains("page-view")) return;

  pageViews.forEach((view) => {
    const isActive = view === target;
    view.classList.toggle("active", isActive);
    view.hidden = !isActive;
  });
  document.querySelectorAll(".nav-link").forEach((button) => {
    const isActive = button.dataset.page === pageId;
    button.classList.toggle("active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (window.location.hash !== `#${pageId}`) {
    window.history.replaceState(null, "", `#${pageId}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function readHistory() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("O formato do histórico não é válido.");
    return parsed.filter((item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.productName === "string" &&
      Number.isFinite(item.totalCost) &&
      Number.isFinite(item.salePrice) &&
      Number.isFinite(item.profit)
    );
  } catch (error) {
    showToast(`Não foi possível carregar o histórico salvo: ${error.message}`);
    return [];
  }
}

function persistHistory(nextItems) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
    historyItems = nextItems;
    renderHistory();
    return true;
  } catch (error) {
    showToast(`Não foi possível salvar no navegador: ${error.message}`);
    return false;
  }
}

function createTableCell(text, className) {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
}

function renderHistory() {
  const tbody = document.querySelector("#history-rows");
  tbody.replaceChildren();
  historyItems.forEach((item) => {
    const row = document.createElement("tr");
    row.append(
      createTableCell(item.productName),
      createTableCell(new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(item.createdAt))),
      createTableCell(formatMoney(item.totalCost)),
      createTableCell(formatMoney(item.salePrice)),
      createTableCell(formatMoney(item.profit), "positive-text")
    );
    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.dataset.deleteId = item.id;
    deleteButton.setAttribute("aria-label", `Excluir cálculo de ${item.productName}`);
    deleteButton.title = "Excluir cálculo";
    deleteButton.textContent = "×";
    actionCell.append(deleteButton);
    row.append(actionCell);
    tbody.append(row);
  });
  document.querySelector("#history-empty").hidden = historyItems.length > 0;
  document.querySelector("#history-rows").closest("table").hidden = historyItems.length === 0;
  document.querySelector("#history-count").textContent =
    `${historyItems.length} ${historyItems.length === 1 ? "registro" : "registros"}`;
  document.querySelector("#export-csv").disabled = historyItems.length === 0;
}

function showPricingError(text) {
  const error = document.querySelector("#pricing-error");
  error.textContent = text;
  error.hidden = false;
}

function showBreakEvenError(text) {
  const error = document.querySelector("#break-even-error");
  error.textContent = text;
  error.hidden = false;
}

document.addEventListener("click", (event) => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    navigateTo(pageButton.dataset.page);
    return;
  }

  const pageLink = event.target.closest("[data-page-link]");
  if (pageLink) {
    event.preventDefault();
    navigateTo(pageLink.dataset.pageLink);
    return;
  }

  const deleteButton = event.target.closest("[data-delete-id]");
  if (deleteButton) {
    const updatedItems = historyItems.filter((item) => item.id !== deleteButton.dataset.deleteId);
    persistHistory(updatedItems);
  }
});

document.querySelector("#pricing-form").addEventListener("submit", (event) => {
  event.preventDefault();
  normalizeMaterialAmount();
  normalizePrintTime();
  const error = document.querySelector("#pricing-error");
  error.hidden = true;

  const productName = document.querySelector("#product-name").value.trim();
  const materialId = document.querySelector("#material-type").value;
  const material = materials.find((item) => item.id === materialId);
  const materialAmountUnit = document.querySelector("#material-amount-unit").value;
  const costFields = [
    "#material-amount",
    "#material-rate",
    "#print-time",
    "#printer-power",
    "#electricity-rate",
    "#maintenance-rate",
    "#extra-costs"
  ].map((selector) => document.querySelector(selector).value.trim());
  const [amountInput, materialRateInput, timeInput, powerInput, electricityInput, maintenanceInput, extraInput] = costFields;
  const materialAmount = Number(amountInput);
  const materialRate = Number(materialRateInput);
  const enteredPrintTime = Number(timeInput);
  const printTimeUnit = document.querySelector("#print-time-unit").value;
  const printTime = printTimeUnit === "minutes" ? enteredPrintTime / 60 : enteredPrintTime;
  const printerPower = Number(powerInput);
  const electricityRate = Number(electricityInput);
  const maintenanceRate = Number(maintenanceInput);
  const extraCosts = Number(extraInput);
  const taxInput = document.querySelector("#tax-rate").value.trim();
  const marginInput = document.querySelector("#profit-margin").value.trim();
  const taxRate = Number(taxInput);
  const desiredMargin = Number(marginInput);

  if (!productName) return showPricingError("Informe o nome do produto.");
  const costInputs = [materialAmount, materialRate, printTime, printerPower, electricityRate, maintenanceRate, extraCosts];
  if (!material || ![material.unit, material.rateUnit.slice(1)].includes(materialAmountUnit) ||
      costFields.some((value) => !value) ||
      !costInputs.every((value) => Number.isFinite(value) && value >= 0)) {
    return showPricingError("Informe valores válidos e iguais ou maiores que zero para material, tempo e custos.");
  }
  if (!taxInput || !marginInput || !Number.isFinite(taxRate) || !Number.isFinite(desiredMargin) || taxRate < 0 || desiredMargin < 0) {
    return showPricingError("Informe percentuais válidos e iguais ou maiores que zero.");
  }
  if (taxRate + desiredMargin >= 100) {
    return showPricingError("A soma dos impostos e da margem precisa ser menor que 100%.");
  }

  const amountInRateUnit = materialAmountUnit === material.rateUnit.slice(1)
    ? materialAmount
    : materialAmount / 1000;
  const materialCost = amountInRateUnit * materialRate;
  const energyCost = printerPower / 1000 * printTime * electricityRate;
  const maintenanceCost = maintenanceRate * printTime;
  const totalCost = materialCost + energyCost + maintenanceCost + extraCosts;
  const salePrice = totalCost / (1 - (taxRate + desiredMargin) / 100);
  const taxes = salePrice * taxRate / 100;
  const profit = salePrice - totalCost - taxes;
  const profitMargin = salePrice > 0 ? profit / salePrice * 100 : 0;
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    productName,
    purchaseCost: materialCost,
    extraCosts,
    totalCost,
    materialType: material.name,
    materialAmount,
    materialUnit: materialAmountUnit,
    materialRate,
    printTime,
    printerPower,
    electricityRate,
    maintenanceRate,
    energyCost,
    maintenanceCost,
    taxRate,
    desiredMargin,
    taxes,
    salePrice,
    profit,
    profitMargin,
    createdAt: new Date().toISOString()
  };

  document.querySelector("#result-product-name").textContent = productName;
  document.querySelector("#sale-price").textContent = formatMoney(salePrice);
  document.querySelector("#total-cost").textContent = formatMoney(totalCost);
  document.querySelector("#material-cost").textContent = formatMoney(materialCost);
  document.querySelector("#energy-cost").textContent = formatMoney(energyCost);
  document.querySelector("#maintenance-cost").textContent = formatMoney(maintenanceCost);
  document.querySelector("#extra-cost-result").textContent = formatMoney(extraCosts);
  document.querySelector("#tax-amount").textContent = formatMoney(taxes);
  document.querySelector("#estimated-profit").textContent = formatMoney(profit);
  document.querySelector("#estimated-margin").textContent = `${percentFormatter.format(profitMargin)}%`;
  document.querySelector("#pricing-placeholder").hidden = true;
  document.querySelector("#pricing-result").hidden = false;

  if (persistHistory([item, ...historyItems])) {
    showToast("Cálculo salvo no histórico.");
  }
});

document.querySelector("#clear-pricing").addEventListener("click", () => {
  document.querySelector("#pricing-form").reset();
  syncMaterialRate();
  document.querySelector("#pricing-error").hidden = true;
  document.querySelector("#pricing-result").hidden = true;
  document.querySelector("#pricing-placeholder").hidden = false;
  document.querySelector("#result-product-name").textContent = "Preencha os dados ao lado";
});

document.querySelector("#break-even-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const error = document.querySelector("#break-even-error");
  error.hidden = true;

  const fixedCosts = parseMoney(document.querySelector("#fixed-costs").value);
  const unitPrice = parseMoney(document.querySelector("#unit-price").value);
  const variableCost = parseMoney(document.querySelector("#variable-cost").value);
  if (![fixedCosts, unitPrice, variableCost].every(Number.isFinite) || fixedCosts < 0 || unitPrice < 0 || variableCost < 0) {
    return showBreakEvenError("Informe valores válidos e iguais ou maiores que zero em todos os campos.");
  }
  if (unitPrice <= variableCost && fixedCosts > 0) {
    return showBreakEvenError("O preço de venda precisa ser maior que o custo variável por unidade.");
  }

  const units = fixedCosts === 0 ? 0 : Math.ceil(fixedCosts / (unitPrice - variableCost));
  const revenue = units * unitPrice;
  const financialResult = revenue - fixedCosts - units * variableCost;
  document.querySelector("#break-units").textContent = String(units);
  document.querySelector("#break-revenue").textContent = formatMoney(revenue);
  document.querySelector("#break-fixed").textContent = formatMoney(fixedCosts);
  document.querySelector("#break-result-value").textContent = formatMoney(financialResult);
  document.querySelector("#break-placeholder").hidden = true;
  document.querySelector("#break-result").hidden = false;
});

document.querySelector("#clear-break-even").addEventListener("click", () => {
  document.querySelector("#break-even-form").reset();
  document.querySelector("#break-even-error").hidden = true;
  document.querySelector("#break-result").hidden = true;
  document.querySelector("#break-placeholder").hidden = false;
});

document.querySelector("#print-result").addEventListener("click", () => window.print());

document.querySelector("#export-csv").addEventListener("click", () => {
  if (historyItems.length === 0) return;
  const columns = ["Produto", "Material", "Quantidade", "Data", "Custo total", "Impostos", "Preço de venda", "Lucro estimado", "Margem (%)"];
  const rows = historyItems.map((item) => [
    item.productName,
    item.materialType || "",
    item.materialAmount == null ? "" : `${item.materialAmount} ${item.materialUnit || ""}`.trim(),
    new Intl.DateTimeFormat("pt-BR").format(new Date(item.createdAt)),
    item.totalCost.toFixed(2),
    item.taxes.toFixed(2),
    item.salePrice.toFixed(2),
    item.profit.toFixed(2),
    item.profitMargin.toFixed(2)
  ]);
  const escapeCsv = (value) => `"${String(value).replace(/"/g, '""')}"`;
  const csv = [columns, ...rows].map((row) => row.map(escapeCsv).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "filamento-3d-historico.csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
});

document.querySelector("#theme-toggle").addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = nextTheme;
  const button = document.querySelector("#theme-toggle");
  button.setAttribute("aria-label", nextTheme === "light" ? "Ativar tema escuro" : "Ativar tema claro");
  try {
    window.localStorage.setItem(THEME_KEY, nextTheme);
  } catch (error) {
    showToast(`O tema foi alterado, mas não pôde ser salvo: ${error.message}`);
  }
});

function initializeTheme() {
  try {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const theme = savedTheme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.querySelector("#theme-toggle").setAttribute(
      "aria-label",
      theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"
    );
  } catch (error) {
    document.documentElement.dataset.theme = "dark";
    showToast(`Não foi possível carregar a preferência de tema: ${error.message}`);
  }
}

function initializeAppQrCode() {
  const qrImage = document.querySelector("#app-qr-code");
  const status = document.querySelector("#app-qr-status");

  qrImage.addEventListener("load", () => {
    qrImage.hidden = false;
    const isLocalAddress = window.location.protocol === "file:" ||
      ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname);
    status.textContent = isLocalAddress
      ? "QR code gerado, mas este endereço local pode não abrir em outros dispositivos."
      : "QR code gerado. Escaneie para abrir o app.";
  });
  qrImage.addEventListener("error", () => {
    qrImage.hidden = true;
    status.textContent = "Não foi possível gerar o QR code. Verifique sua conexão e tente novamente.";
  });

  document.querySelector("#generate-app-qr").addEventListener("click", () => {
    status.hidden = false;
    status.textContent = "Gerando QR code...";
    qrImage.hidden = true;
    const appUrl = new URL(window.location.href);
    appUrl.hash = "";
    const qrServiceUrl = new URL("https://api.qrserver.com/v1/create-qr-code/");
    qrServiceUrl.searchParams.set("size", "220x220");
    qrServiceUrl.searchParams.set("margin", "10");
    qrServiceUrl.searchParams.set("data", appUrl.href);
    qrImage.src = qrServiceUrl.href;
  });
}

document.querySelector("#current-year").textContent = String(new Date().getFullYear());

function syncMaterialRate() {
  const materialId = document.querySelector("#material-type").value;
  const material = materials.find((item) => item.id === materialId);
  const priceInput = document.querySelector("#material-rate");
  const tableRate = document.querySelector(`[data-material-rate="${materialId}"]`);
  if (!material || !tableRate) return;

  const amountUnitSelect = document.querySelector("#material-amount-unit");
  const previousUnit = amountUnitSelect.value;
  const rateBaseUnit = material.rateUnit.slice(1);
  amountUnitSelect.replaceChildren();
  [material.unit, rateBaseUnit].forEach((unit) => {
    const option = document.createElement("option");
    option.value = unit;
    option.textContent = unit;
    amountUnitSelect.append(option);
  });
  amountUnitSelect.value = [material.unit, rateBaseUnit].includes(previousUnit)
    ? previousUnit
    : material.unit;

  priceInput.value = tableRate.value;
  priceInput.setAttribute("aria-label", `Preço do material por ${material.rateUnit.slice(1)}`);
  document.querySelector("#material-rate-unit").textContent = material.rateUnit;
  document.querySelector("#material-amount-help").textContent =
    `A partir de 1.000 ${material.unit}, a quantidade é convertida automaticamente para ${rateBaseUnit}.`;
}

function normalizeMaterialAmount() {
  const amountInput = document.querySelector("#material-amount");
  const amountUnitSelect = document.querySelector("#material-amount-unit");
  const material = materials.find((item) => item.id === document.querySelector("#material-type").value);
  const amount = Number(amountInput.value);
  if (material && amountInput.value && amount >= 1000 && amountUnitSelect.value === material.unit) {
    amountInput.value = String(amount / 1000);
    amountUnitSelect.value = material.rateUnit.slice(1);
  }
}

function normalizePrintTime() {
  const timeInput = document.querySelector("#print-time");
  const timeUnitSelect = document.querySelector("#print-time-unit");
  const minutes = Number(timeInput.value);
  if (timeInput.value && minutes >= 60 && timeUnitSelect.value === "minutes") {
    timeInput.value = String(minutes / 60);
    timeUnitSelect.value = "hours";
  }
}

const materialSelect = document.querySelector("#material-type");
materials.forEach((material) => {
  const option = document.createElement("option");
  option.value = material.id;
  option.textContent = material.name;
  materialSelect.append(option);
});
materialSelect.addEventListener("change", () => {
  syncMaterialRate();
  document.querySelector("#material-amount").value = "";
});
document.querySelector("#material-amount").addEventListener("change", normalizeMaterialAmount);
document.querySelector("#print-time").addEventListener("change", normalizePrintTime);
document.querySelectorAll("[data-material-rate]").forEach((input) => {
  input.addEventListener("input", () => {
    if (materialSelect.value === input.dataset.materialRate) syncMaterialRate();
  });
});
syncMaterialRate();
initializeTheme();
historyItems = readHistory();
renderHistory();
initializeAppQrCode();

const initialPage = window.location.hash.slice(1);
if (initialPage && document.getElementById(initialPage)?.classList.contains("page-view")) {
  navigateTo(initialPage);
}