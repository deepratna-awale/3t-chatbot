import type * as Three from 'three';

/**
 * A light procedural rig for the avatar head.
 *
 * The .glb has no skeleton, but every facial feature is its own named mesh
 * (Eyebrow_L_*, UpperLid_R_*, Iris_L, Mouth_Corner_1, Lower_Lip, ...).
 * The rig wraps each feature in a group whose origin sits at the feature's
 * centre, so it can be moved, scaled and turned like a bone. Expressions are
 * sets of target values that the rig eases toward every frame.
 *
 * To rig a different head, keep the same mesh names, or edit FEATURES.
 */

export type Expression =
  | 'neutral'
  | 'happy'
  | 'thinking'
  | 'talking'
  | 'surprised'
  | 'sad'
  | 'wink';

export const EXPRESSIONS: Expression[] = [
  'neutral',
  'happy',
  'thinking',
  'talking',
  'surprised',
  'sad',
  'wink',
];

/** Values are in units of head width, so they work at any model scale */
interface Pose {
  browL: number; // raise (+) or lower (-)
  browR: number;
  browTiltL: number; // inner end up (+), worried; down (-), focused
  browTiltR: number;
  openL: number; // eye openness, 0 to 1
  openR: number;
  smile: number; // mouth corners up (+) or down (-)
  jaw: number; // mouth open, 0 to 1
  cheeks: number; // cheeks lift
  gazeX: number; // extra gaze offset, -1 to 1
  gazeY: number;
}

const NEUTRAL: Pose = {
  browL: 0,
  browR: 0,
  browTiltL: 0,
  browTiltR: 0,
  openL: 1,
  openR: 1,
  smile: 0,
  jaw: 0,
  cheeks: 0,
  gazeX: 0,
  gazeY: 0,
};

const POSES: Record<Expression, Partial<Pose>> = {
  neutral: {},
  happy: {
    browL: 0.02,
    browR: 0.02,
    smile: 1,
    cheeks: 1,
    openL: 0.75,
    openR: 0.75,
  },
  thinking: {
    browL: 0.05,
    browR: -0.01,
    browTiltR: -0.6,
    smile: -0.2,
    gazeX: 0.8,
    gazeY: 0.7,
    openL: 0.9,
    openR: 0.8,
  },
  talking: { browL: 0.015, browR: 0.015, smile: 0.4, jaw: 0.5 },
  surprised: {
    browL: 0.06,
    browR: 0.06,
    openL: 1.2,
    openR: 1.2,
    jaw: 1,
    smile: -0.1,
  },
  sad: {
    browL: 0.02,
    browR: 0.02,
    browTiltL: 0.8,
    browTiltR: 0.8,
    smile: -0.9,
    openL: 0.8,
    openR: 0.8,
    gazeY: -0.6,
  },
  wink: { smile: 0.8, cheeks: 0.8, openL: 1, openR: 0.05, browR: -0.02 },
};

type Bone = { group: Three.Group; base: Three.Vector3 };

