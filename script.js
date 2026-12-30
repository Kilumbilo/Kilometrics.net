// --- Densities ---
const densities = {
  Acetal: 1410,
  Aluminium: 2700,
  "Cast Iron": 7200,
  "Mild Steel": 7850,
};

// Google Apps Script web app URL for newsletter/contact form submissions.
// Replace this with the deployed `/exec` URL when ready.
const CONTACT_FORM_ENDPOINT = "https://script.google.com/macros/s/AKfycbxN_kfkBV4cftfiqC30aK7Bk-N15soWS4c04cB_B2jqgULjCdl8efSKpK4DSAkBssT_HQ/exec";

// --- Unit Conversion ---
function getUnitFactor(unit) {
  switch (unit) {
    case "mm": return 0.001;
    case "cm": return 0.01;
    case "m": return 1;
    case "in": return 0.0254;
    case "ft": return 0.3048;
    default: return 1;
  }
}

// --- Tab Switching ---
function openTab(evt, tabName) {
  var i, tabcontent, tablinks;
  // NOTE: We assume the container ID in HTML is 'calculator-widget-home'
  const container = document.getElementById("calculator-widget-home");
  
  // 1. Lock current height
  if (container) {
      container.style.height = container.offsetHeight + "px";
  }

  // 2. Hide all tab content
  tabcontent = document.getElementsByClassName("tabcontent");
  for (i = 0; i < tabcontent.length; i++) {
    tabcontent[i].style.display = "none";
  }

  // 3. Deactivate buttons
  tablinks = document.getElementsByClassName("tablinks");
  for (i = 0; i < tablinks.length; i++) {
    tablinks[i].className = tablinks[i].className.replace(" active", "");
  }

  // 4. Show new tab
  const selectedTab = document.getElementById(tabName);
  if (selectedTab) {
      selectedTab.style.display = "block";
  }
  
  // 5. Activate button
  if (evt && evt.currentTarget) {
    evt.currentTarget.className += " active";
  }

  // 6. Animate Height
  if (container && selectedTab) {
      requestAnimationFrame(() => {
         const tabsHeader = document.querySelector(".tabs-container");
         if (tabsHeader) {
            const newHeight = tabsHeader.offsetHeight + selectedTab.offsetHeight; 
            container.style.height = newHeight + "px";
            
            // Unlock height after transition
            setTimeout(() => {
                container.style.height = "auto";
            }, 300);
         }
      });
  }
}

// --- Calculator Logic ---
// Analytics state lives only for this page visit; no input values are sent to GA4.
const lastCalculationEvents = new Map();
let sectionCalculationTimer;

function trackCalculationComplete(tab, dimensions, units, mass, sectionType, selection = []) {
  if (!Number.isFinite(mass) || mass <= 0 ||
      dimensions.some(value => !Number.isFinite(value) || value <= 0)) return;
  const systems = units.map(unit => {
    if (["mm", "cm", "m"].includes(unit)) return "metric";
    if (["in", "ft"].includes(unit)) return "imperial";
    return null;
  });
  if (systems.includes(null)) return;
  const fingerprint = JSON.stringify([dimensions, units, mass, sectionType, selection]);
  if (lastCalculationEvents.get(tab) === fingerprint) return;

  // Use the existing tag and its consent handling. Never configure or load another tag.
  if (typeof window.gtag !== "function" || window["ga-disable-G-WR10K3J137"]) return;
  let analyticsStorage;
  for (const command of window.dataLayer || []) {
    if (command && command[0] === "consent" &&
        ["default", "update"].includes(command[1]) && command[2] &&
        Object.prototype.hasOwnProperty.call(command[2], "analytics_storage")) {
      analyticsStorage = command[2].analytics_storage;
    }
  }
  if (analyticsStorage === "denied") return;

  try {
    window.gtag("event", "calculation_complete", {
      calculator_type: tab,
      steel_section_type: sectionType,
      unit_system: new Set(systems).size > 1 ? "mixed" : systems[0],
    });
    lastCalculationEvents.set(tab, fingerprint);
  } catch (error) {
    // Analytics must never interrupt a calculation.
  }
}

