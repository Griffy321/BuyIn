import * as THREE from 'three';

// Every mesh is one "draw" for the phone, and the pub is full of little things. So shapes that
// never move apart are joined into one mesh here, each keeping its own colour.
//
// Each part is { geometry, color, position, rotation, scale }:
//   geometry – any three.js geometry (it is copied, so one can be reused for many parts)
//   color    – a hex string like '#7A4E2D'
//   position – [x, y, z], rotation – [x, y, z] in radians, scale – [x, y, z] or one number
//   quaternion – [x, y, z, w], used instead of rotation when given
// Use the result with a material that has `vertexColors` turned on.
export function mergeParts(parts) {
  const pieces = parts.map((part) => {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    const scale = part.scale ?? 1;
    const turn = part.quaternion
      ? new THREE.Quaternion(...part.quaternion)
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.rotation ?? [0, 0, 0])));
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...(part.position ?? [0, 0, 0])),
      turn,
      Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale)
    );
    geometry.applyMatrix4(matrix);
    return { geometry, color: new THREE.Color(part.color ?? '#FFFFFF') };
  });

  const vertexTotal = pieces.reduce((total, piece) => total + piece.geometry.getAttribute('position').count, 0);
  const positions = new Float32Array(vertexTotal * 3);
  const normals = new Float32Array(vertexTotal * 3);
  const uvs = new Float32Array(vertexTotal * 2);
  const colours = new Float32Array(vertexTotal * 3);

  let vertexOffset = 0;
  pieces.forEach(({ geometry, color }) => {
    const count = geometry.getAttribute('position').count;
    positions.set(geometry.getAttribute('position').array, vertexOffset * 3);
    if (geometry.getAttribute('normal')) normals.set(geometry.getAttribute('normal').array, vertexOffset * 3);
    if (geometry.getAttribute('uv')) uvs.set(geometry.getAttribute('uv').array, vertexOffset * 2);
    for (let vertex = 0; vertex < count; vertex++) {
      colours.set([color.r, color.g, color.b], (vertexOffset + vertex) * 3);
    }
    vertexOffset += count;
    geometry.dispose();
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  merged.computeBoundingSphere();
  return merged;
}

// Short-hands for the shapes used everywhere in the pub, kept low-poly for the faceted look.
export function box(width, height, depth) {
  return new THREE.BoxGeometry(width, height, depth);
}

export function cylinder(topRadius, bottomRadius, height, sides = 6) {
  return new THREE.CylinderGeometry(topRadius, bottomRadius, height, sides, 1);
}

export function ball(radius, detail = 0) {
  return new THREE.IcosahedronGeometry(radius, detail);
}

// A list of [x, y] pixels for some words in a 5 x 7 pixel font, with x counting from the left
// and y from the top. Used for signs, because 3D text would need a font file.
const LETTERS = {
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

export function pixelWords(text) {
  const pixels = [];
  [...text].forEach((letter, letterIndex) => {
    LETTERS[letter].forEach((row, rowIndex) => {
      [...row].forEach((pixel, columnIndex) => {
        if (pixel === '#') pixels.push([letterIndex * 6 + columnIndex, rowIndex]);
      });
    });
  });
  return { pixels, columns: text.length * 6 - 1, rows: 7 };
}
