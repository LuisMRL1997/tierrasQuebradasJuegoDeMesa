import { roundedLoft as loft } from "./rounded-loft.mjs";

// Perfiles en milímetros desde la planta del pie. Al rozar los hombros
// los mechones largos acompañan parte de la rotación del pecho.
export function strand(material, rows, sides = 10) {
  const rings = rows.map(([y, x, z, w, d = w]) => [
    y / 1000, x / 1000, z / 1000, w / 1000, d / 1000,
    ["head", "chest", Math.min(.48, Math.max(0, (1540 - y) / 400))],
  ]);
  return loft(material, rings, { sides, shape(x, z, i, a) {
    const ridge = 1 + .04 * Math.cos(a * 4 + i * .55);
    return [x * ridge, z * ridge];
  } });
}

function braid(parts, m, x, z, top, count, radius) {
  // Tres cabos entrelazados se afinan gradualmente hacia la atadura.
  for (let strandIndex=0; strandIndex<3; strandIndex++) {
    const rows = [];
    for (let step=0; step<=count*3; step++) {
      const ratio = step/(count*3);
      const t = step*.59 + strandIndex*2*Math.PI/3;
      const r = radius*(.88-.32*ratio);
      const bend = Math.sin(ratio*Math.PI)*Math.sign(x)*.42*radius;
      rows.push([top+radius*.7-ratio*radius*(count+.2),
        x + bend + Math.cos(t)*r*.54, z+Math.sin(t)*r*.45, r*.68, r*.66]);
    }
    parts.push(strand(m.hair,rows.reverse(),8));
  }
  const end = top - (count - .5) * radius;
  parts.push(strand(m.metal, [[end-9,x,z,radius*.68],[end+5,x,z,radius*.72]]),
    strand(m.hair, [[end-50,x+5,z,2],[end-24,x,z,radius*.74],[end,x,z,radius*.42]]));
}

export function styleLocks(id, m) {
  const parts = [];
  const add = rows => parts.push(strand(m.hair, rows));
  if (id === "crop") return parts;
  if (id === "crest") {
    for (let i = -3; i <= 3; i++) {
      const z = i * 30 - 10;
      const y = 1840 - 6 * i * i;
      add([[y-45,0,z,17,25],[y+19,0,z,21,28],[y+65,4,z-18,4,9]]);
    }
    return parts;
  }
  if (id === "curls") {
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 12 - j * 2; i++) {
        const angle = i * 2 * Math.PI / (12 - j * 2) + j * .4;
        const r = 101 - j * j * 9;
        const x = r * Math.sin(angle);
        const z = r * Math.cos(angle) - 12;
        const y = 1738 + j * 35 + z * (.3 - j * .08) + 6 * Math.sin(i * 5);
        add([[y-34,x,z,9],[y-14,x,z,32],[y+14,x,z,34],[y+36,x,z,12]]);
      }
    }
    return parts;
  }
  if (["knot","braid","plaits","sweep"].includes(id)) {
    add([[1583,0,-67,59,30],[1640,0,-57,91,53],[1730,0,-49,97,72],[1783,0,-36,80,68]]);
  }
  if (id === "knot") {
    add([[1782,0,-75,29],[1828,0,-98,69,59],[1873,0,-88,60,51],[1894,0,-80,25]]);
    parts.push(strand(m.trim, [[1805,0,-80,53],[1816,0,-87,56]]));
  }
  if (id === "braid") {
    add([[1560,0,-138,32],[1660,0,-115,60,50],[1760,0,-64,78,62]]);
    braid(parts,m,0,-156,1560,8,34);
  }
  for (const sign of [-1,1]) {
    if (id === "plaits") {
      add([[1572,sign*111,64,18],[1608,sign*112,38,25,36],[1655,sign*101,0,30,48],[1734,sign*87,-10,31,53],[1775,sign*74,-19,27,45],[1802,sign*54,-16,19,39]]);
      braid(parts,m,sign*111,67,1570,9,26);
    }
    if (id === "bob" || id === "shag") {
      for (let i = 0; i < 7; i++) {
        const a = .2 + i * .32;
        const x = sign * 106 * Math.sin(a);
        const z = -110 * Math.cos(a) - 10;
        const y = (id === "bob" ? 1535 : 1600) + i * 6 + 12 * Math.cos(i*4);
        add([[y,x*.9,z+16,5,9],[y+22,x,z+8,19,25],[y+55,x*1.04,z,22,33],
          [1740,x,z,26,35],[1786,x*.84,z*.84,23,31],[1815,x*.6,z*.64,13,21],[1827,x*.43,z*.45,6,11]]);
      }
    } else {
      add([[id === "sweep" ? 1650 : 1603,sign*94,49,2],[1718,sign*89,42,15,22],[1783,sign*66,18,22,39]]);
    }
  }
  if (["bob","sweep","shag"].includes(id)) {
    for (let i = -3; i <= 3; i++) {
      const x = 24*i;
      const z = 94 - i*i*4;
      const y = id === "shag" ? 1682 + 26*Math.cos(i*5) : 1738 - i*i*6 + i*7;
      add([[y,x-17,z,2],[1760,x,z,19,17],[1810,x*.86+19,z*.71,24,31],
        [1848,x*.51+24,8,18,30],[1856,x*.33+19,-12,7,15]]);
    }
  }
  return parts;
}

export function beardLocks(id,m) {
  const parts = [];
  const add = rows => parts.push(strand(m.hair, rows));
  const sides = !["moustache","handlebar","goatee"].includes(id);
  for (const s of [-1,1]) {
    if (sides) {
      add([[1561,s*53,48,8,17],[1587,s*70,42,18,31],[1616,s*82,24,13,25],[1661,s*94,10,7,12]]);
    }
    if (id !== "chops") {
      add([[1597,s*43,80,4,7],[1610,s*29,89,19,11],[1621,s*18,94,17,10],[1627,s*9,95,8,6]]);
    }
    if (id === "handlebar") {
      add([[1600,s*42,91,8],[1609,s*54,90,15,9],[1626,s*67,89,6],[1636,s*62,89,2]]);
    }
  }
  if (!sides || id === "chops") return parts;
  const bottom = {boxed:1543,full:1521,pointed:1434,braided:1512,fork:1515}[id];
  add([[bottom,0,81,id === "pointed"?5:22,12],[bottom+9,0,72,id==="pointed"?12:46,26],[1556,0,56,69,46],
    [1578,0,56,74,47],[1593,0,67,48,24]]);
  for (let i=-3;i<=3;i++) {
    const length = id === "fork" ? 94 - 35*Math.abs(Math.abs(i)-1.5) : 3;
    add([[bottom-length+Math.abs(i)*6,i*10,86,7],[1558,i*18,98-i*i*3,14,11],
      [1589+i*i, i*15,89-i*i*2,8,6]]);
  }
  if (id === "braided") braid(parts,m,0,102,1510,5,27);
  return parts;
}
