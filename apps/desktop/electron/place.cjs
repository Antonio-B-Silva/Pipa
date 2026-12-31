// Where the card stays: always whole inside the free area of the display, off the
// taskbar.
const EDGE = 12;

/** Bottom right corner of the card, kept inside the free area `area`. */
function clamp(area, size, right, bottom) {
  const fit = (v, min, max) => Math.round(Math.max(Math.min(v, max), min));
  return {
    right: fit(right, area.x + EDGE + size.width, area.x + area.width - EDGE),
    bottom: fit(bottom, area.y + EDGE + size.height, area.y + area.height - EDGE),
  };
}

const corner = (area) => ({ right: area.x + area.width - EDGE, bottom: area.y + area.height - EDGE });

module.exports = { EDGE, clamp, corner };
