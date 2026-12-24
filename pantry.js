// ===== Výber surovín: "Čo mám doma" =====
// Suroviny, z ktorých sa dá vyberať. Každá má kľúčové slová (regulárne výrazy),
// podľa ktorých sa automaticky nájde v zozname surovín receptu.
const PANTRY = [
  {id:"kuracie", label:"🍗 Kuracie mäso", re:/kurac|krídel/i},
  {id:"mlete", label:"🥩 Mleté mäso", re:/mlet\S*\s+(hovädz|bravč|jahňac|mäs|steak)/i},
  {id:"hovadzie", label:"🐄 Hovädzie", re:/hovädz/i},
  {id:"sunka", label:"🥓 Šunka / slanina", re:/šunk|slanin|salám|morčac/i},
  {id:"ryba", label:"🐟 Ryba", re:/ryb|losos|tresk|tuniak/i},
  {id:"krevety", label:"🦐 Krevety", re:/krevet/i},
  {id:"vajcia", label:"🥚 Vajcia", re:/vajc|vajec|žĺt|bielk/i},
  {id:"syr", label:"🧀 Syr", re:/syr|mozzarell|parmez|cheddar|eidam|pecorin|gorgonzol|gouda|burrat|provolone/i},
  {id:"mlieko", label:"🥛 Mlieko / smotana / jogurt", re:/mliek|smotan|jogurt|cmar|mascarpone/i},
  {id:"cestoviny", label:"🍝 Cestoviny", re:/cestovin|špaget|linguine|kolien|lasag|penne|tagliatelle|fusilli|tonnarelli/i},
  {id:"ryza", label:"🍚 Ryža", re:/\d+\s*g\s+(\w+\s+)?ryže|ryža|ryže \(|ryžu/i},
  {id:"rezance", label:"🍜 Rezance", re:/rezanc|udon|ramen/i},
  {id:"zemiaky", label:"🥔 Zemiaky / hranolky", re:/zemiak|hranol/i},
  {id:"tortily", label:"🌯 Tortily", re:/tortil/i},
  {id:"pecivo", label:"🥖 Chlieb / pečivo", re:/chlieb|chleba|žeml|baget|toast|ciabatt/i},
  {id:"cesto", label:"🥐 Lístkové / pizza cesto", re:/lístkov|pizza cest/i},
  {id:"muka", label:"🌾 Múka", re:/múk/i},
  {id:"paradajky", label:"🍅 Paradajky", re:/paradaj|pasat/i},
  {id:"paprika", label:"🫑 Paprika (zelenina)", re:/\d\s+(červen\w*\s+|zelen\w*\s+)?papri[kc]|papriky \(/i},
  {id:"cibula", label:"🧅 Cibuľa", re:/cibu/i},
  {id:"huby", label:"🍄 Huby", re:/hub|šampi/i},
  {id:"avokado", label:"🥑 Avokádo", re:/avokád/i},
  {id:"fazula", label:"🫘 Fazuľa", re:/fazu/i},
  {id:"kukurica", label:"🌽 Kukurica", re:/kukuric[ae]\b|plechovky kukurice/i},
  {id:"zelenina", label:"🥬 Zelenina (mrkva, uhorka, kapusta…)", re:/kapust|špenát|uhork|mrkv|cuket|šalát|pak choi|edamame|hrášok/i},
  {id:"ovocie", label:"🍓 Ovocie / banány", re:/banán|jahod|ovoc|čučoried|mango|lesné plody/i},
  {id:"cokolada", label:"🍫 Čokoláda / kakao", re:/čokolád|kaka|nutell/i}
];

// Všetky recepty v jednom zozname (hlavné + záložné), bez duplicít.
let ALL_RECIPES = null;
function allRecipes(){
  if(ALL_RECIPES) return ALL_RECIPES;
  const list = [], seen = new Set();
  const add = (name, emoji, r) => {
    if(seen.has(name)) return; seen.add(name);
    const [time, serv, diff, ing, steps, tip] = r;
    // vývary nerátame ako mäso/zeleninu (kurací vývar ≠ kuracie mäso)
    const text = ing.filter(x => !/vývar/i.test(x)).join(" | ");
    const tags = PANTRY.filter(p => p.re.test(text)).map(p => p.id);
    list.push({name, emoji, time, serv, diff, ing, steps, tip, tags});
  };
  for(const c in RECIPES) for(const k in RECIPES[c]){
    const r = RECIPES[c][k];
    add(r[0], MEALS[c][k][1], r.slice(1));
  }
  for(const c in MEALS) for(const k in MEALS[c]){
    MEALS[c][k][4].forEach(n => { if(BRECIPES[n]) add(n, "🍽️", BRECIPES[n]); });
  }
  if(typeof EXTRA_RECIPES !== "undefined") EXTRA_RECIPES.forEach(r => add(r.name, r.emoji || "🍽️", [r.time, r.serv, r.diff, r.ing, r.steps, r.tip]));
  ALL_RECIPES = list;
  return list;
}

// Vykreslí výber surovín + zoznam jedál do daného kontajnera.
function renderPantry(container){
  const selected = new Set();
  container.innerHTML = `
    <input type="search" class="pt-search" placeholder="🔎 Hľadaj recept podľa názvu (napr. kari, palacinky…)">
    <p class="pt-hint">…alebo klikni na suroviny, ktoré máš doma alebo na ktoré máš chuť:</p>
    <div class="pt-chips"></div>
    <div class="pt-bar"><span class="pt-count"></span><button type="button" class="pt-clear">Zrušiť výber</button></div>
    <div class="pt-results"></div>`;
  const chips = container.querySelector(".pt-chips");
  const results = container.querySelector(".pt-results");
  const count = container.querySelector(".pt-count");
  const search = container.querySelector(".pt-search");
  let limit = 30;
  const norm = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  search.addEventListener("input", () => { limit = 30; update(); });
  container.querySelector(".pt-clear").onclick = () => {
    selected.clear(); search.value = ""; chips.querySelectorAll("button").forEach(b => b.classList.remove("on")); update();
  };
  PANTRY.forEach(p => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = p.label;
    b.onclick = () => { selected.has(p.id) ? selected.delete(p.id) : selected.add(p.id); b.classList.toggle("on"); limit = 30; update(); };
    chips.appendChild(b);
  });

  function update(){
    results.innerHTML = "";
    const q = norm(search.value.trim());
    if(!selected.size && !q){ count.textContent = `V databáze je ${allRecipes().length} receptov`; return; }
    const scored = allRecipes().filter(r => !q || norm(r.name).includes(q)).map(r => {
      const have = r.tags.filter(t => selected.has(t)).length;
      const missing = r.tags.length - have;
      return {r, have, missing};
    }).filter(x => !selected.size || x.have > 0)
      .sort((a,b) => b.have - a.have || a.missing - b.missing);
    count.textContent = scored.length ? `Našli sme ${scored.length} ${scored.length===1?"jedlo":scored.length<5?"jedlá":"jedál"}` : "Nič sme nenašli — skús pridať ďalšie suroviny";
    scored.slice(0, limit).forEach(({r, have, missing}) => {
      const card = document.createElement("div"); card.className = "pt-card";
      const head = document.createElement("button"); head.type = "button"; head.className = "pt-head";
      const usedLabels = PANTRY.filter(p => selected.has(p.id) && r.tags.includes(p.id)).map(p => p.label.split(" ").slice(1).join(" "));
      head.innerHTML = `<span class="pt-emoji"></span><span class="pt-info"><b></b><small></small></span><span class="pt-chev">⌄</span>`;
      head.querySelector(".pt-emoji").textContent = r.emoji;
      head.querySelector("b").textContent = r.name;
      head.querySelector("small").textContent = selected.size
        ? `⏱ ${r.time} · použiješ: ${usedLabels.join(", ")}` + (missing ? ` · treba ešte ${missing} ďalš${missing===1?"iu surovinu":missing<5?"ie suroviny":"ích surovín"}` : " · máš všetko hlavné ✅")
        : `⏱ ${r.time} · ${r.diff}`;
      const body = document.createElement("div"); body.className = "pt-body rbody flat";
      head.onclick = () => {
        const open = card.classList.toggle("open");
        if(open && !body.childNodes.length) fillRecipe(body, r.time, r.serv, r.diff, r.ing, r.steps, r.tip, "");
      };
      card.appendChild(head); card.appendChild(body); results.appendChild(card);
    });
    if(scored.length > limit){
      const more = document.createElement("button"); more.type = "button"; more.className = "btn btn-ghost btn-sm pt-more";
      more.textContent = `Zobraziť ďalšie (${scored.length - limit})`;
      more.onclick = () => { limit += 30; update(); };
      results.appendChild(more);
    }
  }
  update();
}

// Napojenie na stránku
document.addEventListener("DOMContentLoaded", () => {
  const pBtn = document.getElementById("pantryBtn");
  if(pBtn) pBtn.onclick = () => { renderPantry(document.getElementById("pantryMain")); show("pantry"); };
  const pBack = document.getElementById("pantryBack");
  if(pBack) pBack.onclick = () => show("intro");
  const det = document.getElementById("pantryInResult");
  if(det) det.addEventListener("toggle", () => {
    const box = document.getElementById("pantryResultBox");
    if(det.open && !box.childNodes.length) renderPantry(box);
  });
});
