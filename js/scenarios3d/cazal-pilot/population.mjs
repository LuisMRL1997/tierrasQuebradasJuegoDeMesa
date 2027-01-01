const police = '#344e67';
const residents = [
  [14.6, -2.8, 0.8, police, '#ba8f6b', '#233549'],
  [17.5, 2.85, -1.2, police, '#8f614b', '#233549'],
  [13.4, -3.05, 0.85, '#926348', '#b58665', '#593f33'],
  [-23.8, -2.4, -1.3, police, '#9d7357', '#233549'],
  [-24.0, 2.85, -0.9, police, '#bc9072', '#233549'],
  [-22.7, 2.8, -1.1, '#89694c', '#8b5d49', '#bcb1a5'],
  [-21.9, 2.7, -1.45, '#685347', '#c59773', '#583a2e'],
  [-8.5, -18.5, -1.2, '#8a5662', '#b48465', '#53392f'],
  [2.4, -18.5, 0.2, '#926d3c', '#92624a', '#44322a'],
  [18.4, 5.8, 0.6, '#827249', '#bf8c67', '#794c32'],
  [22.5, 6.2, -1.1, '#6c665b', '#84604c', '#795438'],
  [-5.8, 23.4, 0.4, '#524b53', '#a57761', '#463631']
];

export function dressPopulation(block, rounded, wheel, ground) {
  for (const [x, z, yaw, coat, skin, hair] of residents) {
    const base = ground(x, z);
    const place = (shape, color, dx, y, dz, w, h, d, tilt = 0) =>
      shape(color, x + dx * Math.cos(yaw) + dz * Math.sin(yaw), base + y,
        z - dx * Math.sin(yaw) + dz * Math.cos(yaw), w, h, d, yaw, tilt);
    place(rounded, coat, 0, 0.56, 0, 0.31, 0.35, 0.20);
    place(block, '#39363a', 0, 0.39, 0, 0.31, 0.06, 0.20);
    place(rounded, skin, 0, 0.81, 0.012, 0.17, 0.20, 0.16);
    place(rounded, hair, 0, 0.89, -0.017, 0.18, 0.08, 0.17);
    for (const side of [-1, 1]) {
      place(rounded, '#40373a', side * 0.08, 0.19, 0, 0.118, 0.37, 0.13);
      place(rounded, '#382f2d', side * 0.08, 0.041, 0.034, 0.131, 0.082, 0.20);
      place(rounded, coat, side * 0.17, 0.54, 0.015, 0.083, 0.28, 0.088, side * 0.16);
      place(rounded, skin, side * 0.19, 0.39, 0.025, 0.072, 0.095, 0.074);
    }
    if (coat === police) {
      place(block, hair, 0, 0.867, 0.06, 0.19, 0.025, 0.139);
      place(block, '#c4a271', 0.082, 0.63, 0.104, 0.043, 0.046, 0.008);
    }
  }

  const prop = (shape, color, x, y, z, w, h, d, yaw, tilt) =>
    shape(color, x, ground(x, z) + y, z, w, h, d, yaw, tilt);
  prop(block, '#775840', -12.48, 0.25, 8.5, 0.53, 0.30, 0.8);
  prop(rounded, '#85715a', -12.44, 0.47, 8.48, 0.42, 0.19, 0.63);
  for (const x of [-12.8, -12.16]) prop(wheel, '#3e3935', x, 0.16, 8.54, 0.31, 0.07, 0.31, 0, Math.PI / 2);
  prop(rounded, '#ab7951', -21.2, 0.17, 3.15, 0.31, 0.32, 0.16, -0.25);
  prop(block, '#a27245', -20.6, 0.30, 3.34, 0.037, 0.42, 0.034, 0, -0.65);
  prop(block, '#a27245', -20.35, 0.34, 3.34, 0.037, 0.36, 0.034, 0, 0.62);
  for (const x of [-20.74, -20.19]) prop(wheel, '#423c39', x, 0.20, 3.34, 0.40, 0.043, 0.40, Math.PI / 2, Math.PI / 2);
  for (const [x, z] of [[-5.9, 21.9], [-20.8, -18.1]]) {
    prop(block, '#694b33', x, 0.055, z, 0.52, 0.11, 0.40);
    prop(block, '#94704c', x - 0.24, 0.17, z, 0.05, 0.23, 0.40);
    prop(block, '#a3815c', x, 0.14, z - 0.19, 0.49, 0.19, 0.05);
    prop(rounded, '#b18453', x + 0.09, 0.17, z + 0.06, 0.18, 0.14, 0.17);
  }
  for (let i = 0; i < 5; i++) {
    prop(rounded, i % 2 ? '#79805a' : '#80634e', 25.3 + i * 0.18, 0.045, 21.8 + Math.sin(i) * 0.22,
      0.19, 0.08, 0.14, i);
    prop(rounded, '#a59a65', -11.38 + Math.sin(i) * 0.15, 0.023, 25.1 + i * 0.16, 0.09, 0.04, 0.20, i * 0.29);
  }
}
