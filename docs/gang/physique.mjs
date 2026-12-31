/**
 * Les arrivées de « Qui vient ? », calculées par un vrai moteur physique (Jolt Physics, licence MIT) et enregistrées image par image.
 *
 *     npm install --ignore-scripts jolt-physics@1.1.2      (dans un dossier à part, jamais dans l'app)
 *     node docs/gang/physique.mjs <ce dossier>
 *
 * Écrit `src/features/trip/arrivalTracks.ts`. Le moteur n'est PAS dans l'app : 2 Mo de WebAssembly, refusés par nos règles de
 * sécurité du site et absents du moteur JavaScript de l'iPhone. L'app rejoue les mouvements enregistrés.
 *
 * Unités : la taille du personnage vaut 1. Il est posé en (0, 0), y vers le haut, et penche (radians) dans le sens de l'horloge.
 * Son corps est un culbuto : semelle ronde et poids en bas. Il vacille puis se redresse tout seul.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const load = await import(pathToFileURL(resolve(process.argv[2], 'node_modules/jolt-physics/dist/jolt-physics.wasm-compat.js')));
const Jolt = await load.default();

const STEP = 1 / 240;
/** Images gardées par seconde : l'app relie les points. */
const RATE = 30;
const GRAVITY = 26;
const HALF = 0.17;
const SOLE = 0.55;
/** L'équilibre : à quelle hauteur il se rattrape, avec quelle force, et en combien de balancements. */
const REACH = 0.7;
const BALANCE = 190;
const STEADY = 9;
const V = (x, y, z = 0) => new Jolt.Vec3(x, y, z);
const R = (x, y, z = 0) => new Jolt.RVec3(x, y, z);
const roll = (angle) => Jolt.Quat.prototype.sRotation(V(0, 0, 1), -angle);

function world() {
  const settings = new Jolt.JoltSettings();
  settings.mMaxBodies = 16;
  settings.mMaxBodyPairs = 64;
  settings.mMaxContactConstraints = 64;
  const objects = new Jolt.ObjectLayerPairFilterTable(2);
  objects.EnableCollision(0, 1);
  const layers = new Jolt.BroadPhaseLayerInterfaceTable(2, 2);
  layers.MapObjectToBroadPhaseLayer(0, new Jolt.BroadPhaseLayer(0));
  layers.MapObjectToBroadPhaseLayer(1, new Jolt.BroadPhaseLayer(1));
  settings.mObjectLayerPairFilter = objects;
  settings.mBroadPhaseLayerInterface = layers;
  settings.mObjectVsBroadPhaseLayerFilter = new Jolt.ObjectVsBroadPhaseLayerFilterTable(layers, 2, objects, 2);
  const jolt = new Jolt.JoltInterface(settings);
  const physics = jolt.GetPhysicsSystem();
  physics.SetGravity(V(0, -GRAVITY));
  const bodies = physics.GetBodyInterface();
  const ground = new Jolt.BodyCreationSettings(new Jolt.BoxShape(V(40, 1, 5), 0.02), R(0, -1), new Jolt.Quat(0, 0, 0, 1), Jolt.EMotionType_Static, 0);
  ground.mFriction = 1;
  bodies.CreateAndAddBody(ground, Jolt.EActivation_DontActivate);
  return { jolt, physics, bodies };
}

