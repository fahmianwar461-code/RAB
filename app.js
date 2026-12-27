const STORAGE_KEY = "rab-studio-document-v1";

const initialData = {
  title: "ANGGARAN RENOVASI (ATAP, KUBAH, DAN GENTENG)",
  sections: [
    {
      name: "Pekerjaan Persiapan",
      items: [
        { description: "Bongkar tembok + Pondasi + Galian + Cakar ayam", volume: 1, unit: "Ls", price: 1250000 }
      ]
    },
    {
      name: "Pekerjaan Beton Cor (Begisting + Besi + Cor)",
      items: [
        { description: "Cakar ayam 4 titik", volume: 0.84, unit: "m3", price: 3500000 },
        { description: "Kolom Struktur", volume: 2.43, unit: "m3", price: 4000000 },
        { description: "Balok tembok + balok atap", volume: 5.7, unit: "m3", price: 4000000 }
      ]
    },
    {
      name: "Pekerjaan Tembok",
      items: [
        { description: "Psg. Bata peninggian tembok 60cm + Imaman", volume: 23, unit: "m2", price: 135000 },
        { description: "Plaster + Acian putih", volume: 46, unit: "m2", price: 75000 },
        { description: "Cat tembok standar Envy/Decolio", volume: 46, unit: "m2", price: 37500 },
        { description: "Cor dack atap imaman + Kanopy kubah T.10cm", volume: 0.34, unit: "m3", price: 3500000 }
      ]
    },
    {
      name: "Pekerjaan Atap + Kubah",
      items: [
        { description: "Psg. Kyu atap, blandar + gording + dudur 8/12 (Glugu/Sengon)", volume: 1, unit: "m3", price: 4250000 },
        { description: "Psg. Usuk + Reng (Sengon)", volume: 96, unit: "m2", price: 65000 },
        { description: "Psg. Genteng Keramik KIA", volume: 96, unit: "m2", price: 160000 },
        { description: "Psg. Wuwung Keramik KIA", volume: 16, unit: "mL", price: 75000 },
        { description: "Psg. Kubah GRC diameter 2m lebar standar/biasa", volume: 1, unit: "Unit", price: 14500000 }
      ]
    }
  ]
};

const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const body = document.getElementById("budget-body");
const titleInput = document.getElementById("rab-title");
const emptyState = document.getElementById("empty-state");
const toast = document.getElementById("toast");
const previewDialog = document.getElementById("preview-dialog");
const previewFrame = document.getElementById("pdf-preview-frame");
const previewContent = document.getElementById("pdf-preview-content");
let data = loadData();
let saveTimer;
let toastTimer;
let previewObjectUrl = null;

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(initialData);
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed.title !== "string" || !Array.isArray(parsed.sections)) {
      throw new Error("Format dokumen tersimpan tidak valid.");
    }
    return {
      title: parsed.title,
      sections: parsed.sections.map((section) => ({
        name: typeof section.name === "string" ? section.name : "",
        items: Array.isArray(section.items) ? section.items.map((item) => ({
          description: typeof item.description === "string" ? item.description : "",
          volume: finiteNumber(item.volume),
          unit: typeof item.unit === "string" ? item.unit : "",
          price: finiteNumber(item.price)
        })) : []
      }))
    };
  } catch (error) {
    console.error("Gagal memuat RAB yang tersimpan:", error);
    return structuredClone(initialData);
  }
}

function finiteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(value);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value);
}

function itemAmount(item) {
  return Math.round(finiteNumber(item.volume) * finiteNumber(item.price));
}

function sectionTotal(section) {
  return section.items.reduce((sum, item) => sum + itemAmount(item), 0);
}

function grandTotal() {
  return data.sections.reduce((sum, section) => sum + sectionTotal(section), 0);
}

