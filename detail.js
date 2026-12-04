let backgroundColor = '#F5F5F5';
let accentColor = '#66A9ED';
let textColor = '#1A1A1A';
let mutedColor = '#9A9A9A';

const speciesColors = {
  Adelie: '#66A9ED',
  Chinstrap: '#FFE14D',
  Gentoo: '#781d8f',
};

const metrics = ['culmen_length_mm', 'culmen_depth_mm', 'flipper_length_mm', 'body_mass_g'];
const metricLabels = ['Lunghezza becco', 'Profondità becco', 'Lunghezza pinna', 'Massa corporea'];
const metricUnits = ['mm', 'mm', 'mm', 'g'];
const metricDecimals = [1, 1, 0, 0];

let data;
let mins = [];
let maxs = [];
let rowId;          // indice della riga passato nell'URL (?id=...)
let validRow = false;
let backButton = { x: 40, y: 70, w: 170, h: 36 };

async function setup() {
  createCanvas(windowWidth, windowHeight);

  // Tolgo il margine di default della pagina e riporto la vista in alto
  document.body.style.margin = "0";
  window.scrollTo(0, 0);

  data = await loadTable("assets/penguins_size.csv", ",", "header");

  // Legge il parametro "id" dall'URL
  let params = getURLParams();
  rowId = Number(params.id);

  // Verifica che l'id sia un numero valido e corrisponda a una riga del CSV
  validRow = Number.isInteger(rowId) && rowId >= 0 && rowId < data.getRowCount();

  computeScales();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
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

function draw() {
  background(backgroundColor);
  drawBackButton();

  // Se l'id non è valido, mostro un messaggio
  if (!validRow) {
    fill(textColor);
    noStroke();
    textSize(18);
    textAlign(LEFT, TOP);
    text("Pinguino non trovato", 40, 100);
    return;
  }

  drawTitle();
  drawBigGlyph();
  drawLegend();
}

// Pulsante indietro
function drawBackButton() {
  let b = backButton;
  let over = mouseX > b.x && mouseX < b.x + b.w && mouseY > b.y && mouseY < b.y + b.h;

  // Solo la scritta: il colore cambia quando ci passo sopra il mouse
  noStroke();
  fill(over ? accentColor : textColor);
  textSize(14);
  textAlign(LEFT, CENTER);
  text("<-- Indietro", b.x, b.y + b.h / 4);

  cursor(over ? HAND : ARROW);
}

// Titolo
function drawTitle() {
  let species = data.getString(rowId, 'species');
  let island = data.getString(rowId, 'island');

  noStroke();
  fill(textColor);
  textAlign(LEFT, TOP);
  textSize(34);
  textStyle(BOLD);
  text(species, 40, 135);

  textStyle(NORMAL);
  textSize(16);
  fill(mutedColor);
  text("Individuo #" + rowId + ", isola " + island, 40, 182);
}

// Glifo
function drawBigGlyph() {
  let cx = width * 0.33;
  let cy = height * 0.58;
  let rMax = min(width * 0.2, height * 0.28);
  let rMin = rMax * 0.12;

  let species = data.getString(rowId, 'species');
  let base = color(speciesColors[species] ?? '#999999');

  // Cerchio guida
  noFill();
  stroke('#DADADA');
  strokeWeight(1);
  circle(cx, cy, rMax * 2);

  // Calcolo vertici e disegno raggi guida
  let points = [];
  for (let m = 0; m < metrics.length; m++) {
    let angle = -HALF_PI + m * TWO_PI / metrics.length;
    line(cx, cy, cx + cos(angle) * rMax, cy + sin(angle) * rMax);

    let v = readValue(rowId, metrics[m]);
    let r = rMin; // dato mancante = vertice al centro
    if (v !== null) {
      r = map(v, mins[m], maxs[m], rMin, rMax);
    }
    points.push({ x: cx + cos(angle) * r, y: cy + sin(angle) * r, v: v, angle: angle });
  }

  // Poligono del colore della specie
  fill(red(base), green(base), blue(base), 150);
  stroke(textColor);
  strokeWeight(1.5);
  beginShape();
  for (let p of points) vertex(p.x, p.y);
  endShape(CLOSE);

  // Punto su ogni vertice per leggere meglio il valore
  noStroke();
  fill(textColor);
  for (let p of points) {
    if (p.v !== null) circle(p.x, p.y, 7);
  }

  // Marcatore sesso 
  drawSexMarker(data.getString(rowId, 'sex'), cx, cy, rMax * 0.18);

  // Etichetta fuori da ogni raggio
  for (let m = 0; m < metrics.length; m++) {
    let p = points[m];
    let angle = -HALF_PI + m * TWO_PI / metrics.length;
    let lx = cx + cos(angle) * (rMax + 30);
    let ly = cy + sin(angle) * (rMax + 30);

    // Allineo il testo in base alla posizione del raggio attorno al glifo
    let h = cos(angle) > 0.5 ? LEFT : cos(angle) < -0.5 ? RIGHT : CENTER;
    let vert = sin(angle) < -0.5 ? BOTTOM : sin(angle) > 0.5 ? TOP : CENTER;

    let valueText = points[m].v === null ? "dato mancante" : formatValue(points[m].v, m);
    noStroke();
    fill(textColor);
    textSize(13);
    textAlign(h, vert);
    text(metricLabels[m] + "\n" + valueText, lx, ly);
  }
}

// Legenda
function drawLegend() {
  let x = width * 0.62;
  let w = width - x - 40;
  let y = 150;

  let species = data.getString(rowId, 'species');
  let sex = data.getString(rowId, 'sex');
  const sexLabels = { MALE: 'Maschio', FEMALE: 'Femmina', NA: 'Non rilevato' };

  // Specie
  sectionTitle("Specie", x, y);
  y += 30;
  legendRow(x, y, 'swatch', speciesColors[species] ?? '#999999', species);
  y += 50;

  // Sesso
  sectionTitle("Sesso", x, y);
  y += 30;
  legendRow(x, y, 'marker', sex, sexLabels[sex] ?? 'Non rilevato');
  y += 60;

  // Come si legge 
  sectionTitle("Come leggere il glifo", x, y);
  y += 30;
  noStroke();
  fill(textColor);
  textSize(15);
  textLeading(22);
  textAlign(LEFT, TOP);
  let howTo = "Ogni raggio è una misura. Il centro corrisponde al valore minimo del dataset, il cerchio grigio al massimo. Più il vertice è lontano dal centro, più quel valore è alto. Un vertice al centro indica un dato mancante.";
  text(howTo, x, y, w);
  y += 110;

  // Intervallo min-max 
  sectionTitle("Intervallo valori min. - max.", x, y);
  y += 30;
  textSize(15);
  textAlign(LEFT, CENTER);
  for (let m = 0; m < metrics.length; m++) {
    noStroke();
    fill(textColor);
    text(metricLabels[m] + ": " + formatValue(mins[m], m) + " – " + formatValue(maxs[m], m), x, y);
    y += 26;
  }
}

// type = swatch per il colore della specie, marker per il sesso
function legendRow(x, y, type, value, label) {
  const size = 14;

  if (type === 'swatch') {
    fill(value);
    stroke(textColor);
    strokeWeight(1.5);
    rect(x, y - size / 2, size, size, 3);
  } else {
    drawSexMarker(value, x + size / 2, y, size);
  }

  // Testo
  noStroke();
  fill(textColor);
  textSize(16);
  textStyle(BOLD);
  textAlign(LEFT, CENTER);
  text(label, x + size + 12, y);
  textStyle(NORMAL);
}

// Titoli di sezione
function sectionTitle(label, x, y) {
  noStroke();
  fill(mutedColor);
  textSize(12);
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  text(label.toUpperCase(), x, y);
  textStyle(NORMAL);
}

// Formatta un valore con il numero di decimali e l'unità corretti
function formatValue(v, m) {
  return v.toFixed(metricDecimals[m]) + " " + metricUnits[m];
}

// Marcatore del sesso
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

// Tornare indietro
function mousePressed() {
  let b = backButton;
  if (mouseX > b.x && mouseX < b.x + b.w && mouseY > b.y && mouseY < b.y + b.h) {
    window.location.href = "index.html";
  }
}