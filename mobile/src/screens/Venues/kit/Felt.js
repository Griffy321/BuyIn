import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { colors } from '../../../theme';

// Things painted on or lying on the felt. Place these inside a group at y = FELT_TOP.

// The BuyIn logo, built from small squares because 3D text would need a font file.
const LOGO_LETTERS = {
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.', '.....', '.....'],
  u: ['.....', '.....', '#...#', '#...#', '#...#', '#...#', '.####', '.....', '.....'],
  y: ['.....', '.....', '#...#', '#...#', '#...#', '#...#', '.####', '....#', '.###.'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####', '.....', '.....'],
  n: ['.....', '.....', '####.', '#...#', '#...#', '#...#', '#...#', '.....', '.....'],
};
const LOGO_TEXT = 'BuyIn';
const LOGO_CELL_WIDTH = 0.03;
const LOGO_CELL_DEPTH = 0.026;
const LOGO_FAR_Z = -0.185;

export function Logo({ color = colors.white, opacity = 0.6 }) {
  const mesh = useRef(null);

  const cells = useMemo(() => {
    const filled = [];
    const columns = LOGO_TEXT.length * 6 - 1;
    [...LOGO_TEXT].forEach((letter, letterIndex) => {
      LOGO_LETTERS[letter].forEach((row, rowIndex) => {
        [...row].forEach((pixel, columnIndex) => {
          if (pixel !== '#') return;
          const column = letterIndex * 6 + columnIndex;
          filled.push([
            -(column - (columns - 1) / 2) * LOGO_CELL_WIDTH,
            LOGO_FAR_Z - (rowIndex + 0.5) * LOGO_CELL_DEPTH,
          ]);
        });
      });
    });
    return filled;
  }, []);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    cells.forEach(([x, z], index) => {
      matrix.copy(flat).setPosition(x, 0.002, z);
      mesh.current.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [cells]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, cells.length]}>
      <planeGeometry args={[LOGO_CELL_WIDTH, LOGO_CELL_DEPTH]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
}

// The five outlined card spots and the deck in front of the dealer.
export function CardsAndDeck({ spotColor = colors.white, spotOpacity = 0.28, deckBack = colors.red }) {
  return (
    <group>
      {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.002, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.21, 0.3]} />
          <meshBasicMaterial color={spotColor} transparent opacity={spotOpacity} />
        </mesh>
      ))}
      <mesh position={[0, 0.025, 0.3]}>
        <boxGeometry args={[0.15, 0.05, 0.21]} />
        <meshLambertMaterial color={colors.white} flatShading />
      </mesh>
      <mesh position={[0, 0.051, 0.3]}>
        <boxGeometry args={[0.125, 0.002, 0.185]} />
        <meshBasicMaterial color={deckBack} />
      </mesh>
    </group>
  );
}
