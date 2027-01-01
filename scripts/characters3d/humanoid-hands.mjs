import { roundedLoft } from "./rounded-loft.mjs";
import { rigidSurface } from "./mesh-builder.mjs";
import { restPosition } from "./skeleton-humanoid.mjs";
import { handMount } from "../../js/characters3d/hand-grip.mjs";

// La palma mira al muslo. El pulgar queda delante del índice y los
// otros dedos se recogen progresivamente hacia el centro de la mano.
export function handShape(side, female, padding=0) {
  const s = side==="l" ? 1 : -1;
  const scale = female ? .91 : 1;
  const hand = "hand_"+side;
  const forearm = "forearm_"+side;
  const row = ([y,x,z,w,d,share=0]) =>
    [(.926+(y-926)*scale/1000),s*(.394+x*scale/1000),.032+z*scale/1000,
      (w*scale+padding)/1000,(d*scale+padding)/1000,[hand,forearm,share]];
  const palm = [
    [824,8,7,12,31],[832,10,7,16,38],[844,10,6,18,40],
    [862,8,5,19,38],[885,4,3,21,32,.08],
  ].map(row);
  palm.push([.905,s*.394,.032,(female?.0255:.029)+padding/1000,
    (female?.0273:.031)+padding/1000,[hand,forearm,.25]]);
  const thumb = [
    [821,-22,47,4,5],[825,-22,48,8,8],[837,-21,47,10,10],
    [852,-18,42,11,11],[867,-12,31,14,15],[884,-6,18,13,16],[894,1,10,8,10],
  ].map(row);
  const fingers = [
    [34,764,13,10],[13,755,20,10.5],[-7,763,26,9.6],[-25,782,30,8.3],
  ].map(([z,tip,curl,r],index)=>{
    const base = 844+index*1.2;
    const joint = tip+(base-tip)*.54;
    const spread = 2-index*1.6;
    return [
      [tip,11-curl,z+spread,r*.38,r*.4],
      [tip+4,12-curl,z+spread,r*.78,r*.80],
      [tip+13,16-curl,z+spread,r*.9,r*.84],
      [joint-7,12-curl*.33,z+spread,r*.92,r*.9],
      [joint,14-curl*.22,z+spread*.6,r*1.04,r*.98],
      [base-15,14,z,r*1.14,r*.97],
      [base-7,12,z,r*1.22,r*1.05],
      [base,9,z,r,r*.82],
    ].map(row);
  });
  return {palm,thumb,fingers};
}

export function digits(material,shape) {
  return [shape.thumb,...shape.fingers].map(rows=>roundedLoft(material,rows,{sides:8}));
}

function digitTube(material, path, joint, mirror) {
  const positions = [];
  const indices = [];
  const sides = 10;
  for (const [index, [x, y, z, radius]] of path.entries()) {
    const prev = path[Math.max(0, index - 1)];
    const next = path[Math.min(path.length - 1, index + 1)];
    const [dx, dy, dz] = next.slice(0, 3).map((value, i) => value - prev[i]);
    const length = Math.hypot(dx, dy, dz);
    const flat = Math.hypot(dx, dy);
    const u = flat > 0.0001 ? [-dy / flat, dx / flat, 0] : [1, 0, 0];
    const v = [-dz * u[1] / length, dz * u[0] / length, (dx * u[1] - dy * u[0]) / length];
    for (let j = 0; j < sides; j++) {
      const angle = j * Math.PI * 2 / sides;
      const a = radius * Math.cos(angle), b = radius * Math.sin(angle);
      positions.push(mirror * (x + a * u[0] + b * v[0]), y + a * u[1] + b * v[1], z + b * v[2]);
      if (!index) continue;
      const low = (index - 1) * sides + j;
      const right = (index - 1) * sides + (j + 1) % sides;
      indices.push(low, right, low + sides, right, right + sides, low + sides);
    }
  }
  for (const [end, offset] of [[0, 0], [path.length - 1, (path.length - 1) * sides]]) {
    const center = positions.length / 3;
    const [x, y, z] = path[end];
    positions.push(mirror * x, y, z);
    for (let j = 0; j < sides; j++) {
      const a = offset + j, b = offset + (j + 1) % sides;
      indices.push(center, end ? a : b, end ? b : a);
    }
  }
  if (mirror < 0) {
    for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  return rigidSurface(material, positions, indices, joint);
}

export function digitPoses(prefix, material, side, female = false, padding = 0) {
  const scale = female ? .91 : 1;
  const joint = `hand_${side}`;
  const sign = side === "l" ? 1 : -1;
  const [cx, cy, cz] = restPosition[joint].map((value, axis) => value + handMount(side)[axis]);
  const pose = points => digitTube(material, points.map(([x, y, z, r]) => [
    Math.abs(cx) + x * scale, cy + y * scale, cz + z * scale, (r + padding) * scale,
  ]), joint, sign);
  const axial = [.027, .008, -.011, -.029].map((z, i) => pose([
    [.033, .004, z, .009], [.033, -.019, z, .0097], [.022, -.036, z, .0097],
    [.001, -.041, z, .009], [-.019, -.033, z, .0085], [-.031, -.015, z + .003, .008],
    [-.030, .001 - i * .002, z + .004, .004],
  ]));
  const vertical = [.008, -.011, -.029, -.046].map((y, i) => pose([
    [.031, .034 - i * .005, -.031 + i * .014, .009], [.034, y, -.023, .0095],
    [.036, y, .003, .0095], [.023, y, .027, .0092], [.004, y, .034, .0085],
    [-.014, y + .002, .031, .0075], [-.027, y + .005, .021, .004],
  ]));
  axial.push(pose([[.019, .040, .026, .011], [.002, .028, .041, .010],
    [-.021, .020, .041, .010], [-.032, .011, .031, .008], [-.033, -.002, .026, .004]]));
  vertical.push(pose([[.020, .046, .021, .011], [.001, .036, .029, .010],
    [-.020, .027, .025, .010], [-.030, .014, .016, .008], [-.031, .007, .003, .004]]));
  return {
    [`${prefix}_open`]: digits(material, handShape(side, female, padding * 1000)),
    [`${prefix}_axial`]: axial,
    [`${prefix}_vertical`]: vertical,
  };
}
