import { roundedLoft } from "./rounded-loft.mjs";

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
