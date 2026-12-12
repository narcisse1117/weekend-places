// data/places.json 을 읽어 지역 버튼, 장소 카드, 지도 표시를 보여 준다.
// 카드와 지도 표시는 같은 번호를 쓰고, 한쪽을 누르면 다른 쪽도 강조된다.
const regionsEl = document.getElementById("regions");
const cardsEl = document.getElementById("cards");
const statusEl = document.getElementById("status");
const mapEl = document.getElementById("map");
const mapNoteEl = document.getElementById("map-note");

const KOREA_VIEW = { center: [36.4, 127.9], zoom: 7 }; // 장소가 없을 때 보여 줄 전국 지도

let places = [];
let map = null;
let markerLayer = null;
let shown = []; // 지금 화면에 있는 장소: { place, card, marker }

async function start() {
  setupMap();
  try {
    const res = await fetch("data/places.json");
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    places = data.places;
    drawRegionButtons(data.regions);
    selectRegion(data.regions[0]);
  } catch (err) {
    statusEl.textContent = "여행지 정보를 불러오지 못했어요. 잠시 후 다시 열어 주세요.";
    console.error(err);
  }
}

// ---------- 지도 ----------
function setupMap() {
  if (!window.L) {
    // 인터넷이 끊겼거나 지도 파일을 못 받으면 카드만 보여 준다.
    mapEl.hidden = true;
    mapNoteEl.hidden = false;
    mapNoteEl.textContent = "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.";
    return;
  }
  map = L.map(mapEl, { scrollWheelZoom: false }).setView(KOREA_VIEW.center, KOREA_VIEW.zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자',
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
}

function hasLocation(place) {
  return Number.isFinite(place.lat) && Number.isFinite(place.lng);
}

function makeMarker(place, number) {
  const icon = L.divIcon({
    className: "pin-icon",
    html: `<span class="num">${number}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
  const marker = L.marker([place.lat, place.lng], { icon, title: place.name, alt: place.name });
  marker.bindPopup(makePopup(place));
  return marker;
}

function makePopup(place) {
  const box = document.createElement("div");
  const name = document.createElement("div");
  name.className = "popup-name";
  name.textContent = place.name;
  const kind = document.createElement("div");
  kind.className = "popup-kind";
  kind.textContent = place.kind;
  box.append(name, kind);
  return box;
}

function fitToShown() {
  if (!map) return;
  const points = shown.filter((s) => s.marker).map((s) => [s.place.lat, s.place.lng]);
  if (points.length === 0) {
    map.setView(KOREA_VIEW.center, KOREA_VIEW.zoom);
  } else if (points.length === 1) {
    map.setView(points[0], 14);
  } else {
    map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }
}

// ---------- 지역 버튼 ----------
function drawRegionButtons(regions) {
  for (const region of regions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = region;
    btn.dataset.region = region;
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => selectRegion(region));
    regionsEl.appendChild(btn);
  }
}

function selectRegion(region) {
  for (const btn of regionsEl.querySelectorAll("button")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.region === region));
  }

  cardsEl.replaceChildren();
  if (markerLayer) markerLayer.clearLayers();
  shown = [];

  const list = places.filter((p) => p.region === region);
  statusEl.textContent = list.length === 0
    ? `${region} 여행지는 아직 준비 중이에요.`
    : `${region}에서 갈 만한 곳 ${list.length}곳 · 카드를 누르면 지도에서 보여 드려요`;

  list.forEach((place, i) => {
    const number = i + 1;
    const card = makeCard(place, number);
    cardsEl.appendChild(card);

    let marker = null;
    if (map && hasLocation(place)) {
      marker = makeMarker(place, number).addTo(markerLayer);
      marker.on("click", () => activate(i, { fromMap: true }));
    }
    card.querySelector(".card-main").addEventListener("click", () => activate(i, { fromMap: false }));
    card.querySelector(".card-photo img")?.addEventListener("click", () => activate(i, { fromMap: false }));
    shown.push({ place, card, marker });
  });

  if (map) {
    map.invalidateSize();
    fitToShown();
  }
}

// ---------- 카드 ----------
function makeCard(place, number) {
  const card = document.createElement("article");
  card.className = "card";

  const main = document.createElement("button");
  main.type = "button";
  main.className = "card-main";
  main.setAttribute("aria-label", `${number}번 ${place.name}, 지도에서 보기`);

  const top = document.createElement("span");
  top.className = "card-top";
  const num = document.createElement("span");
  num.className = "num";
  num.textContent = number;
  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = place.kind;
  top.append(num, kind);

  const name = document.createElement("span");
  name.className = "card-name";
  name.textContent = place.name;

  const desc = document.createElement("span");
  desc.className = "card-desc";
  desc.textContent = place.desc;

  main.append(top, name, desc);

  const link = document.createElement("a");
  link.className = "card-source";
  link.href = place.source;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "참고 자료 보기 ↗";

  const photo = makePhoto(place);
  if (photo) card.append(photo);
  card.append(main, link);
  return card;
}

// ---------- 카드 사진 ----------
// 위키미디어 공용 사진이면 그 파일 설명 페이지(저작자·이용 조건)를 출처로 연결한다.
function commonsPage(url) {
  const m = url.match(/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/);
  return m ? `https://commons.wikimedia.org/wiki/File:${m[1]}` : null;
}

function makePhoto(place) {
  if (!place.image) return null;

  const figure = document.createElement("figure");
  figure.className = "card-photo";

  const img = document.createElement("img");
  img.src = place.image;
  img.alt = place.name;
  img.loading = "lazy";
  img.decoding = "async";
  // 사진을 못 불러오면 사진 칸을 통째로 빼서 사진 없는 카드 모양으로 둔다.
  img.addEventListener("error", () => figure.remove());
  figure.append(img);

  const page = commonsPage(place.image);
  const isSketch = place.image.startsWith("images/");
  if (page || isSketch) {
    const credit = document.createElement("figcaption");
    credit.className = "photo-credit";
    if (page) {
      const a = document.createElement("a");
      a.href = page;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "사진 출처 ↗";
      a.setAttribute("aria-label", `${place.name} 사진의 출처와 이용 조건 보기`);
      credit.append(a);
    } else {
      credit.textContent = "임시 그림";
    }
    figure.append(credit);
  }
  return figure;
}

// ---------- 카드 ↔ 지도 강조 ----------
function activate(index, { fromMap }) {
  shown.forEach((s, i) => {
    const on = i === index;
    s.card.classList.toggle("is-active", on);
    if (s.marker) {
      s.marker.getElement()?.classList.toggle("is-active", on);
      s.marker.setZIndexOffset(on ? 1000 : 0);
    }
  });

  const { card, marker } = shown[index];
  if (fromMap) {
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } else if (marker) {
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 13));
    marker.openPopup();
  }
}

start();