function calculateMass(tab) {
  if (tab === "flats") {
    // Flats/Sheets
    const material = document.getElementById("material-flats").value;
    const density = densities[material];
    const width = parseFloat(document.getElementById("width-flats").value) || 0;
    const widthUnit = document.getElementById("widthUnit-flats").value;
    const widthM = width * getUnitFactor(widthUnit);

    const depth = parseFloat(document.getElementById("depth-flats").value) || 0;
    const depthUnit = document.getElementById("depthUnit-flats").value;
    const depthM = depth * getUnitFactor(depthUnit);

    const length = parseFloat(document.getElementById("length-flats").value) || 0;
    const lengthUnit = document.getElementById("lengthUnit-flats").value;
    const lengthM = length * getUnitFactor(lengthUnit);

    const volume = widthM * depthM * lengthM;
    setResults("flats", volume, density);
    trackCalculationComplete("flats", [width, depth, length],
      [widthUnit, depthUnit, lengthUnit], volume * density, "flat_sheet", [material]);
  } else if (tab === "bars") {
    // Solid Bars
    const material = document.getElementById("material-bars").value;
    const density = densities[material];
    const form = document.getElementById("form-bars").value;

    const size = parseFloat(document.getElementById("size-bars").value) || 0;
    const sizeUnit = document.getElementById("sizeUnit-bars").value;
    const sizeM = size * getUnitFactor(sizeUnit);

    const length = parseFloat(document.getElementById("length-bars").value) || 0;
    const lengthUnit = document.getElementById("lengthUnit-bars").value;
    const lengthM = length * getUnitFactor(lengthUnit);

    let volume = 0;
    switch (form) {
      case "Round Bar":
        volume = Math.PI * Math.pow(sizeM / 2, 2) * lengthM;
        break;
      case "Square Bar":
        volume = Math.pow(sizeM, 2) * lengthM;
        break;
      case "Rectangular Bar":
        volume = sizeM * sizeM * lengthM; // Simplified
        break;
      case "Hex Bar":
        volume = ((3 * Math.sqrt(3)) / 2) * Math.pow(sizeM / 2, 2) * lengthM;
        break;
      default:
        volume = sizeM * sizeM * lengthM;
    }
    setResults("bars", volume, density);
    trackCalculationComplete("bars", [size, length], [sizeUnit, lengthUnit],
      volume * density, form, [material]);
  } else if (tab === "sections") {
    // Handled by initCalculator listeners
    document.getElementById("resultKg-sections").textContent = "Select a section to view kg/m";
  }
}

function setResults(tab, volume, density) {
  const massKg = volume * density;
  const massT = massKg / 1000;
  const massLb = massKg * 2.20462;
  
  const elKg = document.getElementById(`resultKg-${tab}`);
  if (elKg) elKg.textContent = isNaN(massKg) ? "-" : massKg.toFixed(3);
  
  const elT = document.getElementById(`resultT-${tab}`);
  if (elT) elT.textContent = isNaN(massT) ? "-" : massT.toFixed(3);
  
  const elLb = document.getElementById(`resultLb-${tab}`);
  if (elLb) elLb.textContent = isNaN(massLb) ? "-" : massLb.toFixed(3);
}

