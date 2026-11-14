let backgroundColor = '#F5F5F5';
let accentColor = '#66A9ED';
let textColor = '#1A1A1A';
let mutedColor = '#9A9A9A';

const speciesColors = {
  Adelie: '#66A9ED',
  Chinstrap: '#FFE14D',
  Gentoo: '#781d8f'
};

// Colonne numeriche del dataset = ognuna diventa un raggio del glifo 
const metrics = ['culmen_length_mm', 'culmen_depth_mm', 'flipper_length_mm', 'body_mass_g'];

let data;
let mins = [];      // valore minimo di ogni colonna (centro)
let maxs = [];      // valore massimo di ogni colonna 
let order = [];     // ordine di visualizzazione delle righe, raggruppate per specie
let grid = {};      // dimensioni calcolate della griglia
let hoveredRow = -1; // indice del pinguino sotto il mouse (-1 = nessuno)

async function setup() {
  createCanvas(windowWidth, windowHeight);

  // Tolgo il margine di default della pagina e riporto la vista in alto
  document.body.style.margin = "0";
  window.scrollTo(0, 0);

  // CSV; "header" usa la prima riga come nomi delle colonne
  data = await loadTable("assets/penguins_size.csv", ",", "header");

  computeScales(); // calcola il valore minimo e massimo di ogni misura
  computeOrder(); // crea elenco pinguini divisi per specie
  computeGrid();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  computeGrid();
}

// Legge una cella come numero (NA diventano nulle)
function readValue(row, column) {
  let v = parseFloat(data.getString(row, column));
  return isNaN(v) ? null : v;
}

// Calcola minimo e massimo di ogni colonna
function computeScales() {
  for (let m = 0; m < metrics.length; m++) {
    let values = [];
    for (let r = 0; r < data.getRowCount(); r++) {
      let v = readValue(r, metrics[m]);
      if (v !== null) values.push(v);
    }
    mins[m] = min(values);
    maxs[m] = max(values);
  }
}

// Crea elenco pinguini divisi per specie
function computeOrder() {
  const rank = { Adelie: 0, Chinstrap: 1, Gentoo: 2 };
  order = [];
  for (let r = 0; r < data.getRowCount(); r++) order.push(r);
  order.sort((a, b) => {
    let ra = rank[data.getString(a, 'species')] ?? 3;
    let rb = rank[data.getString(b, 'species')] ?? 3;
    return ra - rb || a - b;
  });
}

// Calcola della griglia
function computeGrid() {
  // Area disponibile: lascio spazio alla barra in alto, al titolo e alla legenda
  let x0 = 40, y0 = 170;
  let w = width - 80;
  let h = height - 170 - 110; 
  let n = order.length; // n. pinguini

  // Scelgo le colonne in modo che la griglia abbia le proporzioni dell'area
  let cols = ceil(sqrt(n * w / h)); 
  let rows = ceil(n / cols);
  let cell = min(w / cols, h / rows);

  grid = {
    cols: cols,
    cell: cell,
    startX: x0 + (w - cols * cell) / 2,   // centra la griglia orizzontalmente
    startY: y0 + (h - rows * cell) / 2,   // centra la griglia verticalmente
    rMax: cell * 0.42,                    // raggio massimo del glifo 
    rMin: cell * 0.15                     // raggio minimo del glifo
  };
}

function draw() {
  background(backgroundColor);
  drawHeader();

  hoveredRow = -1;
  let g = grid;

  for (let i = 0; i < order.length; i++) {
    let row = order[i];

    // Centro del glifo: colonna e riga nella griglia
    let cx = g.startX + (i % g.cols) * g.cell + g.cell / 2;
    let cy = g.startY + floor(i / g.cols) * g.cell + g.cell / 2;

    // Se il mouse è sulla cella, questo pinguino è quello attivo
    if (dist(mouseX, mouseY, cx, cy) < g.cell / 2) {
      hoveredRow = row;
    }

    drawGlyph(row, cx, cy, g.rMin, g.rMax);

    // Evidenzia il glifo attivo con un anello
    if (row === hoveredRow) {
      noFill();
      stroke(accentColor);
      strokeWeight(2);
      circle(cx, cy, g.cell * 0.9);
      strokeWeight(1);
    }
  }

  // Cambia il cursore quando è sopra un glifo
  cursor(hoveredRow >= 0 ? HAND : ARROW);

  drawFooter();
  if (hoveredRow >= 0) drawTooltip();
}