function refreshCalculations() {
  body.querySelectorAll(".item-row").forEach((row) => {
    const section = data.sections[Number(row.dataset.section)];
    const item = section && section.items[Number(row.dataset.item)];
    if (item) row.querySelector(".amount-cell").textContent = formatCurrency(itemAmount(item));
  });
  body.querySelectorAll(".subtotal-row").forEach((row) => {
    const section = data.sections[Number(row.dataset.section)];
    if (section) row.querySelector(".subtotal-value").textContent = `Rp${formatCurrency(sectionTotal(section))}`;
  });
  document.getElementById("grand-total").textContent = `Rp${formatCurrency(grandTotal())}`;
}

function createCell(className, content) {
  const cell = document.createElement("td");
  if (className) cell.className = className;
  if (content instanceof Node) cell.append(content);
  else cell.textContent = content;
  return cell;
}

function createInput(value, ariaLabel, className, type = "text") {
  const input = document.createElement("input");
  input.type = type;
  input.value = value;
  input.setAttribute("aria-label", ariaLabel);
  if (className) input.className = className;
  if (type === "number") {
    input.min = "0";
    input.step = "any";
    input.inputMode = "decimal";
  }
  return input;
}

function render() {
  body.replaceChildren();
  titleInput.value = data.title;
  let itemNumber = 0;
  let itemCount = 0;

  data.sections.forEach((section, sectionIndex) => {
    const sectionRow = document.createElement("tr");
    sectionRow.className = "section-row";
    const sectionCell = document.createElement("td");
    sectionCell.colSpan = 7;
    const sectionWrap = document.createElement("div");
    sectionWrap.className = "section-name-wrap";
    const sectionIndexLabel = document.createElement("span");
    sectionIndexLabel.className = "section-index";
    sectionIndexLabel.textContent = romanNumerals[sectionIndex] || String(sectionIndex + 1);
    const sectionInput = createInput(section.name, `Nama bagian ${sectionIndex + 1}`, "section-input");
    sectionInput.dataset.section = String(sectionIndex);
    sectionInput.dataset.field = "name";
    const removeSection = document.createElement("button");
    removeSection.type = "button";
    removeSection.className = "remove-button";
    removeSection.dataset.action = "remove-section";
    removeSection.dataset.section = String(sectionIndex);
    removeSection.setAttribute("aria-label", `Hapus bagian ${section.name || sectionIndex + 1}`);
    removeSection.title = "Hapus bagian";
    removeSection.textContent = "×";
    sectionWrap.append(sectionIndexLabel, sectionInput, removeSection);

    const addItem = document.createElement("button");
    addItem.type = "button";
    addItem.className = "section-add-button";
    addItem.dataset.action = "add-item";
    addItem.dataset.section = String(sectionIndex);
    addItem.setAttribute("aria-label", `Tambah pekerjaan pada bagian ${section.name || sectionIndex + 1}`);
    addItem.title = "Tambah pekerjaan pada bagian ini";
    addItem.textContent = "+ Tambah pekerjaan";
    sectionWrap.append(addItem, removeSection);
    sectionCell.append(sectionWrap);
    sectionRow.append(sectionCell);
    body.append(sectionRow);

    section.items.forEach((item, itemIndex) => {
      itemNumber += 1;
      itemCount += 1;
      const row = document.createElement("tr");
      row.className = "item-row";
      row.dataset.section = String(sectionIndex);
      row.dataset.item = String(itemIndex);
      row.append(createCell("number-cell", String(itemNumber)));

      const descriptionInput = createInput(item.description, `Uraian pekerjaan ${itemNumber}`, "description-input");
      descriptionInput.dataset.section = String(sectionIndex);
      descriptionInput.dataset.item = String(itemIndex);
      descriptionInput.dataset.field = "description";
      row.append(createCell("description-cell", descriptionInput));

      const volumeInput = createInput(String(item.volume), `Volume pekerjaan ${itemNumber}`, "volume-input", "number");
      volumeInput.dataset.section = String(sectionIndex);
      volumeInput.dataset.item = String(itemIndex);
      volumeInput.dataset.field = "volume";
      row.append(createCell("", volumeInput));

      const unitInput = createInput(item.unit, `Satuan pekerjaan ${itemNumber}`, "unit-input");
      unitInput.dataset.section = String(sectionIndex);
      unitInput.dataset.item = String(itemIndex);
      unitInput.dataset.field = "unit";
      row.append(createCell("", unitInput));

      const priceInput = createInput(String(item.price), `Harga satuan pekerjaan ${itemNumber}`, "currency-input", "number");
      priceInput.dataset.section = String(sectionIndex);
      priceInput.dataset.item = String(itemIndex);
      priceInput.dataset.field = "price";
      row.append(createCell("", priceInput));

      row.append(createCell("amount-cell", formatCurrency(itemAmount(item))));
      const removeCell = document.createElement("td");
      removeCell.className = "item-remove-cell";
      const removeItem = document.createElement("button");
      removeItem.type = "button";
      removeItem.className = "remove-button item-remove";
      removeItem.dataset.action = "remove-item";
      removeItem.dataset.section = String(sectionIndex);
      removeItem.dataset.item = String(itemIndex);
      removeItem.setAttribute("aria-label", `Hapus pekerjaan ${itemNumber}`);
      removeItem.title = "Hapus pekerjaan";
      removeItem.textContent = "×";
      removeCell.append(removeItem);
      row.append(removeCell);
      body.append(row);
    });

    const subtotalRow = document.createElement("tr");
    subtotalRow.className = "subtotal-row";
    subtotalRow.dataset.section = String(sectionIndex);
    const label = createCell("subtotal-label", "Total bagian");
    label.colSpan = 5;
    subtotalRow.append(label, createCell("subtotal-value", `Rp${formatCurrency(sectionTotal(section))}`), createCell(""));
    body.append(subtotalRow);
  });

  emptyState.hidden = itemCount > 0;
  document.getElementById("grand-total").textContent = `Rp${formatCurrency(grandTotal())}`;
  document.getElementById("section-count").textContent = `${data.sections.length} bagian`;
  document.getElementById("summary-item-count").textContent = `${itemCount} item`;
  document.getElementById("item-count").textContent = `${itemCount} item`;
}