// --- Steel Sections Logic ---
// Dataset is also kept in dataset.json. We fetch it, but keep a fallback here for local usage.
let dataset = {
  "H-Section Parallel Flange": {
    "image": "images/h-section-parallel-flange.png",
    "designations": [
      {"name": "152 x 152 x 23", "weight": 23.4},
      {"name": "152 x 152 x 30", "weight": 29.8},
      {"name": "152 x 152 x 37", "weight": 37.2},
      {"name": "203 x 203 x 46", "weight": 46.2},
      {"name": "203 x 203 x 52", "weight": 52.1},
      {"name": "203 x 203 x 60", "weight": 59.6},
      {"name": "203 x 203 x 71", "weight": 71.5},
      {"name": "203 x 203 x 86", "weight": 86.4},
      {"name": "254 x 254 x 73", "weight": 72.9},
      {"name": "254 x 254 x 89", "weight": 89.2},
      {"name": "254 x 254 x 107", "weight": 107},
      {"name": "254 x 254 x 132", "weight": 132},
      {"name": "254 x 254 x 167", "weight": 167},
      {"name": "305 x 305 x 97", "weight": 96.8},
      {"name": "305 x 305 x 118", "weight": 118},
      {"name": "305 x 305 x 137", "weight": 137},
      {"name": "305 x 305 x 158", "weight": 158},
      {"name": "305 x 305 x 198", "weight": 198},
      {"name": "305 x 305 x 240", "weight": 240},
      {"name": "305 x 305 x 283", "weight": 283}
    ]
  },
  "H-Section Piles": {
    "image": "images/h-section-piles.png",
    "designations": [
      {"name": "203 x 203 x 54", "weight": 53.5},
      {"name": "254 x 254 x 63", "weight": 62.5},
      {"name": "254 x 254 x 85", "weight": 84.7},
      {"name": "305 x 305 x 79", "weight": 79.0},
      {"name": "305 x 305 x 110", "weight": 110}
    ]
  },
  "Channels": {
    "image": "images/channels.png",
    "designations": [
      {"name": "100 x 50 x 11", "weight": 10.6},
      {"name": "120 x 55 x 13", "weight": 13.4},
      {"name": "140 x 60 x 16", "weight": 16.0},
      {"name": "160 x 65 x 19", "weight": 18.8},
      {"name": "180 x 70 x 22", "weight": 22.0},
      {"name": "200 x 75 x 25", "weight": 25.3},
      {"name": "220 x 80 x 29", "weight": 29.4},
      {"name": "240 x 85 x 33", "weight": 33.2},
      {"name": "260 x 90 x 38", "weight": 37.9},
      {"name": "280 x 95 x 42", "weight": 41.8},
      {"name": "300 x 100 x 46", "weight": 46.2},
      {"name": "76 x 38 x 7", "weight": 6.70},
      {"name": "127 x 64 x 15", "weight": 14.9},
      {"name": "152 x 76 x 18", "weight": 17.9},
      {"name": "178 x 54 x 15", "weight": 14.5},
      {"name": "381 x 102 x 55", "weight": 55.1}
    ]
  },
  "Angles Equal": {
    "image": "images/angles-equal.png",
    "designations": [
      {"name": "25×25×3", "weight": 1.1},
      {"name": "30×30×3", "weight": 1.3},
      {"name": "40×40×4", "weight": 2.4},
      {"name": "50×50×5", "weight": 3.7},
      {"name": "60×60×6", "weight": 5.4},
      {"name": "65×65×6", "weight": 5.9},
      {"name": "75×75×6", "weight": 6.8},
      {"name": "80×80×8", "weight": 9.5},
      {"name": "90×90×8", "weight": 10.8},
      {"name": "100×100×10", "weight": 15.0},
      {"name": "120×120×12", "weight": 21.6},
      {"name": "150×150×12", "weight": 27.2}
    ]
  },
  "Angles Unequal": {
    "image": "images/angles-unequal.png",
    "designations": [
      {"name": "50×30×5", "weight": 3.1},
      {"name": "65×50×5", "weight": 4.3},
      {"name": "75×50×6", "weight": 5.5},
      {"name": "90×60×6", "weight": 6.9},
      {"name": "100×65×6", "weight": 7.7},
      {"name": "100×75×8", "weight": 10.2},
      {"name": "125×75×8", "weight": 12.4},
      {"name": "150×90×10", "weight": 17.3},
      {"name": "150×100×12", "weight": 21.5},
      {"name": "200×100×12", "weight": 25.6}
    ]
  },
  "Flats": {
    "image": "images/flats.png",
    "designations": [
      {"name": "20×5", "weight": 0.8},
      {"name": "25×5", "weight": 1.0},
      {"name": "30×6", "weight": 1.4},
      {"name": "40×6", "weight": 1.9},
      {"name": "50×6", "weight": 2.4},
      {"name": "50×8", "weight": 3.2},
      {"name": "65×8", "weight": 4.2},
      {"name": "75×10", "weight": 5.9},
      {"name": "100×10", "weight": 7.9},
      {"name": "150×12", "weight": 14.1}
    ]
  },
  "Hot Rolled Sheet": {
    "image": "images/hot-rolled-sheet.png",
    "designations": [
      {"name": "3mm", "weight": 23.6},
      {"name": "4mm", "weight": 31.4},
      {"name": "5mm", "weight": 39.3},
      {"name": "6mm", "weight": 47.1},
      {"name": "8mm", "weight": 62.8},
      {"name": "10mm", "weight": 78.5},
      {"name": "12mm", "weight": 94.2},
      {"name": "16mm", "weight": 125.6},
      {"name": "20mm", "weight": 157.0},
      {"name": "25mm", "weight": 196.2}
    ]
  },
  "Plates": {
    "image": "images/plates.png",
    "designations": [
      {"name": "10mm", "weight": 78.5},
      {"name": "12mm", "weight": 94.2},
      {"name": "16mm", "weight": 125.6},
      {"name": "20mm", "weight": 157.0},
      {"name": "25mm", "weight": 196.2},
      {"name": "30mm", "weight": 235.5},
      {"name": "40mm", "weight": 314.0},
      {"name": "50mm", "weight": 392.5},
      {"name": "60mm", "weight": 471.0},
      {"name": "80mm", "weight": 628.0},
      {"name": "100mm", "weight": 785.0}
    ]
  },
  "Slabs": {
    "image": "images/slabs.png",
    "designations": [
      {"name": "150mm", "weight": 1177.5},
      {"name": "180mm", "weight": 1413.0},
      {"name": "200mm", "weight": 1570.0},
      {"name": "250mm", "weight": 1962.5},
      {"name": "300mm", "weight": 2355.0},
      {"name": "350mm", "weight": 2747.5},
      {"name": "400mm", "weight": 3140.0}
    ]
  },
  "Square Bars": {
    "image": "images/square-bars.png",
    "designations": [
      {"name": "10mm", "weight": 0.62},
      {"name": "12mm", "weight": 0.90},
      {"name": "16mm", "weight": 1.60},
      {"name": "20mm", "weight": 2.50},
      {"name": "25mm", "weight": 3.90},
      {"name": "30mm", "weight": 5.60},
      {"name": "40mm", "weight": 10.0},
      {"name": "50mm", "weight": 15.6},
      {"name": "60mm", "weight": 22.5},
      {"name": "75mm", "weight": 35.2},
      {"name": "100mm", "weight": 62.0}
    ]
  },
  "Round Bars": {
    "image": "images/round-bars.png",
    "designations": [
      {"name": "10mm", "weight": 0.62},
      {"name": "12mm", "weight": 0.89},
      {"name": "16mm", "weight": 1.58},
      {"name": "20mm", "weight": 2.47},
      {"name": "25mm", "weight": 3.85},
      {"name": "30mm", "weight": 5.55},
      {"name": "40mm", "weight": 9.86},
      {"name": "50mm", "weight": 15.4},
      {"name": "60mm", "weight": 22.2},
      {"name": "75mm", "weight": 34.7},
      {"name": "100mm", "weight": 61.6}
    ]
  },
  "Lipped Channels": {
    "image": "images/lipped-channels.png",
    "designations": [
      {"name": "75×35×15×1.6", "weight": 2.1},
      {"name": "100×50×15×1.6", "weight": 2.9},
      {"name": "125×50×20×1.6", "weight": 3.6},
      {"name": "150×50×20×1.6", "weight": 4.2},
      {"name": "150×64×20×2.0", "weight": 5.6},
      {"name": "200×75×20×2.5", "weight": 8.9},
      {"name": "200×75×20×3.0", "weight": 10.6},
      {"name": "250×75×20×2.5", "weight": 10.5},
      {"name": "250×75×20×3.0", "weight": 12.6},
      {"name": "300×100×25×3.0", "weight": 16.5}
    ]
  },
  "Lipped Zeds": {
    "image": "images/lipped-zeds.png",
    "designations": [
      {"name": "100×50×15×1.6", "weight": 2.8},
      {"name": "125×50×20×1.6", "weight": 3.4},
      {"name": "150×50×20×1.6", "weight": 4.0},
      {"name": "150×64×20×2.0", "weight": 5.4},
      {"name": "200×75×20×2.5", "weight": 8.5},
      {"name": "200×75×20×3.0", "weight": 10.2},
      {"name": "250×75×20×2.5", "weight": 10.1},
      {"name": "250×75×20×3.0", "weight": 12.1},
      {"name": "300×100×25×3.0", "weight": 16.0}
    ]
  },
  "Lipped Angles": {
    "image": "images/lipped-angles.png",
    "designations": [
      {"name": "50×50×15×1.6", "weight": 2.4},
      {"name": "65×65×20×1.6", "weight": 3.2},
      {"name": "75×75×20×1.6", "weight": 3.8},
      {"name": "75×75×20×2.0", "weight": 4.7},
      {"name": "100×100×20×2.0", "weight": 6.4},
      {"name": "100×100×20×2.5", "weight": 7.9},
      {"name": "125×125×20×2.5", "weight": 10.0},
      {"name": "150×150×20×3.0", "weight": 14.3}
    ]
  },
  "Cold Formed Channels": {
    "image": "images/cold-formed-channels.png",
    "designations": [
      {"name": "75×35×1.6", "weight": 1.9},
      {"name": "100×50×1.6", "weight": 2.7},
      {"name": "125×50×1.6", "weight": 3.3},
      {"name": "150×50×1.6", "weight": 3.9},
      {"name": "150×64×2.0", "weight": 5.2},
      {"name": "200×75×2.5", "weight": 8.4},
      {"name": "200×75×3.0", "weight": 9.9},
      {"name": "250×75×2.5", "weight": 9.8},
      {"name": "250×75×3.0", "weight": 11.8},
      {"name": "300×100×3.0", "weight": 15.7}
    ]
  },
  "Top Hats": {
    "image": "images/top-hats.png",
    "designations": [
      {"name": "50×35×15×1.2", "weight": 1.5},
      {"name": "75×35×15×1.2", "weight": 1.9},
      {"name": "100×35×15×1.2", "weight": 2.3},
      {"name": "100×50×20×1.6", "weight": 3.2},
      {"name": "125×50×20×1.6", "weight": 3.8},
      {"name": "150×50×20×1.6", "weight": 4.4},
      {"name": "150×64×20×2.0", "weight": 5.6},
      {"name": "200×75×20×2.5", "weight": 8.7}
    ]
  },
  "Cold Formed Angles Equal": {
    "image": "images/cold-formed-angles-equal.png",
    "designations": [
      {"name": "30×30×1.6", "weight": 1.3},
      {"name": "40×40×1.6", "weight": 1.8},
      {"name": "50×50×1.6", "weight": 2.3},
      {"name": "50×50×2.0", "weight": 2.8},
      {"name": "65×65×2.0", "weight": 3.7},
      {"name": "75×75×2.5", "weight": 5.2},
      {"name": "100×100×2.5", "weight": 7.0},
      {"name": "100×100×3.0", "weight": 8.3}
    ]
  },
  "Cold Formed Angles Unequal": {
    "image": "images/cold-formed-angles-unequal.png",
    "designations": [
      {"name": "50×30×1.6", "weight": 1.8},
      {"name": "65×50×1.6", "weight": 2.4},
      {"name": "75×50×2.0", "weight": 3.2},
      {"name": "100×50×2.0", "weight": 4.0},
      {"name": "100×65×2.5", "weight": 5.2},
      {"name": "125×75×2.5", "weight": 6.6},
      {"name": "150×100×3.0", "weight": 9.8}
    ]
  },
  "Hollow Section Square": {
    "image": "images/hollow-section-square.png",
    "designations": [
      {"name": "25×25×2.0", "weight": 2.0},
      {"name": "40×40×2.5", "weight": 3.8},
      {"name": "50×50×2.5", "weight": 4.8},
      {"name": "65×65×3.0", "weight": 7.1},
      {"name": "75×75×3.0", "weight": 8.3},
      {"name": "100×100×4.0", "weight": 13.2},
      {"name": "125×125×4.0", "weight": 16.8},
      {"name": "150×150×5.0", "weight": 24.5}
    ]
  },
  "Hollow Section Round": {
    "image": "images/hollow-section-round.png",
    "designations": [
      {"name": "25×2.0", "weight": 1.5},
      {"name": "32×2.0", "weight": 2.0},
      {"name": "40×2.5", "weight": 3.0},
      {"name": "50×2.5", "weight": 3.8},
      {"name": "65×3.0", "weight": 5.9},
      {"name": "80×3.0", "weight": 7.3},
      {"name": "100×4.0", "weight": 11.2},
      {"name": "125×4.0", "weight": 14.1},
      {"name": "150×5.0", "weight": 21.5}
    ]
  },
  "Hollow Section Rectangular": {
    "image": "images/hollow-section-rectangular.png",
    "designations": [
      {"name": "50×25×2.0", "weight": 2.5},
      {"name": "75×50×2.0", "weight": 3.8},
      {"name": "100×50×2.5", "weight": 5.8},
      {"name": "125×75×3.0", "weight": 9.2},
      {"name": "150×100×3.0", "weight": 11.5},
      {"name": "200×100×4.0", "weight": 17.3},
      {"name": "250×150×5.0", "weight": 27.1}
    ]
  },
  "Bolts and Nuts": {
    "image": "images/bolts-nuts.png",
    "designations": [
      {"name": "M6 Bolt", "weight": 0.024},
      {"name": "M8 Bolt", "weight": 0.044},
      {"name": "M10 Bolt", "weight": 0.075},
      {"name": "M12 Bolt", "weight": 0.109},
      {"name": "M16 Bolt", "weight": 0.198},
      {"name": "M20 Bolt", "weight": 0.312},
      {"name": "M24 Bolt", "weight": 0.450},
      {"name": "M6 Nut", "weight": 0.005},
      {"name": "M8 Nut", "weight": 0.010},
      {"name": "M10 Nut", "weight": 0.015},
      {"name": "M12 Nut", "weight": 0.023},
      {"name": "M16 Nut", "weight": 0.043},
      {"name": "M20 Nut", "weight": 0.070},
      {"name": "M24 Nut", "weight": 0.105}
    ]
  }
};