/** Le personnage : une coque à semelle ronde, le poids aux genoux. */
function person(bodies, { x, y, angle = 0, vx = 0, vy = 0, spin = 0, bounce = 0.3, friction = 0.6, drag = 0.05, settle = 2.2 }) {
  const hull = new Jolt.ConvexHullShapeSettings();
  for (const z of [-0.12, 0.12]) {
    for (let i = -6; i <= 6; i += 1) {
      const px = (HALF * i) / 6;
      hull.mPoints.push_back(V(px, -0.5 + SOLE - Math.sqrt(SOLE * SOLE - px * px), z));
    }
    hull.mPoints.push_back(V(-HALF, 0.5, z));
    hull.mPoints.push_back(V(HALF, 0.5, z));
  }
  const heavy = new Jolt.OffsetCenterOfMassShapeSettings(V(0, -0.24), hull).Create().Get();
  const settings = new Jolt.BodyCreationSettings(heavy, R(x, y + 0.5), roll(angle), Jolt.EMotionType_Dynamic, 1);
  settings.mAllowedDOFs = Jolt.EAllowedDOFs_Plane2D;
  settings.mRestitution = bounce;
  settings.mFriction = friction;
  settings.mLinearDamping = drag;
  settings.mAngularDamping = settle;
  settings.mAllowSleeping = false;
  const body = bodies.CreateBody(settings);
  bodies.AddBody(body.GetID(), Jolt.EActivation_Activate);
  body.SetLinearVelocity(V(vx, vy));
  body.SetAngularVelocity(V(0, 0, -spin));
  return body;
}

const tilt = (q) => -2 * Math.atan2(q.GetZ(), q.GetW());
/** L'angle ne saute jamais d'un tour d'une image à l'autre, et le dernier vaut zéro. */
function unwind(frames) {
  for (let i = frames.length - 2; i >= 0; i -= 1) frames[i][2] -= Math.PI * 2 * Math.round((frames[i][2] - frames[i + 1][2]) / (Math.PI * 2));
  const turns = Math.PI * 2 * Math.round(frames.at(-1)[2] / (Math.PI * 2));
  for (const frame of frames) frame[2] -= turns;
  return frames;
}
const place = (body) => {
  const at = body.GetPosition();
  return [at.GetX(), at.GetY() - 0.5, tilt(body.GetRotation())];
};

/** Fait vivre une scène. `each` : ce qui agit pendant le mouvement. Rend les images et les instants où l'on touche le sol. */
function play(setup, seconds, each = () => {}) {
  const { jolt, bodies, physics } = world();
  const scene = setup(bodies, physics);
  const { body } = scene;
  const frames = [];
  const landings = [];
  // Le corps s'écrase et s'étire comme un ressort : chaque choc le comprime, chaque élan l'allonge.
  let squash = 0;
  let pull = 0;
  let before = body.GetLinearVelocity().GetY();
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i <= steps; i += 1) {
    if (i % Math.round(1 / STEP / RATE) === 0) frames.push([...place(body), 1 + squash, ...(scene.extra ? scene.extra() : [])]);
    each(i * STEP, scene, bodies);
    jolt.Step(STEP, 1);
    // Il cherche son équilibre dès qu'il est près du sol, comme quelqu'un qui retombe sur ses pieds.
    const [, high, lean] = place(body);
    const turning = body.GetAngularVelocity().GetZ();
    if (high < REACH) body.SetAngularVelocity(V(0, 0, turning + (BALANCE * Math.sin(lean) - STEADY * turning) * STEP));
    const vy = body.GetLinearVelocity().GetY();
    const shock = vy - before + GRAVITY * STEP;
    if (shock > 0.35) pull -= Math.min(shock * 0.24, 3.4);
    if (shock > 1.2 && i * STEP * 1000 - (landings.at(-1) ?? -500) > 140) landings.push(Math.round(i * STEP * 1000));
    before = vy;
    pull += (-420 * squash - 17 * pull) * STEP;
    squash = Math.max(-0.26, Math.min(0.12, squash + pull * STEP));
  }
  Jolt.destroy(jolt);
  return { frames: unwind(frames), landings };
}

/** On finit pile à sa place, droit : le reste de l'écart fond sur les dernières images. */
function settle({ frames, landings }, keep = 4) {
  const last = frames.at(-1);
  const shift = last[0];
  const n = frames.length;
  const out = frames.map((frame, i) => {
    const calm = Math.max(0, (i - (n - 1 - 8)) / 8);
    return [frame[0] - shift, Math.max(0, frame[1] * (1 - calm)), frame[2] * (1 - calm), frame[3] + (1 - frame[3]) * calm, ...frame.slice(4).map((v, k) => (k === 0 ? v - shift : v))].slice(0, keep);
  });
  return { frames: out.map((frame) => frame.map((v) => Math.round(v * 1000) / 1000)), landings };
}

