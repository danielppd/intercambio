// ===================== O QUE VOCÊ EDITA =====================

// true: espaços de foto vazios aparecem tracejados, com o nome do arquivo esperado.
// false: espaços vazios somem, e seções que ficarem sem nenhuma foto somem junto.
// Troque para false antes de divulgar o link. Para só espiar a versão pública, abra com ?publico no endereço.
const RASCUNHO = false && !location.search.includes("publico");

const CHAVE_PIX = "85997334060";

const TEXTO_WHATSAPP =
  "O Daniel foi aprovado para um semestre de intercâmbio na Holanda e abriu uma vaquinha para completar os custos do começo. Qualquer valor ajuda, e compartilhar também: ";

// Montes de fotos da galeria. As fotos ficam em assets/img/ com o nome prefixo-1.jpg, prefixo-2.jpg...
// Para ter mais fotos num monte, aumente "fotos" e salve os arquivos.
const ALBUNS = [
  { nome: "Família", prefixo: "familia", fotos: 5 },
  { nome: "Inteli", prefixo: "inteli", fotos: 6 },
  { nome: "Estágios", prefixo: "estagio", fotos: 4 },
];

// ============================================================

document.documentElement.classList.toggle("rascunho", RASCUNHO);

// Galeria: cada álbum é um monte de fotos empilhadas
document.getElementById("albuns").innerHTML = ALBUNS.map(
  (a) => `
  <div class="pilha">
    <div class="monte" role="button" tabindex="0" data-nome="${a.nome}">
      ${Array.from({ length: a.fotos }, (_, i) => {
        const arq = `${a.prefixo}-${i + 1}.jpg`;
        return `<figure class="foto" data-vaga="${a.nome}, foto ${i + 1}" data-arquivo="${arq}"><img src="assets/img/${arq}" alt="${a.nome}, foto ${i + 1}"></figure>`;
      }).join("")}
    </div>
    <div class="pilha-legenda"><b>${a.nome}</b><span class="num" data-conta></span></div>
  </div>`
).join("");

// Fotos ainda não enviadas viram espaço reservado (ou somem, fora do rascunho)
const checagens = [...document.querySelectorAll("figure[data-arquivo] img")].map((img) => {
  const some = () => {
    const fig = img.parentElement;
    img.remove();
    if (!RASCUNHO && fig.closest(".monte")) fig.remove();
    else fig.classList.add("vaga");
  };
  return fetch(img.getAttribute("src"), { method: "HEAD" }).then((r) => r.ok || some()).catch(some);
});

// Clique no monte: a foto da frente sai e vai para o fim da fila
Promise.all(checagens).then(() => {
  document.querySelectorAll(".monte").forEach((monte) => {
    const fotos = [...monte.children];
    const conta = monte.parentElement.querySelector("[data-conta]");
    if (!fotos.length) return monte.parentElement.remove();
    let frente = 0;
    const arruma = () => {
      fotos.forEach((f, i) => (f.dataset.pos = (i - frente + fotos.length) % fotos.length));
      conta.textContent = `${frente + 1}/${fotos.length}`;
      monte.setAttribute("aria-label", `${monte.dataset.nome}, foto ${frente + 1} de ${fotos.length}. Toque para ver a próxima.`);
    };
    const proxima = () => {
      if (fotos.length < 2 || monte.querySelector(".saindo")) return;
      const atual = fotos[frente];
      atual.classList.add("saindo");
      setTimeout(() => {
        frente = (frente + 1) % fotos.length;
        arruma();
        atual.classList.remove("saindo");
      }, 240);
    };
    monte.addEventListener("click", proxima);
    monte.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        proxima();
      }
    });
    arruma();
  });
  // Fora do rascunho, o que ficou sem nenhuma foto sai da página
  if (!RASCUNHO) {
    if (!document.querySelector(".pilha")) document.querySelector(".galeria").remove();
    document.querySelectorAll(".colagem").forEach((c) => c.querySelector("img") || c.remove());
  }
});

// Trechos com prazo somem depois da data (data-ate="AAAA-MM-DD")
const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
document.querySelectorAll("[data-ate]").forEach((el) => {
  if (hoje > el.dataset.ate) el.remove();
});

// Progresso: edite o progresso.json para atualizar
const reais = (v) => "R$ " + v.toLocaleString("pt-BR", Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const preenche = (seletor, texto) =>
  document.querySelectorAll(seletor).forEach((el) => (el.textContent = texto));
fetch("progresso.json", { cache: "no-store" })
  .then((r) => r.json())
  .then(({ arrecadado, meta, atualizado }) => {
    const pct = Math.min(100, (arrecadado / meta) * 100);
    preenche("[data-arrecadado]", reais(arrecadado));
    preenche("[data-meta]", meta % 1000 === 0 ? `R$ ${meta / 1000} mil` : reais(meta));
    preenche("[data-faltam]", reais(Math.max(0, meta - arrecadado)));
    const [, mes, dia] = atualizado.split("-");
    preenche("[data-atualizado]", `${dia}/${mes}`);
    document.querySelector("[data-barra]").style.width = pct + "%";
    document.querySelector(".trilho").setAttribute("aria-valuenow", Math.round(pct));
  })
  .catch(() => {}); // sem rede, ficam os valores escritos no HTML

// Copiar chave Pix
async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const campo = document.createElement("textarea");
    campo.value = texto;
    campo.style.cssText = "position:fixed;opacity:0";
    document.body.append(campo);
    campo.select();
    document.execCommand("copy");
    campo.remove();
  }
}
document.querySelectorAll("[data-copiar]").forEach((botao) => {
  const original = botao.textContent;
  botao.addEventListener("click", async () => {
    await copiar(CHAVE_PIX);
    botao.textContent = "Chave copiada, agora é só colar no banco";
    botao.classList.add("feito");
    document.getElementById("aviso").textContent = "Chave Pix copiada";
    clearTimeout(botao._t);
    botao._t = setTimeout(() => {
      botao.textContent = original;
      botao.classList.remove("feito");
    }, 3500);
  });
});

// Compartilhar no WhatsApp com o link da própria página
document.getElementById("compartilhar").href =
  "https://wa.me/?text=" + encodeURIComponent(TEXTO_WHATSAPP + location.origin + location.pathname);

// Barra do topo fica sólida depois que o topo verde sai da tela
const barraTopo = document.getElementById("barra-topo");
new IntersectionObserver(([e]) => barraTopo.classList.toggle("solida", !e.isIntersecting), {
  rootMargin: "-80px 0px 0px 0px",
}).observe(document.getElementById("topo"));

// O mapa desenha a rota uma vez, quando aparece
const mapa = document.getElementById("mapa");
new IntersectionObserver(
  ([e], obs) => {
    if (e.isIntersecting) {
      mapa.classList.add("desenha");
      obs.disconnect();
    }
  },
  { threshold: 0.45 }
).observe(mapa);