function save() {
  document.getElementById("save-status").textContent = "Menyimpan…";
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      document.getElementById("save-status").textContent = "Tersimpan otomatis";
    } catch (error) {
      document.getElementById("save-status").textContent = "Gagal menyimpan";
      console.error("Gagal menyimpan RAB:", error);
      showToast("Perubahan tidak dapat disimpan di perangkat ini.");
    }
  }, 250);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function addSection() {
  data.sections.push({ name: "Bagian pekerjaan baru", items: [] });
  render();
  save();
  const fields = body.querySelectorAll(".section-input");
  fields[fields.length - 1].focus();
}

function addItem(sectionIndex) {
  const section = data.sections[sectionIndex];
  if (!section) return;
  section.items.push({ description: "", volume: 0, unit: "", price: 0 });
  render();
  save();
  const description = body.querySelector(
    `.item-row[data-section="${sectionIndex}"][data-item="${section.items.length - 1}"] .description-input`
  );
  if (description) description.focus();
}

function validatePdfRequest() {
  if (!data.title.trim()) {
    titleInput.focus();
    showToast("Masukkan judul RAB terlebih dahulu.");
    return false;
  }
  if (!data.sections.some((section) => section.items.length > 0)) {
    showToast("Tambahkan minimal satu pekerjaan terlebih dahulu.");
    return false;
  }
  return true;
}

function createPdfBlob() {
  return new Blob([createPdf()], { type: "application/pdf" });
}