export function createFaceRig(THREE: typeof Three, model: Three.Object3D) {
  const byName = new Map<string, Three.Object3D>();
  model.traverse((o) => {
    if (o.name) byName.set(o.name, o);
  });
  const find = (test: (name: string) => boolean) =>
    [...byName.entries()].filter(([n]) => test(n)).map(([, o]) => o);

  const headBox = new THREE.Box3().setFromObject(model);
  const unit = headBox.max.x - headBox.min.x || 1;

  /** Wrap meshes in a group pivoting at their combined centre */
  const bone = (
    parts: Three.Object3D[],
    parent: Three.Object3D = model,
  ): Bone | null => {
    if (!parts.length) return null;
    const box = new THREE.Box3();
    for (const p of parts) box.expandByObject(p);
    const center = box.getCenter(new THREE.Vector3());
    parent.worldToLocal(center);
    const group = new THREE.Group();
    group.position.copy(center);
    parent.add(group);
    for (const p of parts) group.attach(p);
    return { group, base: group.position.clone() };
  };

  const eyeParts = (side: 'L' | 'R') =>
    find((n) =>
      new RegExp(
        `^(Eyeball|Iris|Pupil|EyeHighlight|UpperLid|LowerLid)_${side}`,
      ).test(n),
    );
  const gazeParts = (side: 'L' | 'R') =>
    find((n) => new RegExp(`^(Iris|Pupil|EyeHighlight)_${side}$`).test(n));

  const eyeL = bone(eyeParts('L'));
  const eyeR = bone(eyeParts('R'));
  // Gaze bones sit inside the eye bones so blinking squashes them too
  const gazeL = eyeL ? bone(gazeParts('L'), eyeL.group) : null;
  const gazeR = eyeR ? bone(gazeParts('R'), eyeR.group) : null;
  const browL = bone(find((n) => n.startsWith('Eyebrow_L')));
  const browR = bone(find((n) => n.startsWith('Eyebrow_R')));
  const lowerLip = bone(find((n) => n === 'Lower_Lip' || n === 'Chin_Beard'));
  const upperLip = bone(find((n) => n === 'Upper_Lip'));
  const corners = find((n) => n.startsWith('Mouth_Corner')).map((o) =>
    bone([o]),
  );
  const cheeks = find((n) => n.startsWith('Cheek_')).map((o) => bone([o]));

  // Brows: which way is "inner" depends on which side of the face they sit
  const innerSign = (b: Bone | null) => (b && b.base.x < 0 ? -1 : 1);

  const current: Pose = { ...NEUTRAL };
  let blinkUntil = 0;
  let nextBlink = 1.5;

  return {
    /**
     * Ease toward an expression. `look` is where the visitor's cursor is,
     * from -1 to 1 on each axis; `t` is seconds since start.
     */
    update(
      expression: Expression,
      t: number,
      look: { x: number; y: number },
      still: boolean,
    ) {
      const target: Pose = { ...NEUTRAL, ...POSES[expression] };
      if (expression === 'talking' && !still) {
        target.jaw =
          0.25 +
          0.35 * Math.abs(Math.sin(t * 9)) * (0.6 + 0.4 * Math.sin(t * 2.3));
      }
      if (!still && t > nextBlink) {
        blinkUntil = t + 0.13;
        nextBlink = t + 2.5 + Math.random() * 3.5;
      }
      const blinking = t < blinkUntil;
      const k = still ? 1 : 0.18;
      for (const key of Object.keys(current) as (keyof Pose)[]) {
        current[key] += (target[key] - current[key]) * k;
      }

      const openL = blinking ? 0.08 : current.openL;
      const openR = blinking ? 0.08 : current.openR;
      if (eyeL) eyeL.group.scale.y = openL;
      if (eyeR) eyeR.group.scale.y = openR;

      const gx = (still ? 0 : look.x * 0.6) + current.gazeX * 0.5;
      const gy = (still ? 0 : -look.y * 0.5) + current.gazeY * 0.5;
      for (const g of [gazeL, gazeR]) {
        if (!g) continue;
        g.group.position.set(
          g.base.x + gx * unit * 0.025,
          g.base.y + gy * unit * 0.02,
          g.base.z,
        );
      }

      for (const [b, raise, tilt] of [
        [browL, current.browL, current.browTiltL],
        [browR, current.browR, current.browTiltR],
      ] as const) {
        if (!b) continue;
        b.group.position.y = b.base.y + raise * unit;
        b.group.rotation.z = tilt * 0.25 * innerSign(b) * -1;
      }

      if (lowerLip)
        lowerLip.group.position.y = lowerLip.base.y - current.jaw * unit * 0.09;
      if (upperLip)
        upperLip.group.position.y =
          upperLip.base.y + current.jaw * unit * 0.008;
      for (const c of corners) {
        if (!c) continue;
        c.group.position.y = c.base.y + current.smile * unit * 0.045;
        c.group.position.x = c.base.x * (1 + current.smile * 0.06);
      }
      for (const c of cheeks) {
        if (!c) continue;
        c.group.position.y = c.base.y + current.cheeks * unit * 0.015;
      }
    },
  };
}