async function fetchDataset() {
  try {
    let fetchPath = "dataset.json";
    const path = window.location.pathname;
    if (path.includes("/about/") || path.includes("/glossary/") || path.includes("/terms/") || path.includes("/privacy/")) {
        fetchPath = "../dataset.json";
    }

    const response = await fetch(fetchPath);
    if (response.ok) {
        const fetchedData = await response.json();
        dataset = fetchedData;
        console.log("Dataset loaded from external file.");
        
        // Re-populate if dropdown exists
        populateShapeDropdown();
    }
  } catch (error) {
    console.warn("Could not fetch external dataset, using embedded fallback.", error);
  }
}

function populateShapeDropdown() {
    const shapeSelect = document.getElementById("shape");
    if (!shapeSelect) return;
    
    // Preserve first option
    const firstOption = shapeSelect.options[0];
    shapeSelect.innerHTML = "";
    if (firstOption) shapeSelect.appendChild(firstOption);

    if (dataset && Object.keys(dataset).length > 0) {
        Object.keys(dataset).forEach(shape => {
            const opt = document.createElement("option");
            opt.value = shape;
            opt.textContent = shape;
            shapeSelect.appendChild(opt);
        });
    }
}

function initCalculator() {
  const shapeSelect = document.getElementById("shape");
  const designationSelect = document.getElementById("designation");
  const imgEl = document.getElementById("shapeImg");
  const resultKg = document.getElementById("resultKg");

  if (!shapeSelect) return;

  populateShapeDropdown();

  shapeSelect.addEventListener("change", () => {
    clearTimeout(sectionCalculationTimer);
    const shape = shapeSelect.value;
    designationSelect.innerHTML = '<option value="">-- Select Designation --</option>';
    if (resultKg) resultKg.textContent = "-";
    if (imgEl) imgEl.style.display = "none";

    if (shape && dataset[shape]) {
      if (imgEl && dataset[shape].image) {
          let imgSrc = dataset[shape].image;
          if (window.location.pathname.includes("/about/") || 
              window.location.pathname.includes("/glossary/") ||
              window.location.pathname.includes("/terms/") ||
              window.location.pathname.includes("/privacy/")) {
              if (!imgSrc.startsWith("../")) imgSrc = "../" + imgSrc;
          }
          imgEl.src = imgSrc;
          imgEl.style.display = "block";
      }

      dataset[shape].designations.forEach(d => {
        const opt = document.createElement("option");
        opt.value = d.name;
        opt.textContent = d.name;
        designationSelect.appendChild(opt);
      });
    }
  });

  designationSelect.addEventListener("change", event => {
    clearTimeout(sectionCalculationTimer);
    const shape = shapeSelect.value;
    const designation = designationSelect.value;
    if (shape && designation && dataset[shape]) {
      const selected = dataset[shape].designations.find(d => d.name === designation);
      if (selected && resultKg) {
        resultKg.textContent = selected.weight + " kg/m";
        // A settled user selection is the completion action for this automatic calculator.
        if (event.isTrusted) {
          sectionCalculationTimer = setTimeout(() => {
            if (shapeSelect.value === shape && designationSelect.value === designation) {
              trackCalculationComplete("sections", [], ["m"], selected.weight,
                shape, [designation]);
            }
          }, 1000);
        }
      }
    }
  });
}