const tracks = {
  // Tombe du haut de la fenêtre, atterrit, rebondit un peu et retrouve l'équilibre.
  sky: settle(play((b) => ({ body: person(b, { x: 0, y: 4.6, angle: 0.24, spin: -0.5, bounce: 0.34 }) }), 1.7)),
  // Lancé depuis le bord : deux rebonds, un tour sur lui-même.
  toss: settle(play((b) => ({ body: person(b, { x: -3, y: 0.5, vx: 3.1, vy: 9.4, angle: 0, spin: 8.7, bounce: 0.42, friction: 0.7, settle: 0 }) }), 1.9)),
  // Arrive en glissade et freine des deux pieds.
  slide: settle(play((b) => ({ body: person(b, { x: -3, y: 0.01, vx: 6.6, angle: -0.34, bounce: 0, friction: 0.42, settle: 1.4 }) }), 1.6)),
  // Suspendu à un parachute qui se balance ; la toile s'envole ensuite.
  parachute: settle(
    play((b, physics) => {
      const body = person(b, { x: -0.55, y: 2.75, angle: 0.16, bounce: 0.12 });
      const shape = new Jolt.BoxShape(V(0.42, 0.16, 0.1), 0.02);
      const settings = new Jolt.BodyCreationSettings(shape, R(-0.95, 4.45), new Jolt.Quat(0, 0, 0, 1), Jolt.EMotionType_Dynamic, 1);
      settings.mAllowedDOFs = Jolt.EAllowedDOFs_Plane2D;
      settings.mGravityFactor = 0;
      settings.mAngularDamping = 3;
      const canopy = b.CreateBody(settings);
      b.AddBody(canopy.GetID(), Jolt.EActivation_Activate);
      const rope = new Jolt.DistanceConstraintSettings();
      rope.mSpace = Jolt.EConstraintSpace_LocalToBodyCOM;
      rope.mPoint1 = R(0, -0.16);
      rope.mPoint2 = R(0, 0.62);
      rope.mMinDistance = 0;
      rope.mMaxDistance = 0.62;
      const link = rope.Create(canopy, body);
      physics.AddConstraint(link);
      return { body, canopy, link, physics, extra: () => [canopy.GetPosition().GetX(), canopy.GetPosition().GetY(), tilt(canopy.GetRotation())] };
    }, 2.3, (t, scene) => {
      const { body, canopy, link, physics } = scene;
      const down = place(body)[1] < 0.03;
      if (down && !scene.free) {
        scene.free = true;
        physics.RemoveConstraint(link);
      }
      // L'air retient la toile : elle descend à vitesse constante, puis le vent l'emporte.
      canopy.SetLinearVelocity(scene.free ? V(canopy.GetLinearVelocity().GetX() + 9 * STEP, canopy.GetLinearVelocity().GetY() + 11 * STEP) : V(0.32, -2.35));
    }), 7),
  // Jaillit de la valise.
  trunk: settle(play((b) => ({ body: person(b, { x: 0, y: 0.12, vy: 10.6, angle: 0, spin: 0.35, bounce: 0.26 }) }), 1.55)),
  // Lâché par l'avion en papier qui passe.
  plane: settle(play((b) => ({ body: person(b, { x: -1.5, y: 2.7, vx: 2.5, vy: 1.6, angle: 0.3, spin: -1.1, bounce: 0.32, friction: 0.75 }) }), 1.7)),
  // Les animaux : quatre petits bonds.
  hops: settle(play((b) => ({ body: person(b, { x: -3, y: 0, vx: 2.6, vy: 3.7, bounce: 0, friction: 0.9, settle: 6 }) }), 1.75, (t, scene) => {
    const [, y] = place(scene.body);
    scene.count ??= 0;
    if (y < 0.012 && t - (scene.last ?? 0) > 0.2 && scene.count < 3) {
      scene.count += 1;
      scene.last = t;
      scene.body.SetLinearVelocity(V(2.6 - scene.count * 0.25, 3.7 - scene.count * 0.45));
    }
  })),
  // L'oiseau bat des ailes : des petits coups vers le haut contre la pesanteur, puis il se pose.
  flutter: settle(play((b) => ({ body: person(b, { x: -2.6, y: 2.3, vx: 1.75, vy: 1, angle: -0.12, bounce: 0, friction: 0.9, settle: 7 }) }), 1.9, (t, scene) => {
    const [, y] = place(scene.body);
    if (t < 1.05 && t - (scene.last ?? 0) > 0.17) {
      scene.last = t;
      scene.body.SetLinearVelocity(V(1.75, 1.15 - t * 0.9));
      scene.body.SetAngularVelocity(V(0, 0, 0.9));
    }
    if (y < 0.02) scene.body.SetLinearVelocity(V(scene.body.GetLinearVelocity().GetX() * 0.96, scene.body.GetLinearVelocity().GetY()));
  })),
  // Un pas après l'autre, en se dandinant.
  stroll: settle(play((b) => ({ body: person(b, { x: -2.4, y: 0, vx: 1.7, bounce: 0, friction: 0.9, settle: 5 }) }), 1.9, (t, scene) => {
    const [, y] = place(scene.body);
    scene.count ??= 0;
    if (y < 0.012 && t - (scene.last ?? -1) > 0.19 && scene.count < 7) {
      scene.count += 1;
      scene.last = t;
      scene.body.SetLinearVelocity(V(1.7, 1.9));
      scene.body.SetAngularVelocity(V(0, 0, scene.count % 2 ? 1.6 : -1.6));
    }
  })),
};

