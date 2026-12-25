/** 0 = venstre valg, 1 = høyre valg. */
export type Side = 0 | 1;

export type WaveSimulation = {
  /** Flytter væsken direkte til en side, uten animasjon. */
  snap: (side: Side) => void;
  /** Går `dt` sekunder fram mot `side`. Returnerer true når væsken er i ro. */
  step: (dt: number, side: Side) => boolean;
  /** SVG-path for væsken i en beholder på `width` x `height` piksler. */
  path: (width: number, height: number) => string;
};

type Spring = { position: number; velocity: number };
type Point = [x: number, y: number];

/** Væsken tegnes litt utenfor beholderen, så konturen skjules langs veggene. */
const BLEED = 4;
const SETTLED = 0.0015;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

const smoothstep = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

const stepSpring = (
  spring: Spring,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
) => {
  const acceleration =
    (target - spring.position) * stiffness - spring.velocity * damping;
  spring.velocity += acceleration * dt;
  spring.position += spring.velocity * dt;
};

const isSettled = (spring: Spring, target: number) =>
  Math.abs(spring.position - target) < SETTLED &&
  Math.abs(spring.velocity) < SETTLED * 10;

const toPath = (points: Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;

/** Uro i væsken: øker straks med farten og dør ut litt etter at den stopper. */
const nextEnergy = (energy: number, speed: number, dt: number) =>
  Math.max(energy * Math.exp(-3.2 * dt), clamp(speed));

/**
 * Bølge: den fremste kanten skyter fart, og den bakerste henger etter.
 * Væsken strekker seg derfor over begge valg før den samler seg igjen.
 */
export const createWaveSimulation = (): WaveSimulation => {
  const left: Spring = { position: 0, velocity: 0 };
  const right: Spring = { position: 0.5, velocity: 0 };
  let energy = 0;
  let phase = 0;

  return {
    snap(side) {
      Object.assign(left, { position: side * 0.5, velocity: 0 });
      Object.assign(right, { position: 0.5 + side * 0.5, velocity: 0 });
      energy = 0;
    },
    step(dt, side) {
      const [lead, trail] = side === 1 ? [right, left] : [left, right];
      const leadTarget = side;
      stepSpring(lead, leadTarget, 150, 21, dt);
      stepSpring(trail, 0.5, 62, 12.5, dt);

      const speed = Math.max(Math.abs(left.velocity), Math.abs(right.velocity));
      energy = nextEnergy(energy, speed / 1.4, dt);
      phase += dt * 11;

      return (
        isSettled(lead, leadTarget) && isSettled(trail, 0.5) && energy < 0.01
      );
    },
    path(width, height) {
      const edge = (spring: Spring, offset: number): Point[] => {
        const position = clamp(spring.position);
        const wallDistance = Math.min(position, 1 - position);
        // Bølgene dempes mot veggen, så det aldri oppstår glipper der.
        const freedom = smoothstep(wallDistance / 0.14);
        const amplitude = energy * freedom * height * 0.24;
        const bulge = clamp(spring.velocity / 1.6, -1, 1) * freedom * height;
        const x = lerp(-BLEED, width + BLEED, position);
        const segments = 28;

        return Array.from({ length: segments + 1 }, (_, index) => {
          const y = index / segments;
          const ripple =
            Math.sin(y * 7 + phase + offset) * 0.7 +
            Math.sin(y * 12 - phase * 1.4 + offset) * 0.3;
          // Midten av fronten ligger foran, fordi væsken bremses langs kantene.
          const front = (1 - (2 * y - 1) ** 2 - 0.5) * 0.55;
          return [
            x + ripple * amplitude + front * bulge,
            lerp(-BLEED, height + BLEED, y),
          ];
        });
      };

      return toPath([...edge(left, 0), ...edge(right, 2).reverse()]);
    },
  };
};