function updateYear() {
    const yearElements = document.querySelectorAll('.year');
    const currentYear = new Date().getFullYear();
    yearElements.forEach(el => {
        el.textContent = currentYear;
    });
}

function setSignupMessage(messageEl, message, type) {
    if (!messageEl) return;

    messageEl.textContent = message;
    messageEl.dataset.state = type;
    messageEl.style.color = type === "error" ? "#b42318" : "#067647";
}

function initSignupForm() {
    const form = document.getElementById("signup-form");
    if (!form) return;

    const emailInput = document.getElementById("signup-email");
    const messageEl = document.getElementById("signup-message");
    const submitButton = form.querySelector('button[type="submit"]');
    const honeypotInput = form.querySelector('input[name="company"]');

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!emailInput || !submitButton) return;

        if (honeypotInput && honeypotInput.value.trim() !== "") {
            form.reset();
            setSignupMessage(messageEl, "Thanks. Your request has been received.", "success");
            return;
        }

        const email = emailInput.value.trim();
        if (!email) {
            setSignupMessage(messageEl, "Enter a valid email address.", "error");
            return;
        }

        if (!CONTACT_FORM_ENDPOINT) {
            setSignupMessage(messageEl, "Signup is not configured yet. Add the Google Apps Script URL in script.js.", "error");
            return;
        }

        submitButton.disabled = true;
        setSignupMessage(messageEl, "Submitting...", "success");

        const payload = new URLSearchParams({
            email,
            page: window.location.pathname,
            submittedAt: new Date().toISOString(),
            source: "kilometrics_signup"
        });

        try {
            const response = await fetch(CONTACT_FORM_ENDPOINT, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
                },
                body: payload
            });

            let result = null;
            const contentType = response.headers.get("content-type") || "";
            if (contentType.includes("application/json")) {
                result = await response.json();
            }

            if (!response.ok || (result && result.status === "error")) {
                throw new Error(result && result.message ? result.message : "Request failed");
            }

            form.reset();
            setSignupMessage(messageEl, "Thanks for signing up. No Spam/Junk we promise!", "success");
        } catch (error) {
            console.error("Signup form submission failed.", error);
            setSignupMessage(messageEl, "Signup failed. Please try again in a moment.", "error");
        } finally {
            submitButton.disabled = false;
        }
    });
}