const lines = Object.entries(tracks).map(([name, { frames, landings }]) => {
  const columns = frames[0].map((_, k) => frames.map((frame) => frame[k]));
  const [x, y, turn, tall, ropeX, ropeY, ropeTurn] = columns.map((column) => `[${column.join(', ')}]`);
  return `  ${name}: {\n    ms: ${Math.round(((frames.length - 1) / RATE) * 1000)},\n    landings: [${landings.join(', ')}],\n    x: ${x},\n    y: ${y},\n    turn: ${turn},\n    tall: ${tall},\n${ropeX ? `    canopy: { x: ${ropeX}, y: ${ropeY}, turn: ${ropeTurn} },\n` : ''}  },`;
});
writeFileSync(
  join(HERE, '../../src/features/trip/arrivalTracks.ts'),
  `/** GÉNÉRÉ par \`docs/gang/physique.mjs\` (moteur physique Jolt) : ne pas modifier à la main. */

/**
 * Un mouvement enregistré, image par image. Unité : la taille du personnage ; \`y\` vers le haut, \`turn\` en radians,
 * \`tall\` : 1 = sa taille, moins = il s'écrase. \`landings\` : les instants (ms) où il touche le sol.
 */
export interface ArrivalTrack {
  ms: number;
  landings: readonly number[];
  x: readonly number[];
  y: readonly number[];
  turn: readonly number[];
  tall: readonly number[];
  canopy?: { x: readonly number[]; y: readonly number[]; turn: readonly number[] };
}

export const ARRIVAL_TRACKS = {
${lines.join('\n')}
} satisfies Record<string, ArrivalTrack>;

export type ArrivalTrackId = keyof typeof ARRIVAL_TRACKS;
`,
);
for (const [name, { frames, landings }] of Object.entries(tracks)) console.log(name, frames.length, 'images, touche', landings, 'départ', frames[0].slice(0, 3), 'penche au plus', Math.max(...frames.map((f) => Math.abs(f[2]))));
process.exit(0);
