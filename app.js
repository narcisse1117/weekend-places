// data/places.json 을 읽어 지역 버튼과 장소 카드를 보여 준다.
const regionsEl = document.getElementById("regions");
const cardsEl = document.getElementById("cards");
const statusEl = document.getElementById("status");

let places = [];

async function start() {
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

  const list = places.filter((p) => p.region === region);
  cardsEl.replaceChildren();

  if (list.length === 0) {
    statusEl.textContent = `${region} 여행지는 아직 준비 중이에요.`;
    return;
  }

  statusEl.textContent = `${region}에서 갈 만한 곳 ${list.length}곳`;
  for (const place of list) {
    cardsEl.appendChild(makeCard(place));
  }
}

function makeCard(place) {
  const card = document.createElement("article");
  card.className = "card";

  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = place.kind;

  const name = document.createElement("h2");
  name.textContent = place.name;

  const desc = document.createElement("p");
  desc.textContent = place.desc;

  const link = document.createElement("a");
  link.href = place.source;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "참고 자료 보기";

  card.append(kind, name, desc, link);
  return card;
}

start();