// Glossary fragments reuse the existing accordion click handler and its animation.
function initGlossaryNavigation(cardHeaders) {
    const index = document.getElementById("index");
    if (!index) return;

    const headersById = new Map(Array.from(cardHeaders, header => [header.id, header]));
    function openFragment() {
        if (!window.location.hash) {
            // Back to the unfragmented index restores its default collapsed state.
            cardHeaders.forEach(header => {
                if (header.classList.contains("active")) header.click();
            });
            return;
        }

        const header = headersById.get(decodeFragment());
        if (!header) return;

        // A repeated index selection must not toggle an already open card closed.
        if (!header.classList.contains("active")) header.click();
        requestAnimationFrame(() => {
            if (headersById.get(decodeFragment()) === header && header.classList.contains("active")) {
                header.parentElement.scrollIntoView({ behavior: "smooth", block: "start", inline: "start" });
            }
        });
    }

    function decodeFragment(hash = window.location.hash) {
        try {
            return decodeURIComponent(hash.slice(1));
        } catch (error) {
            return "";
        }
    }

    index.querySelectorAll('.grid-container a[href^="#"]').forEach(link => {
        link.addEventListener("click", event => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (!headersById.has(decodeFragment(link.hash))) return;
            event.preventDefault();
            if (window.location.hash === link.hash) {
                openFragment();
            } else {
                // Native fragment navigation creates a normal back/forward history entry.
                window.location.hash = link.hash;
            }
        });
    });

    cardHeaders.forEach(header => {
        header.addEventListener("click", event => {
            // Existing label anchors must not clear the fragment after toggling.
            if (event.target.closest('a[href="#"]')) event.preventDefault();
        });
    });
    window.addEventListener("hashchange", openFragment);
    openFragment();
}

