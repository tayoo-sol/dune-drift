/**
 * GENERATED FILE - DO NOT EDIT.
 *
 * Source: packages/three-sdk/scripts/build-flat-types.ts
 * Regenerate: cd packages/three-sdk && bun run build:flat-types
 *
 * Platform-owned ambient declarations for dependency-free Remix game folders.
 */

declare module '@remix-gg/three/collide' {
import { Box3, Vector3 } from 'three';
/**
 * Collision QUERIES, not a physics engine.
 *
 * A solver is deliberately absent: `@dimforge/rapier3d-compat` is 2.0 MB of JS
 * with the wasm inlined as base64, against a ~623 KB three baseline — it would
 * roughly quadruple a published game. Portrait games (hop, stack, dodge,
 * runner) need to know *what is in the way*, and that is composition over
 * three's own `Box3`/`Vector3`. A game that genuinely needs a solver adds
 * Rapier itself and drives it from `update(step)`, which is one line because
 * the loop is already fixed-timestep.
 */
export type SweepResult = {
    hit: boolean;
    /** Fraction of the motion travelled before contact, 0..1. */
    time: number;
    normal: Vector3;
};
/**
 * Swept AABB against a set of static boxes: how far `box` can move along
 * `velocity` before it touches something, and the face it touched.
 *
 * This is the slab method. Discrete overlap tests are what let a fast-moving
 * player tunnel straight through the floor on a slow frame; sweeping cannot.
 *
 * Contact is measured against `contactEpsilon`, and the three states a real
 * game spends its time in all resolve here rather than in the caller:
 *
 * - **resting** (`box.min.y === obstacle.max.y`) reports a hit at `t = 0` with
 *   an upward normal, so the caller can cancel gravity and stay grounded;
 * - **sliding along** that same surface — no motion on the contact axis —
 *   reports no hit, because touching is not overlapping;
 * - **leaving** it (a jump) reports no hit, because the overlap window closed
 *   before this step began.
 */
export function sweepAabb(box: Box3, velocity: Vector3, obstacles: readonly Box3[], contactEpsilon?: number): SweepResult;
export type KinematicResult = {
    /** Where the box's centre ended up. */
    position: Vector3;
    /** Velocity after cancelling the components that hit something. */
    velocity: Vector3;
    grounded: boolean;
};
export type KinematicOptions = {
    /** Sweep/slide passes. 3 handles a corner; more is wasted work. */
    maxIterations?: number;
    /** Gap left at contact, in world units, so the next sweep starts outside. */
    slop?: number;
    /** How close counts as touching — contact, depenetration and grounding. */
    contactEpsilon?: number;
};
/**
 * The displacement that pushes `box` out of everything it is currently inside.
 *
 * A sweep cannot help a body that starts overlapping: there is no direction of
 * travel that leaves the obstacle, so every step reports a contact at t=0 and
 * the body never moves. Depenetration is the only way out, and games produce
 * the state constantly — a player authored at `y = platformTop` straddles the
 * surface by half its height, and anything spawned into a scene it did not
 * measure lands inside something.
 *
 * Per obstacle: the smallest of the six axis-aligned exits (the minimum
 * translation vector), applied immediately so the next obstacle is measured
 * against the already-displaced box. Summing every obstacle's MTV instead — the
 * obvious implementation — double-counts a body resting in a floor built from
 * two adjacent tiles, because both tiles ask for the same upward push and the
 * body pops out twice as far as it should.
 *
 * Bodies are pushed to exactly touching, not to touching-plus-a-nudge: contact
 * is a band, and `sweepAabb` already treats a body flush against a surface as
 * resting on it rather than stuck in it.
 *
 * Mutates nothing.
 */
export function depenetrate(box: Box3, obstacles: readonly Box3[], contactEpsilon?: number): Vector3;
/**
 * Moves a kinematic AABB through static geometry, sliding along contacts.
 *
 * The model, in the order it runs:
 *
 * 1. **Depenetrate.** Anything the body starts inside is escaped first, so the
 *    sweep is always asked a question it can answer.
 * 2. **Sweep and slide**, up to `maxIterations` times. A contact cancels the
 *    component of the motion pointing into the surface and keeps the rest, so a
 *    body resting on the ground still walks along it and a body against a wall
 *    still slides.
 * 3. **Probe for ground.** Grounded is a state — a surface within
 *    `contactEpsilon` under the body — not just a normal seen this step.
 *
 * Mutates nothing: `box` is read, and the caller applies the returned position.
 */
export function resolveKinematic(box: Box3, velocity: Vector3, obstacles: readonly Box3[], options?: KinematicOptions): KinematicResult;
/**
 * Uniform-grid broadphase.
 *
 * Testing every candidate against every other is O(n^2) and a phone notices at
 * a couple of hundred. Size cells around your typical object.
 */
export class Grid<T> {
    private readonly cellSize;
    private readonly cells;
    constructor(cellSize: number);
    insert(item: T, bounds: Box3): void;
    /** Candidates overlapping `bounds`, deduplicated. Still needs a narrow test. */
    query(bounds: Box3, out?: T[]): T[];
    clear(): void;
    private keysFor;
}
/** Indices of every box whose closest point is within `radius` of `center`. */
export function overlapSphere(center: Vector3, radius: number, boxes: readonly Box3[]): number[];
export {};
}