function downloadPdf() {
  if (!validatePdfRequest()) return;
  try {
    const url = URL.createObjectURL(createPdfBlob());
    const link = document.createElement("a");
    const safeTitle = data.title.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").replace(/\s+/g, "-").slice(0, 90);
    link.href = url;
    link.download = `${safeTitle || "RAB"}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("PDF berhasil dibuat dan siap diunduh.");
  } catch (error) {
    console.error("Gagal membuat PDF:", error);
    showToast("PDF gagal dibuat. Silakan coba lagi.");
  }
}

function closePreview() {
  if (typeof previewDialog.close === "function") {
    previewDialog.close();
  } else {
    previewDialog.removeAttribute("open");
  }
  previewFrame.removeAttribute("src");
  previewContent.replaceChildren(previewFrame);
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

function previewPdf() {
  if (!validatePdfRequest()) return;
  try {
    if (window.matchMedia("(max-width: 650px), (pointer: coarse)").matches) {
      previewFrame.hidden = true;
      renderMobilePreview();
    } else {
      previewFrame.hidden = false;
      previewContent.replaceChildren(previewFrame);
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = URL.createObjectURL(createPdfBlob());
      previewFrame.src = previewObjectUrl;
    }
    if (typeof previewDialog.showModal === "function") previewDialog.showModal();
    else previewDialog.setAttribute("open", "");
  } catch (error) {
    console.error("Gagal menampilkan pratinjau PDF:", error);
    showToast("Pratinjau PDF gagal dibuka. Silakan coba lagi.");
  }

  function escapePreviewHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function renderMobilePreview() {
    let itemNumber = 0;
    let sectionsHtml = "";
    data.sections.forEach((section, sectionIndex) => {
      const itemsHtml = section.items.map((item) => {
        itemNumber += 1;
        return `
          <tr>
            <td class="mobile-preview-no">${itemNumber}</td>
            <td>${escapePreviewHtml(item.description || "-")}</td>
            <td>${formatNumber(item.volume)}</td>
            <td>${escapePreviewHtml(item.unit || "-")}</td>
            <td>${formatCurrency(item.price)}</td>
            <td>${formatCurrency(itemAmount(item))}</td>
          </tr>`;
      }).join("");
      sectionsHtml += `
        <tr class="mobile-preview-section">
          <td colspan="6">${escapePreviewHtml(`${romanNumerals[sectionIndex] || sectionIndex + 1}  ${section.name || "Bagian tanpa judul"}`)}</td>
        </tr>
        ${itemsHtml}
        <tr class="mobile-preview-subtotal">
          <td colspan="5">Total bagian</td>
          <td>${formatCurrency(sectionTotal(section))}</td>
        </tr>`;
    });
    previewContent.innerHTML = `
      <div class="mobile-preview-paper">
        <h3>${escapePreviewHtml(data.title)}</h3>
        <table class="mobile-preview-table">
          <thead>
            <tr>
              <th>No</th><th>Uraian Pekerjaan</th><th>Volume</th><th>Satuan</th><th>Harga Satuan</th><th>Jumlah</th>
            </tr>
          </thead>
          <tbody>${sectionsHtml}</tbody>
        </table>
        <div class="mobile-preview-grand">TOTAL <strong>Rp${formatCurrency(grandTotal())}</strong></div>
      </div>`;
  }
}

function pdfSafeText(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, (character) => {
      const replacements = { "\u00a0": " ", "\u2013": "-", "\u2014": "-", "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2026": "..." };
      return replacements[character] || "?";
    })
    .replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function createPdf() {
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 30;
  const tableWidth = pageWidth - margin * 2;
  const columnWidths = [32, 219, 57, 48, 91, 88];
  const rows = [];
  let pdfItemNumber = 0;
  data.sections.forEach((section, sectionIndex) => {
    rows.push({ type: "section", label: `${romanNumerals[sectionIndex] || sectionIndex + 1}   ${section.name || "Bagian tanpa judul"}` });
    section.items.forEach((item) => {
      pdfItemNumber += 1;
      rows.push({ type: "item", item, number: pdfItemNumber });
    });
    rows.push({ type: "subtotal", value: sectionTotal(section) });
  });
  rows.push({ type: "grand", value: grandTotal() });

  const pages = [];
  let commands = [];
  let y = 31;
  const esc = pdfSafeText;
  const drawRect = (x, top, width, height, fill, stroke = "0.68 0.71 0.76") => {
    const bottom = pageHeight - top - height;
    if (fill) commands.push(`${fill} rg ${x.toFixed(2)} ${bottom.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f`);
    if (stroke) commands.push(`${stroke} RG 0.5 w ${x.toFixed(2)} ${bottom.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re S`);
  };
  const drawText = (text, x, top, size = 8, bold = false, color = "0.14 0.18 0.24", align = "left") => {
    const safe = esc(text);
    const estimatedWidth = safe.length * size * (bold ? 0.55 : 0.5);
    const drawX = align === "right" ? x - estimatedWidth : align === "center" ? x - estimatedWidth / 2 : x;
    const baseY = pageHeight - top - size;
    commands.push(`${color} rg BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${drawX.toFixed(2)} ${baseY.toFixed(2)} Tm (${safe}) Tj ET`);
  };
  const wrapText = (text, maxChars) => {
    const words = String(text).trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach((word) => {
      if (line && `${line} ${word}`.length > maxChars) {
        lines.push(line);
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  };
  const drawTableHeader = () => {
    const headers = ["No", "Uraian Pekerjaan", "Volume", "Satuan", "Harga Satuan", "Jumlah (03 x 05)"];
    const labels = ["01", "02", "03", "04", "05", "06"];
    let x = margin;
    headers.forEach((header, index) => {
      drawRect(x, y, columnWidths[index], 21, "0.83 0.89 0.96");
      drawText(header, x + columnWidths[index] / 2, y + 6, 8, true, "0.12 0.17 0.24", "center");
      x += columnWidths[index];
    });
    y += 21;
    x = margin;
    labels.forEach((label, index) => {
      drawRect(x, y, columnWidths[index], 16, "0.91 0.95 0.99");
      drawText(label, x + columnWidths[index] / 2, y + 4, 7, false, "0.38 0.43 0.5", "center");
      x += columnWidths[index];
    });
    y += 16;
  };
  const startPage = (continued) => {
    commands = [];
    y = 24;
    const titleLines = wrapText(data.title.trim(), 72);
    titleLines.forEach((line, index) => drawText(line, pageWidth / 2, y + 4 + index * 15, 12, true, "0.09 0.12 0.17", "center"));
    y += Math.max(28, titleLines.length * 15 + 10);
    if (continued) {
      drawText("(Lanjutan)", pageWidth / 2, y, 8, false, "0.38 0.43 0.5", "center");
      y += 13;
    }
    drawTableHeader();
  };
  const finishPage = () => {
    pages.push(commands.join("\n"));
  };
  startPage(false);
  rows.forEach((row) => {
    if (row.type === "section") {
      if (y + 22 > pageHeight - 33) {
        finishPage();
        startPage(true);
      }
      drawRect(margin, y, tableWidth, 22, "1 0.96 0.62", "0.88 0.81 0.39");
      drawText(row.label, margin + 9, y + 6, 9, true, "0.13 0.15 0.13");
      y += 22;
      return;
    }
    if (row.type === "subtotal" || row.type === "grand") {
      if (y + 21 > pageHeight - 33) {
        finishPage();
        startPage(true);
      }
      drawRect(margin, y, tableWidth, 21, row.type === "grand" ? "0.76 0.87 0.7" : "0.86 0.93 0.82", "0.66 0.79 0.61");
      drawText(row.type === "grand" ? "TOTAL RENCANA ANGGARAN" : "Total bagian", margin + 8, y + 5, 8, true, "0.15 0.21 0.15");
      drawText(`Rp${formatCurrency(row.value)}`, margin + tableWidth - 8, y + 5, 8, true, "0.12 0.17 0.12", "right");
      y += 21;
      return;
    }
    const item = row.item;
    const descriptionLines = wrapText(item.description, 45);
    const lineCount = Math.max(1, descriptionLines.length);
    const rowHeight = Math.max(25, lineCount * 11 + 10);
    if (y + rowHeight > pageHeight - 33) {
      finishPage();
      startPage(true);
    }
    let x = margin;
    columnWidths.forEach((width) => {
      drawRect(x, y, width, rowHeight, "1 1 1");
      x += width;
    });
    drawText(String(row.number), margin + columnWidths[0] / 2, y + (rowHeight - 8) / 2, 8, false, "0.14 0.18 0.24", "center");
    const descriptionX = margin + columnWidths[0] + 6;
    descriptionLines.forEach((line, index) => drawText(line, descriptionX, y + 5 + index * 11, 8, false));
    const volumeX = margin + columnWidths[0] + columnWidths[1] + columnWidths[2] / 2;
    drawText(formatNumber(item.volume), volumeX, y + (rowHeight - 8) / 2, 8, false, "0.14 0.18 0.24", "center");
    const unitX = margin + columnWidths.slice(0, 4).reduce((sum, width) => sum + width, 0) - columnWidths[3] / 2;
    drawText(item.unit, unitX, y + (rowHeight - 8) / 2, 8, false, "0.14 0.18 0.24", "center");
    const priceX = margin + columnWidths.slice(0, 5).reduce((sum, width) => sum + width, 0) - 6;
    drawText(formatCurrency(item.price), priceX, y + (rowHeight - 8) / 2, 8, false, "0.14 0.18 0.24", "right");
    const amountX = margin + tableWidth - 6;
    drawText(formatCurrency(itemAmount(item)), amountX, y + (rowHeight - 8) / 2, 8, false, "0.14 0.18 0.24", "right");
    y += rowHeight;
  });
  finishPage();

  const objects = [];
  const addObject = (content) => { objects.push(content); return objects.length; };
  const catalogId = addObject("");
  const pagesId = addObject("");
  const regularFontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const boldFontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const pageIds = [];
  pages.forEach((content) => {
    const contentId = addObject(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageIds.push(pageId);
  });
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  let output = "%PDF-1.4\n%RAB\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(output.length);
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = output.length;
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    output += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  output += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new TextEncoder().encode(output);
}

titleInput.addEventListener("input", () => {
  data.title = titleInput.value;
  save();
});

body.addEventListener("input", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const sectionIndex = Number(input.dataset.section);
  if (!Number.isInteger(sectionIndex) || !data.sections[sectionIndex]) return;
  if (input.dataset.field === "name") {
    data.sections[sectionIndex].name = input.value;
  } else {
    const itemIndex = Number(input.dataset.item);
    const item = data.sections[sectionIndex].items[itemIndex];
    if (!item) return;
    if (input.dataset.field === "description" || input.dataset.field === "unit") item[input.dataset.field] = input.value;
    if (input.dataset.field === "volume" || input.dataset.field === "price") item[input.dataset.field] = finiteNumber(input.value);
  }
  save();
  refreshCalculations();
});

body.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const sectionIndex = Number(button.dataset.section);
  if (!Number.isInteger(sectionIndex) || !data.sections[sectionIndex]) return;
  if (button.dataset.action === "add-item") {
    addItem(sectionIndex);
    return;
  } else if (button.dataset.action === "remove-item") {
    data.sections[sectionIndex].items.splice(Number(button.dataset.item), 1);
  } else if (button.dataset.action === "remove-section") {
    data.sections.splice(sectionIndex, 1);
  }
  render();
  save();
});

document.getElementById("add-section").addEventListener("click", addSection);
document.getElementById("empty-add-section").addEventListener("click", addSection);
document.getElementById("preview-pdf").addEventListener("click", previewPdf);
document.getElementById("download-pdf").addEventListener("click", downloadPdf);
document.getElementById("summary-download").addEventListener("click", downloadPdf);
document.getElementById("preview-download").addEventListener("click", downloadPdf);
document.getElementById("close-preview").addEventListener("click", closePreview);
document.getElementById("cancel-preview").addEventListener("click", closePreview);
previewDialog.addEventListener("click", (event) => {
  if (event.target === previewDialog) closePreview();
});
previewDialog.addEventListener("close", () => {
  previewFrame.removeAttribute("src");
  previewContent.replaceChildren(previewFrame);
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
});
document.getElementById("document-date").textContent = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "short", year: "numeric"
}).format(new Date());
render();