document.addEventListener("DOMContentLoaded", function () {
    updateYear();
    
    // Start fetching
    fetchDataset();
    initSignupForm();

    const defaultTab = document.getElementById("defaultOpen");
    if (defaultTab) {
        defaultTab.click(); 
        initCalculator();
    }
    
    // 3. Accordion Logic (Legacy preserved)
    const cardHeaders = document.querySelectorAll('.card_header');
    cardHeaders.forEach(header => {
        header.addEventListener('click', function () {
            // Close all other cards first
            document.querySelectorAll('.card_header.active').forEach(h => {
                if (h !== this) {
                    h.classList.remove('active');
                    h.querySelector('span').style.transform = 'none';
                    const c = h.parentElement.querySelector('.card_content');
                    if (c) c.style.display = 'none';
                }
            });

            // Toggle current
            const content = this.nextElementSibling; // content is sibling in updated HTML logic or parent search? 
            // In original script it was: var card_content = this.nextElementSibling;
            // In the snippet I viewed earlier (Step 40), it had:
            // const content = this.parentElement.querySelector('.card_content');
            // Let's stick to the modern one from Step 40 finding.
            
            const cardContent = this.parentElement.querySelector('.card_content');
            const span = this.querySelector('span');
            
            this.classList.toggle('active');
            if (this.classList.contains('active')) {
                if(cardContent) cardContent.style.display = 'block'; // Was flex in legacy? Style.css says?
                // Step 40 snippet: if (c) c.style.display = 'none';
                // Original legacy used flex/none toggle.
                // Step 40: card_content.style.display = 'flex' (legacy loop).
                // But my Step 40 view showed Logic Consolidated in DOMContentLoaded which used:
                // const content = this.parentElement.querySelector('.card_content'); 
                
                // Let's use 'block' or 'flex' based on css. 
                // Usually block is safer unless flex is required for layout.
                if(cardContent) cardContent.style.display = 'flex'; // Consistent with legacy
                if(span) span.style.transform = 'rotate(45deg)'; // Assuming X transformation
            } else {
                if(cardContent) cardContent.style.display = 'none';
                if(span) span.style.transform = 'none';
            }
        });
    });
    initGlossaryNavigation(cardHeaders);
});

//hiding email from bots
document.addEventListener("DOMContentLoaded", function () {
  const user = "info";
  const domain = "kilometrics.net";
  const email = user + "@" + domain;

  const emailLink = document.getElementById("emailLink");
  if (emailLink) {
    emailLink.setAttribute("href", "mailto:" + email);
  }

  const emailText = document.getElementById("emailText");
  if (emailText) {
    emailText.textContent = email;
  }
});
