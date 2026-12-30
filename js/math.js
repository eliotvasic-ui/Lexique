// =========================================================
// math.js — affiche les formules écrites entre $…$ avec de vraies fractions et racines
// Écriture LaTeX, comme dans Obsidian : $\frac{a}{b}$ $\sqrt{x}$ $\omega_0$ $x^2$
// Les écritures d'Anki \(…\) et \[…\] marchent aussi.
// KaTeX traduit la formule en MathML, que le navigateur dessine lui-même (pas de police à télécharger).
// =========================================================

import '../vendor/katex/katex.min.js';   // ce fichier crée la variable globale « katex »

const { katex } = globalThis;

// $$…$$, \[…\], \(…\) puis $…$. Pour $…$, comme dans Obsidian : pas d'espace juste après le premier $
// ni juste avant le dernier, et pas de chiffre derrière. « 5 $ et 10 $ » reste donc du texte.
const FORMULA = /\$\$([^$]+)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)([^$\n]*[^$\s\\])\$(?!\d)/g;

export function hasMath(text) {
  return text.search(FORMULA) >= 0;
}

// Remplit un élément avec le texte, formules comprises. Le reste passe en texte pur (jamais en HTML).
export function setText(element, text) {
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(FORMULA)) {
    const node = formula(match[1] ?? match[2] ?? match[3] ?? match[4]);
    if (!node) continue;                       // formule mal écrite : on laisse le texte tel quel
    parts.push(text.slice(end, match.index), node);
    end = match.index + match[0].length;
  }
  element.replaceChildren(...parts, text.slice(end));
}

function formula(latex) {
  const span = document.createElement('span');
  span.className = 'formula';
  try {
    katex.render(latex, span, { output: 'mathml', strict: 'ignore', trust: false });
    return span;
  } catch {
    return null;
  }
}
