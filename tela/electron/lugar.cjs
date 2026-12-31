// Onde o cartão fica: sempre inteiro na área livre da tela, fora da barra de tarefas.
const EDGE = 12;

/** Canto de baixo à direita do cartão, preso à área livre `area`. */
function clamp(area, size, right, bottom) {
  const fit = (v, min, max) => Math.round(Math.max(Math.min(v, max), min));
  return {
    right: fit(right, area.x + EDGE + size.width, area.x + area.width - EDGE),
    bottom: fit(bottom, area.y + EDGE + size.height, area.y + area.height - EDGE),
  };
}

const corner = (area) => ({ right: area.x + area.width - EDGE, bottom: area.y + area.height - EDGE });

module.exports = { EDGE, clamp, corner };