// Disegna glifo: poligono con un vertice per ogni misura
function drawGlyph(row, cx, cy, rMin, rMax) {
  let species = data.getString(row, 'species');
  let base = color(speciesColors[species] ?? '#999999');

  // Cerchio guida glifo
  noFill();
  stroke('#DADADA');
  strokeWeight(1);
  circle(cx, cy, rMax * 2);

  let points = [];
  for (let m = 0; m < metrics.length; m++) {
    // Angolo del raggio: il primo parte da sopra e procede in senso orario
    let angle = -HALF_PI + m * TWO_PI / metrics.length;

    // Raggio guida 
    line(cx, cy, cx + cos(angle) * rMax, cy + sin(angle) * rMax);

    // Distanza dal centro proporzionale al valore (scala min-max)
    let v = readValue(row, metrics[m]);
    let r = rMin;   // se il dato manca, il vertice resta al centro
    if (v !== null) {
      r = map(v, mins[m], maxs[m], rMin, rMax);
    }
    points.push({ x: cx + cos(angle) * r, y: cy + sin(angle) * r });
  }

  // Poligono riempito con il colore della specie
  fill(red(base), green(base), blue(base), 150);
  stroke(textColor);
  strokeWeight(1);
  beginShape();
  for (let p of points) vertex(p.x, p.y);
  endShape(CLOSE);

  // Segno sesso
  drawSexMarker(data.getString(row, 'sex'), cx, cy, rMin * 1.6);
}

// Indicatore sesso
function drawSexMarker(sex, cx, cy, d) {
  strokeWeight(1.5);
  if (sex === 'MALE') {
    fill(textColor);
    stroke(textColor);
  } else if (sex === 'FEMALE') {
    fill(backgroundColor);
    stroke(textColor);
  } else {
    noFill();
    stroke(mutedColor);
  }
  circle(cx, cy, d);
  strokeWeight(1);
}

function drawHeader() {
  noStroke();
  textAlign(LEFT, TOP);
  fill(textColor);
  textSize(28);
  textStyle(BOLD);
  text("Pinguini di Palmer", 40, 70);

  textStyle(NORMAL);
  textSize(14);
  fill(mutedColor);
  text(order.length + " individui  -->  clicca un glifo per vedere il dettaglio", 40, 112);
}

// Legenda
function drawFooter() {
  let y = height - 70;
  textAlign(LEFT, CENTER);
  textSize(13);

  // Specie
  let x = 40;
  for (let name of Object.keys(speciesColors)) {
    fill(speciesColors[name]);
    stroke(textColor);
    strokeWeight(1);
    rect(x, y - 7, 14, 14, 3);
    noStroke();
    fill(textColor);
    text(name, x + 22, y);
    x += 130;
  }

  // Sesso
  let sexes = [['MALE', 'Maschio'], ['FEMALE', 'Femmina'], ['NA', 'Non rilevato']];
  for (let [code, label] of sexes) {
    drawSexMarker(code, x + 6, y, 12);
    noStroke();
    fill(textColor);
    text(label, x + 18, y);
    x += 120;
  }
}

// Etichetta vicino al mouse 
function drawTooltip() {
  let label = data.getString(hoveredRow, 'species') + ", " + data.getString(hoveredRow, 'island');
  textSize(13);
  textAlign(LEFT, CENTER);
  let w = textWidth(label) + 16;
  noStroke();
  fill(textColor);
  rect(mouseX + 12, mouseY - 26, w, 24, 4);
  fill(backgroundColor);
  text(label, mouseX + 20, mouseY - 14);
}

// Aprire pagina di dettaglio
function mousePressed() {
  if (hoveredRow >= 0) {
    window.location.href = "detail.html?id=" + hoveredRow;
  }
}