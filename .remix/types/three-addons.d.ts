/**
 * GENERATED FILE - DO NOT EDIT.
 *
 * Source: packages/three-sdk/scripts/build-flat-types.ts
 * Regenerate: cd packages/three-sdk && bun run build:flat-types
 *
 * Platform-owned ambient declarations for dependency-free Remix game folders.
 */

declare module 'three/addons/controls/OrbitControls.js' {
import { Camera, Controls, MOUSE, TOUCH, Vector3 } from "three";
export interface OrbitControlsEventMap {
    /**
     * Fires when the camera has been transformed by the controls.
     */
    change: {};
    /**
     * Fires when an interaction was initiated.
     */
    start: {};
    /**
     * Fires when an interaction has finished.
     */
    end: {};
}
/**
 * Orbit controls allow the camera to orbit around a target.
 */
class OrbitControls<TCamera extends Camera = Camera> extends Controls<OrbitControlsEventMap, TCamera> {
    /**
     * The focus point of the controls, the {@link .object} orbits around this. It can be updated manually at any point
     * to change the focus of the controls.
     */
    target: Vector3;
    /**
     * The focus point of the {@link .minTargetRadius} and {@link .maxTargetRadius} limits. It can be updated manually
     * at any point to change the center of interest for the {@link .target}.
     */
    cursor: Vector3;
    /**
     * How far you can dolly in ( {@link PerspectiveCamera} only ). Default is 0.
     */
    minDistance: number;
    /**
     * How far you can dolly out ( {@link PerspectiveCamera} only ). Default is Infinity.
     */
    maxDistance: number;
    /**
     * How far you can zoom in ( {@link OrthographicCamera} only ). Default is 0.
     */
    minZoom: number;
    /**
     * How far you can zoom out ( {@link OrthographicCamera} only ). Default is Infinity.
     */
    maxZoom: number;
    /**
     * How close you can get the target to the 3D {@link .cursor}. Default is 0.
     */
    minTargetRadius: number;
    /**
     * How far you can move the target from the 3D {@link .cursor}. Default is Infinity.
     */
    maxTargetRadius: number;
    /**
     * How far you can orbit vertically, lower limit. Range is 0 to Math.PI radians, and default is 0.
     */
    minPolarAngle: number;
    /**
     * How far you can orbit vertically, upper limit. Range is 0 to Math.PI radians, and default is Math.PI.
     */
    maxPolarAngle: number;
    /**
     * How far you can orbit horizontally, lower limit. If set, the interval [ min, max ] must be a sub-interval of
     * [ - 2 PI, 2 PI ], with ( max - min < 2 PI ). Default is Infinity.
     */
    minAzimuthAngle: number;
    /**
     * How far you can orbit horizontally, upper limit. If set, the interval [ min, max ] must be a sub-interval of
     * [ - 2 PI, 2 PI ], with ( max - min < 2 PI ). Default is Infinity.
     */
    maxAzimuthAngle: number;
    /**
     * Set to true to enable damping (inertia), which can be used to give a sense of weight to the controls. Default is
     * false.
     * Note that if this is enabled, you must call {@link .update}() in your animation loop.
     */
    enableDamping: boolean;
    /**
     * The damping inertia used if .enableDamping is set to true. Default is `0.05`.
     * Note that for this to work, you must call {@link .update}() in your animation loop.
     */
    dampingFactor: number;
    /**
     * Enable or disable zooming (dollying) of the camera.
     */
    enableZoom: boolean;
    /**
     * Speed of zooming / dollying. Default is 1.
     */
    zoomSpeed: number;
    /**
     * Enable or disable horizontal and vertical rotation of the camera. Default is true.
     * Note that it is possible to disable a single axis by setting the min and max of the
     * [polar angle]{@link .minPolarAngle} or [azimuth angle]{@link .minAzimuthAngle} to the same value, which will
     * cause the vertical or horizontal rotation to be fixed at that value.
     */
    enableRotate: boolean;
    /**
     * Speed of rotation. Default is 1.
     */
    rotateSpeed: number;
    /**
     * How fast to rotate the camera when the keyboard is used. Default is 1.
     */
    keyRotateSpeed: number;
    /**
     * Enable or disable camera panning. Default is true.
     */
    enablePan: boolean;
    /**
     * Speed of panning. Default is 1.
     */
    panSpeed: number;
    /**
     * Defines how the camera's position is translated when panning. If true, the camera pans in screen space.
     * Otherwise, the camera pans in the plane orthogonal to the camera's up direction. Default is `true`.
     */
    screenSpacePanning: boolean;
    /**
     * How fast to pan the camera when the keyboard is used. Default is 7.0 pixels per keypress.
     */
    keyPanSpeed: number;
    /**
     * Setting this property to `true` allows to zoom to the cursor's position. Default is `false`.
     */
    zoomToCursor: boolean;
    /**
     * Set to true to automatically rotate around the target.
     * Note that if this is enabled, you must call {@link .update}() in your animation loop. If you want the auto-rotate speed
     * to be independent of the frame rate (the refresh rate of the display), you must pass the time `deltaTime`, in
     * seconds, to {@link .update}().
     */
    autoRotate: boolean;
    /**
     * How fast to rotate around the target if {@link .autoRotate} is true. Default is 2.0, which equates to 30 seconds
     * per orbit at 60fps.
     * Note that if {@link .autoRotate} is enabled, you must call {@link .update}() in your animation loop.
     */
    autoRotateSpeed: number;
    /**
     * This object contains references to the keycodes for controlling camera panning. Default is the 4 arrow keys.
     */
    keys: {
        LEFT: string;
        UP: string;
        RIGHT: string;
        BOTTOM: string;
    };
    /**
     * This object contains references to the mouse actions used by the controls.
     */
    mouseButtons: {
        LEFT?: MOUSE | null | undefined;
        MIDDLE?: MOUSE | null | undefined;
        RIGHT?: MOUSE | null | undefined;
    };
    /**
     * This object contains references to the touch actions used by the controls.
     */
    touches: {
        ONE?: TOUCH | null | undefined;
        TWO?: TOUCH | null | undefined;
    };
    /**
     * Used internally by the {@link .saveState} and {@link .reset} methods.
     */
    target0: Vector3;
    /**
     * Used internally by the {@link .saveState} and {@link .reset} methods.
     */
    position0: Vector3;
    /**
     * Used internally by the {@link .saveState} and {@link .reset} methods.
     */
    zoom0: number;
    /**
     * @param object The camera to be controlled. The camera must not be a child of another object, unless that object
     * is the scene itself.
     * @param domElement The HTML element used for event listeners. (optional)
     */
    constructor(object: TCamera, domElement?: HTMLElement | SVGElement | null);
    set cursorStyle(type: "auto" | "grab");
    get cursorStyle(): "auto" | "grab";
    /**
     * Get the current vertical rotation, in radians.
     */
    getPolarAngle(): number;
    /**
     * Get the current horizontal rotation, in radians.
     */
    getAzimuthalAngle(): number;
    /**
     * Returns the distance from the camera to the target.
     */
    getDistance(): number;
    /**
     * Adds key event listeners to the given DOM element. `window` is a recommended argument for using this method.
     * @param domElement
     */
    listenToKeyEvents(domElement: HTMLElement | Window): void;
    /**
     * Removes the key event listener previously defined with {@link .listenToKeyEvents}().
     */
    stopListenToKeyEvents(): void;
    /**
     * Save the current state of the controls. This can later be recovered with {@link .reset}.
     */
    saveState(): void;
    /**
     * Reset the controls to their state from either the last time the {@link .saveState} was called, or the initial
     * state.
     */
    reset(): void;
    /**
     * Programmatically pan the camera.
     *
     * @param {number} deltaX - The horizontal pan amount in pixels.
     * @param {number} deltaY - The vertical pan amount in pixels.
     */
    pan(deltaX: number, deltaY: number): void;
    /**
     * Programmatically dolly in (zoom in for perspective camera).
     *
     * @param {number} dollyScale - The dolly scale factor.
     */
    dollyIn(dollyScale: number): void;
    /**
     * Programmatically dolly out (zoom out for perspective camera).
     *
     * @param {number} dollyScale - The dolly scale factor.
     */
    dollyOut(dollyScale: number): void;
    /**
     * Programmatically rotate the camera left (around the vertical axis).
     *
     * @param {number} angle - The rotation angle in radians.
     */
    rotateLeft(angle: number): void;
    /**
     * Programmatically rotate the camera up (around the horizontal axis).
     *
     * @param {number} angle - The rotation angle in radians.
     */
    rotateUp(angle: number): void;
    /**
     * Update the controls. Must be called after any manual changes to the camera's transform, or in the update loop if
     * {@link .autoRotate} or {@link .enableDamping} are set. `deltaTime`, in seconds, is optional, and is only required
     * if you want the auto-rotate speed to be independent of the frame rate (the refresh rate of the display).
     */
    update(deltaTime?: number | null): boolean;
}
export { OrbitControls };
}

declare module 'three/examples/jsm/controls/OrbitControls.js' {
export * from 'three/addons/controls/OrbitControls.js';
}

declare module 'three/addons/controls/PointerLockControls.js' {
import { Camera, Controls, Vector3 } from "three";
export interface PointerLockControlsEventMap {
    /**
     * Fires when the user moves the mouse.
     */
    change: {};
    /**
     * Fires when the pointer lock status is "locked" (in other words: the mouse is captured).
     */
    lock: {};
    /**
     * Fires when the pointer lock status is "unlocked" (in other words: the mouse is not captured anymore).
     */
    unlock: {};
}
/**
 * The implementation of this class is based on the [Pointer Lock API]{@link https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API}.
 * {@link PointerLockControls} is a perfect choice for first person 3D games.
 */
class PointerLockControls extends Controls<PointerLockControlsEventMap> {
    /**
     * Whether or not the controls are locked.
     */
    isLocked: boolean;
    /**
     * Camera pitch, lower limit. Range is 0 to Math.PI radians. Default is 0.
     */
    minPolarAngle: number;
    /**
     * Camera pitch, upper limit. Range is 0 to Math.PI radians. Default is Math.PI.
     */
    maxPolarAngle: number;
    /**
     * Multiplier for how much the pointer movement influences the camera rotation. Default is 1.
     */
    pointerSpeed: number;
    /**
     * Creates a new instance of {@link PointerLockControls}.
     * @param camera The camera of the rendered scene.
     * @param domElement The HTML element used for event listeners.
     */
    constructor(camera: Camera, domElement?: HTMLElement | SVGElement | null);
    /**
     * Returns the look direction of the camera.
     * @param v The target vector.
     */
    getDirection(v: Vector3): Vector3;
    /**
     * Moves the camera forward parallel to the xz-plane. Assumes camera.up is y-up.
     * @param distance The signed distance.
     */
    moveForward(distance: number): void;
    /**
     * Moves the camera sidewards parallel to the xz-plane.
     * @param distance The signed distance.
     */
    moveRight(distance: number): void;
    /**
     * Activates the pointer lock.
     *
     * @param {boolean} [unadjustedMovement=false] - Disables OS-level adjustment for mouse acceleration, and accesses raw mouse input instead.
     * Setting it to true will disable mouse acceleration.
     */
    lock(unadjustedMovement?: boolean): void;
    /**
     * Exits the pointer lock.
     */
    unlock(): void;
}
export { PointerLockControls };
}

declare module 'three/examples/jsm/controls/PointerLockControls.js' {
export * from 'three/addons/controls/PointerLockControls.js';
}

declare module 'three/addons/environments/RoomEnvironment.js' {
import { Scene } from "three";
export class RoomEnvironment extends Scene {
    constructor();
    dispose(): void;
}
}

declare module 'three/examples/jsm/environments/RoomEnvironment.js' {
export * from 'three/addons/environments/RoomEnvironment.js';
}

declare module 'three/addons/geometries/RoundedBoxGeometry.js' {
import { BoxGeometry } from "three";
export class RoundedBoxGeometry extends BoxGeometry {
    constructor(width?: number, height?: number, depth?: number, segments?: number, radius?: number);
}
}

declare module 'three/examples/jsm/geometries/RoundedBoxGeometry.js' {
export * from 'three/addons/geometries/RoundedBoxGeometry.js';
}

declare module 'three/addons/geometries/TextGeometry.js' {
import { ExtrudeGeometry, ExtrudeGeometryOptions, Shape } from "three";
import { Font } from "three/addons/loaders/FontLoader.js";
export interface TextGeometryParameters extends ExtrudeGeometryOptions {
    /**
     * The font.
     */
    font: Font;
    /**
     * The text size.
     * @default 100
     */
    size?: number | undefined;
    /**
     * Depth to extrude the shape.
     * @default 50
     */
    depth?: number | undefined;
    /**
     * Whether to beveling to the shape or not.
     * @default false
     */
    bevelEnabled?: boolean | undefined;
    /**
     * How deep into the original shape the bevel goes.
     * @default 10
     */
    bevelThickness?: number | undefined;
    /**
     * Distance from the shape outline that the bevel extends.
     * @default 8
     */
    bevelSize?: number | undefined;
    direction?: "ltr" | "rtl" | "tb" | undefined;
}
/**
 * A class for generating text as a single geometry. It is constructed by providing a string of text, and a set of
 * parameters consisting of a loaded font and extrude settings.
 *
 * See the {@link FontLoader} page for additional details.
 *
 * `TextGeometry` uses [typeface.json](http://gero3.github.io/facetype.js/) generated fonts.
 * Some existing fonts can be found located in `/examples/fonts`.
 *
 * ```js
 * const loader = new FontLoader();
 * const font = await loader.loadAsync( 'fonts/helvetiker_regular.typeface.json' );
 * const geometry = new TextGeometry( 'Hello three.js!', {
 * 	font: font,
 * 	size: 80,
 * 	depth: 5,
 * 	curveSegments: 12
 * } );
 * ```
 *
 * @augments ExtrudeGeometry
 * @three_import import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
 */
class TextGeometry extends ExtrudeGeometry {
    /**
     * Constructs a new text geometry.
     *
     * @param {string} text - The text that should be transformed into a geometry.
     * @param {TextGeometry~Options} [parameters] - The text settings.
     */
    constructor(text: string, parameters?: TextGeometryParameters);
    /**
     * Holds the constructor parameters that have been
     * used to generate the geometry. Any modification
     * after instantiation does not change the geometry.
     *
     * @type {Object}
     */
    readonly parameters: {
        readonly shapes: Shape | Shape[];
        readonly options: TextGeometryParameters;
    };
}
export { TextGeometry };
}

declare module 'three/examples/jsm/geometries/TextGeometry.js' {
export * from 'three/addons/geometries/TextGeometry.js';
}

declare module 'three/addons/libs/meshopt_decoder.module.js' {
// This file is part of meshoptimizer library and is distributed under the terms of MIT License.
// Copyright (C) 2016-2026, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)
export const MeshoptDecoder: {
    supported: boolean;
    ready: Promise<void>;
    decodeVertexBuffer: (target: Uint8Array, count: number, size: number, source: Uint8Array, filter?: string) => void;
    decodeIndexBuffer: (target: Uint8Array, count: number, size: number, source: Uint8Array) => void;
    decodeIndexSequence: (target: Uint8Array, count: number, size: number, source: Uint8Array) => void;
    decodeGltfBuffer: (target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string, filter?: string) => void;
    useWorkers: (count: number) => void;
    decodeGltfBufferAsync: (count: number, size: number, source: Uint8Array, mode: string, filter?: string) => Promise<Uint8Array>;
};
}

declare module 'three/examples/jsm/libs/meshopt_decoder.module.js' {
export * from 'three/addons/libs/meshopt_decoder.module.js';
}

declare module 'three/addons/loaders/DRACOLoader.js' {
import { BufferGeometry, Loader, LoadingManager } from "three";
interface DecoderPaths {
    js: string;
    wasm: string;
}
const DRACO_GLTF_CONFIG: DecoderPaths;
class DRACOLoader extends Loader<BufferGeometry> {
    constructor(manager?: LoadingManager);
    setDecoderPath(path: string | DecoderPaths): this;
    /**
     * @deprecated setDecoderConfig to has been deprecated and will be removed in r194.
     */
    setDecoderConfig(config: object): this;
    setWorkerLimit(workerLimit: number): this;
    load(url: string, onLoad?: (data: BufferGeometry) => void, onProgress?: (event: ProgressEvent) => void, onError?: (err: unknown) => void): void;
    parse(buffer: ArrayBuffer, onLoad?: (geometry: BufferGeometry) => void, onError?: (err: unknown) => void): void;
    preload(): this;
    dispose(): this;
}
export { DRACO_GLTF_CONFIG, DRACOLoader };
}

declare module 'three/examples/jsm/loaders/DRACOLoader.js' {
export * from 'three/addons/loaders/DRACOLoader.js';
}

declare module 'three/addons/loaders/FontLoader.js' {
import { Loader, LoadingManager, Shape } from "three";
export interface FontData {
    glyphs: Record<string, {
        ha: number;
        x_min: number;
        x_max: number;
        o?: string | undefined;
    }>;
    familyName: string;
    ascender: number;
    descender: number;
    underlinePosition: number;
    underlineThickness: number;
    boundingBox: {
        yMin: number;
        xMin: number;
        yMax: number;
        xMax: number;
    };
    resolution: number;
    original_font_information: Record<string, string>;
}
export class FontLoader extends Loader<Font> {
    constructor(manager?: LoadingManager);
    load(url: string, onLoad?: (data: Font) => void, onProgress?: (event: ProgressEvent) => void, onError?: (err: unknown) => void): void;
    parse(json: FontData): Font;
}
export class Font {
    readonly isFont: true;
    /**
     * @default 'Font'
     */
    type: string;
    data: FontData;
    constructor(data: FontData);
    generateShapes(text: string, size?: number, direction?: "ltr" | "rtl" | "tb"): Shape[];
}
}

declare module 'three/examples/jsm/loaders/FontLoader.js' {
export * from 'three/addons/loaders/FontLoader.js';
}

declare module 'three/addons/loaders/GLTFLoader.js' {
import { AnimationClip, BufferAttribute, BufferGeometry, Camera, FileLoader, Group, ImageBitmapLoader, InterleavedBufferAttribute, Loader, LoadingManager, Material, Mesh, MeshStandardMaterial, Object3D, Skeleton, SkinnedMesh, Texture, TextureLoader, } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
export interface GLTF {
    animations: AnimationClip[];
    scene: Group;
    scenes: Group[];
    cameras: Camera[];
    asset: {
        copyright?: string | undefined;
        generator?: string | undefined;
        version?: string | undefined;
        minVersion?: string | undefined;
        extensions?: any;
        extras?: any;
    };
    parser: GLTFParser;
    userData: Record<string, any>;
}
export class GLTFLoader extends Loader<GLTF> {
    dracoLoader: DRACOLoader | null;
    ktx2Loader: KTX2Loader | null;
    meshoptDecoder: typeof MeshoptDecoder | null;
    constructor(manager?: LoadingManager);
    setDRACOLoader(dracoLoader: DRACOLoader | null): this;
    setKTX2Loader(ktx2Loader: KTX2Loader | null): this;
    setMeshoptDecoder(meshoptDecoder: typeof MeshoptDecoder | null): this;
    register(callback: (parser: GLTFParser) => GLTFLoaderPlugin): this;
    unregister(callback: (parser: GLTFParser) => GLTFLoaderPlugin): this;
    parse(data: ArrayBuffer | string, path: string, onLoad: (gltf: GLTF) => void, onError?: (event: ErrorEvent) => void): void;
    parseAsync(data: ArrayBuffer | string, path: string): Promise<GLTF>;
}
export type GLTFReferenceType = "materials" | "nodes" | "textures" | "meshes";
export interface GLTFReference {
    materials?: number;
    nodes?: number;
    textures?: number;
    meshes?: number;
}
export class GLTFParser {
    json: any;
    options: {
        path: string;
        manager: LoadingManager;
        ktx2Loader: KTX2Loader;
        meshoptDecoder: any;
        crossOrigin: string;
        requestHeader: {
            [header: string]: string;
        };
    };
    fileLoader: FileLoader;
    textureLoader: TextureLoader | ImageBitmapLoader;
    plugins: {
        [name: string]: GLTFLoaderPlugin;
    };
    extensions: {
        [name: string]: any;
    };
    associations: Map<Object3D | Material | Texture, GLTFReference>;
    setExtensions(extensions: {
        [name: string]: any;
    }): void;
    setPlugins(plugins: {
        [name: string]: GLTFLoaderPlugin;
    }): void;
    parse(onLoad: (gltf: GLTF) => void, onError?: (event: ErrorEvent) => void): void;
    getDependency: (type: string, index: number) => Promise<any>;
    getDependencies: (type: string) => Promise<any[]>;
    loadBuffer: (bufferIndex: number) => Promise<ArrayBuffer>;
    loadBufferView: (bufferViewIndex: number) => Promise<ArrayBuffer>;
    loadAccessor: (accessorIndex: number) => Promise<BufferAttribute | InterleavedBufferAttribute>;
    loadTexture: (textureIndex: number) => Promise<Texture>;
    loadTextureImage: (textureIndex: number, sourceIndex: number, loader: Loader) => Promise<Texture>;
    loadImageSource: (sourceIndex: number, loader: Loader) => Promise<Texture>;
    assignTexture: (materialParams: {
        [key: string]: any;
    }, mapName: string, mapDef: {
        index: number;
        texCoord?: number | undefined;
        extensions?: any;
    }, colorSpace?: string | undefined) => Promise<Texture | null>;
    assignFinalMaterial: (object: Mesh) => void;
    getMaterialType: () => typeof MeshStandardMaterial;
    loadMaterial: (materialIndex: number) => Promise<Material>;
    createUniqueName: (originalName: string) => string;
    createNodeMesh: (nodeIndex: number) => Promise<Group | Mesh | SkinnedMesh>;
    loadGeometries: (
    /**
     * GLTF.Primitive[]
     * See: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/schema/mesh.primitive.schema.json
     */
    primitives: Array<{
        [key: string]: any;
    }>) => Promise<BufferGeometry[]>;
    loadMesh: (meshIndex: number) => Promise<Group | Mesh | SkinnedMesh>;
    loadCamera: (cameraIndex: number) => Promise<Camera>;
    loadSkin: (skinIndex: number) => Promise<Skeleton>;
    loadAnimation: (animationIndex: number) => Promise<AnimationClip>;
    loadNode: (nodeIndex: number) => Promise<Object3D>;
    loadScene: () => Promise<Group>;
}
export interface GLTFLoaderPlugin {
    readonly name: string;
    beforeRoot?: (() => Promise<void> | null) | undefined;
    afterRoot?: ((result: GLTF) => Promise<void> | null) | undefined;
    loadNode?: ((nodeIndex: number) => Promise<Object3D> | null) | undefined;
    loadMesh?: ((meshIndex: number) => Promise<Group | Mesh | SkinnedMesh> | null) | undefined;
    loadBufferView?: ((bufferViewIndex: number) => Promise<ArrayBuffer> | null) | undefined;
    loadMaterial?: ((materialIndex: number) => Promise<Material> | null) | undefined;
    loadTexture?: ((textureIndex: number) => Promise<Texture> | null) | undefined;
    getMaterialType?: ((materialIndex: number) => typeof Material | null) | undefined;
    extendMaterialParams?: ((materialIndex: number, materialParams: {
        [key: string]: any;
    }) => Promise<any> | null) | undefined;
    createNodeMesh?: ((nodeIndex: number) => Promise<Group | Mesh | SkinnedMesh> | null) | undefined;
    createNodeAttachment?: ((nodeIndex: number) => Promise<Object3D> | null) | undefined;
}
}

declare module 'three/examples/jsm/loaders/GLTFLoader.js' {
export * from 'three/addons/loaders/GLTFLoader.js';
}

declare module 'three/addons/loaders/KTX2Loader.js' {
import { CompressedTexture, Loader, LoadingManager, WebGLRenderer } from "three";
type Renderer = never;
type WebGPURenderer = never;
import { WorkerPool } from "three/addons/utils/WorkerPool.js";
export interface KTX2LoaderWorkerConfig {
    astcSupported: boolean;
    astcHDRSupported: boolean;
    etc1Supported: boolean;
    etc2Supported: boolean;
    dxtSupported: boolean;
    bptcSupported: boolean;
    pvrtcSupported: boolean;
}
export class KTX2Loader extends Loader<CompressedTexture> {
    transcoderPath: string;
    transcoderBinary: ArrayBuffer | null;
    transcoderPending: Promise<void> | null;
    workerPool: WorkerPool;
    workerSourceURL: string;
    workerConfig: KTX2LoaderWorkerConfig;
    constructor(manager?: LoadingManager);
    /**
     * The WASM transcoder and JS wrapper are available from the examples/jsm/libs/basis directory.
     * @param path Path to folder containing the WASM transcoder and JS wrapper.
     */
    setTranscoderPath(path: string): this;
    /**
     * Sets the maximum number of web workers to be allocated by this instance.
     * @param limit Maximum number of workers. Default is '4'.
     */
    setWorkerLimit(limit: number): this;
    /**
     * "detectSupportAsync()" has been deprecated. Use "detectSupport()" and "await renderer.init();" when creating the renderer.
     */
    detectSupportAsync(renderer: Renderer): Promise<this>;
    /**
     * Detects hardware support for available compressed texture formats, to determine the output format for the
     * transcoder. Must be called before loading a texture.
     * @param renderer A renderer instance.
     */
    detectSupport(renderer: WebGLRenderer | WebGPURenderer): this;
    init(): Promise<void>;
    parse(buffer: ArrayBuffer, onLoad?: (texture: CompressedTexture) => void, onError?: (err: unknown) => void): void;
    /**
     * Disposes the loader object, de-allocating any Web Workers created.
     */
    dispose(): void;
}
}

declare module 'three/examples/jsm/loaders/KTX2Loader.js' {
export * from 'three/addons/loaders/KTX2Loader.js';
}

declare module 'three/addons/math/Capsule.js' {
import { Box3, Line3, Vector3 } from "three";
export class Capsule {
    constructor(start?: Vector3, end?: Vector3, radius?: number);
    start: Vector3;
    end: Vector3;
    radius: number;
    set(start: Vector3, end: Vector3, radius: number): this;
    clone(): Capsule;
    copy(capsule: Capsule): this;
    getCenter(target: Vector3): Vector3;
    translate(v: Vector3): this;
    checkAABBAxis(p1x: number, p1y: number, p2x: number, p2y: number, minx: number, maxx: number, miny: number, maxy: number, radius: number): boolean;
    intersectsBox(box: Box3): boolean;
}
}

declare module 'three/examples/jsm/math/Capsule.js' {
export * from 'three/addons/math/Capsule.js';
}

declare module 'three/addons/math/ImprovedNoise.js' {
export class ImprovedNoise {
    constructor();
    noise(x: number, y: number, z: number): number;
}
}

declare module 'three/examples/jsm/math/ImprovedNoise.js' {
export * from 'three/addons/math/ImprovedNoise.js';
}

declare module 'three/addons/math/Octree.js' {
import { Box3, Layers, Object3D, Ray, Sphere, Triangle, Vector3 } from "three";
import { Capsule } from "three/addons/math/Capsule.js";
interface OctreeTriangleIntersection {
    normal: Vector3;
    point: Vector3;
    depth: number;
}
interface OctreeIntersection {
    normal: Vector3;
    depth: number;
}
interface OctreeRayIntersection {
    distance: number;
    triangle: Triangle;
    position: Vector3;
}
class Octree {
    box: Box3 | undefined;
    bounds: Box3;
    layers: Layers;
    trianglesPerLeaf: number;
    maxLevel: number;
    subTrees: Octree[];
    triangles: Triangle[];
    constructor(box?: Box3);
    addTriangle(triangle: Triangle): this;
    calcBox(): this;
    split(level: number): this;
    build(): this;
    getRayTriangles(ray: Ray, triangles: Triangle[]): Triangle[];
    triangleCapsuleIntersect(capsule: Capsule, triangle: Triangle): OctreeTriangleIntersection | false;
    triangleBoxIntersect(box: Box3, triangle: Triangle): OctreeTriangleIntersection | false;
    triangleSphereIntersect(sphere: Sphere, triangle: Triangle): OctreeTriangleIntersection | false;
    getSphereTriangles(sphere: Sphere, triangles: Triangle[]): void;
    getBoxTriangles(box: Box3, triangles: Triangle[]): void;
    getCapsuleTriangles(capsule: Capsule, triangles: Triangle[]): void;
    boxIntersect(box: Box3): OctreeIntersection | false;
    sphereIntersect(sphere: Sphere): OctreeIntersection | false;
    capsuleIntersect(capsule: Capsule): OctreeIntersection | false;
    rayIntersect(ray: Ray): OctreeRayIntersection | false;
    fromGraphNode(group: Object3D): this;
    clear(): this;
}
export { Octree };
}

declare module 'three/examples/jsm/math/Octree.js' {
export * from 'three/addons/math/Octree.js';
}

declare module 'three/addons/math/SimplexNoise.js' {
export class SimplexNoise {
    constructor(r?: object);
    dot(g: number[], x: number, y: number): number;
    dot3(g: number[], x: number, y: number, z: number): number;
    dot4(g: number[], x: number, y: number, z: number, w: number): number;
    noise(xin: number, yin: number): number;
    noise3d(xin: number, yin: number, zin: number): number;
    noise4d(x: number, y: number, z: number, w: number): number;
}
}

declare module 'three/examples/jsm/math/SimplexNoise.js' {
export * from 'three/addons/math/SimplexNoise.js';
}

declare module 'three/addons/objects/Sky.js' {
import { BoxGeometry, Mesh, ShaderMaterial } from "three";
/**
 * {@link Sky} creates a ready to go sky environment for your scenes.
 *
 * @example
 * const sky = new Sky();
 * sky.scale.setScalar( 450000 );
 *
 * const phi = MathUtils.degToRad( 90 );
 * const theta = MathUtils.degToRad( 180 );
 * const sunPosition = new Vector3().setFromSphericalCoords( 1, phi, theta );
 *
 * sky.material.uniforms.sunPosition.value = sunPosition;
 *
 * scene.add( sky );
 */
export class Sky extends Mesh {
    /**
     * Create a new {@link Sky} instance.
     */
    constructor();
    geometry: BoxGeometry;
    material: ShaderMaterial;
    static SkyShader: object;
}
}

declare module 'three/examples/jsm/objects/Sky.js' {
export * from 'three/addons/objects/Sky.js';
}

declare module 'three/addons/objects/Water.js' {
import { BufferGeometry, ColorRepresentation, Mesh, ShaderMaterial, Side, Texture, Vector3 } from "three";
export interface WaterOptions {
    textureWidth?: number;
    textureHeight?: number;
    clipBias?: number;
    alpha?: number;
    time?: number;
    waterNormals?: Texture;
    sunDirection?: Vector3;
    sunColor?: ColorRepresentation;
    waterColor?: ColorRepresentation;
    eye?: Vector3;
    distortionScale?: number;
    side?: Side;
    fog?: boolean;
}
export class Water extends Mesh {
    material: ShaderMaterial;
    constructor(geometry: BufferGeometry, options: WaterOptions);
}
}

declare module 'three/examples/jsm/objects/Water.js' {
export * from 'three/addons/objects/Water.js';
}

declare module 'three/addons/postprocessing/EffectComposer.js' {
import { Timer, WebGLRenderer, WebGLRenderTarget } from "three";
import { Pass } from "three/addons/postprocessing/Pass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
class EffectComposer {
    renderer: WebGLRenderer;
    renderTarget1: WebGLRenderTarget;
    renderTarget2: WebGLRenderTarget;
    writeBuffer: WebGLRenderTarget;
    readBuffer: WebGLRenderTarget;
    renderToScreen: boolean;
    passes: Pass[];
    copyPass: ShaderPass;
    timer: Timer;
    constructor(renderer: WebGLRenderer, renderTarget?: WebGLRenderTarget);
    swapBuffers(): void;
    addPass(pass: Pass): void;
    insertPass(pass: Pass, index: number): void;
    removePass(pass: Pass): void;
    isLastEnabledPass(passIndex: number): boolean;
    render(deltaTime?: number): void;
    reset(renderTarget?: WebGLRenderTarget): void;
    setSize(width: number, height: number): void;
    setPixelRatio(pixelRatio: number): void;
    dispose(): void;
}
export { EffectComposer };
}

declare module 'three/examples/jsm/postprocessing/EffectComposer.js' {
export * from 'three/addons/postprocessing/EffectComposer.js';
}

declare module 'three/addons/postprocessing/OutputPass.js' {
import { IUniform, RawShaderMaterial } from "three";
import { Pass } from "three/addons/postprocessing/Pass.js";
class OutputPass extends Pass {
    readonly isOutputPass: true;
    uniforms: Record<string, IUniform>;
    material: RawShaderMaterial;
    constructor();
}
export { OutputPass };
}

declare module 'three/examples/jsm/postprocessing/OutputPass.js' {
export * from 'three/addons/postprocessing/OutputPass.js';
}

declare module 'three/addons/postprocessing/Pass.js' {
import { Material, WebGLRenderer, WebGLRenderTarget } from "three";
export class Pass {
    constructor();
    isPass: boolean;
    enabled: boolean;
    needsSwap: boolean;
    clear: boolean;
    renderToScreen: boolean;
    setSize(width: number, height: number): void;
    render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget, deltaTime: number, maskActive: boolean): void;
    dispose(): void;
}
export class FullScreenQuad {
    constructor(material?: Material);
    render(renderer: WebGLRenderer): void;
    dispose(): void;
    material: Material;
}
}

declare module 'three/examples/jsm/postprocessing/Pass.js' {
export * from 'three/addons/postprocessing/Pass.js';
}

declare module 'three/addons/postprocessing/RenderPass.js' {
import { Camera, Color, Material, Scene } from "three";
import { Pass } from "three/addons/postprocessing/Pass.js";
class RenderPass extends Pass {
    scene: Scene;
    camera: Camera;
    overrideMaterial: Material | null;
    clearColor: Color | null;
    clearAlpha: number | null;
    clear: boolean;
    clearDepth: boolean;
    needsSwap: boolean;
    readonly isRenderPass: true;
    constructor(scene: Scene, camera: Camera, overrideMaterial?: Material | null, clearColor?: Color | null, clearAlpha?: number | null);
}
export { RenderPass };
}

declare module 'three/examples/jsm/postprocessing/RenderPass.js' {
export * from 'three/addons/postprocessing/RenderPass.js';
}

declare module 'three/addons/postprocessing/ShaderPass.js' {
import { ShaderMaterial } from "three";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
export class ShaderPass extends Pass {
    constructor(shader: object, textureID?: string);
    textureID: string;
    uniforms: {
        [name: string]: {
            value: any;
        };
    };
    material: ShaderMaterial;
    fsQuad: FullScreenQuad;
}
}

declare module 'three/examples/jsm/postprocessing/ShaderPass.js' {
export * from 'three/addons/postprocessing/ShaderPass.js';
}

declare module 'three/addons/postprocessing/UnrealBloomPass.js' {
import { Color, MeshBasicMaterial, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget } from "three";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
export class UnrealBloomPass extends Pass {
    strength: number;
    radius: number;
    threshold: number;
    resolution: Vector2;
    clearColor: Color;
    needsUpdate: boolean;
    renderTargetsHorizontal: WebGLRenderTarget[];
    renderTargetsVertical: WebGLRenderTarget[];
    nMips: number;
    renderTargetBright: WebGLRenderTarget;
    highPassUniforms: object;
    materialHighPassFilter: ShaderMaterial;
    separableBlurMaterials: ShaderMaterial[];
    compositeMaterial: ShaderMaterial;
    bloomTintColors: Vector3[];
    copyUniforms: object;
    blendMaterial: ShaderMaterial;
    constructor(resolution: Vector2, strength: number, radius: number, threshold: number);
}
}

declare module 'three/examples/jsm/postprocessing/UnrealBloomPass.js' {
export * from 'three/addons/postprocessing/UnrealBloomPass.js';
}

declare module 'three/addons/renderers/CSS2DRenderer.js' {
import { Camera, Object3D, Scene, Vector2 } from "three";
class CSS2DObject extends Object3D {
    element: HTMLElement;
    center: Vector2;
    constructor(element: HTMLElement);
    onBeforeRender: (renderer: unknown, scene: Scene, camera: Camera) => void;
    onAfterRender: (renderer: unknown, scene: Scene, camera: Camera) => void;
}
export interface CSS2DParameters {
    element?: HTMLElement | undefined;
}
class CSS2DRenderer {
    domElement: HTMLElement;
    sortObjects: boolean;
    constructor(parameters?: CSS2DParameters);
    getSize: () => {
        width: number;
        height: number;
    };
    render: (scene: Scene, camera: Camera) => void;
    setSize: (width: number, height: number) => void;
}
export { CSS2DObject, CSS2DRenderer };
}

declare module 'three/examples/jsm/renderers/CSS2DRenderer.js' {
export * from 'three/addons/renderers/CSS2DRenderer.js';
}

declare module 'three/addons/utils/BufferGeometryUtils.js' {
// https://threejs.org/docs/?q=buffergeome#examples/en/utils/BufferGeometryUtils
import { BufferAttribute, BufferGeometry, InterleavedBufferAttribute, Line, Mesh, Points, TrianglesDrawModes, } from "three";
export function deepCloneAttribute(attribute: BufferAttribute): BufferAttribute;
export function mergeGeometries(geometries: BufferGeometry[], useGroups?: boolean): BufferGeometry;
export function mergeAttributes(attributes: BufferAttribute[]): BufferAttribute;
export function interleaveAttributes(attributes: BufferAttribute[]): InterleavedBufferAttribute;
export function estimateBytesUsed(geometry: BufferGeometry): number;
export function mergeVertices(geometry: BufferGeometry, tolerance?: number): BufferGeometry;
export function toTrianglesDrawMode(geometry: BufferGeometry, drawMode: TrianglesDrawModes): BufferGeometry;
export function computeMorphedAttributes(object: Mesh | Line | Points): object;
export function computeMikkTSpaceTangents(geometry: BufferGeometry, MikkTSpace: unknown, negateSign?: boolean): BufferGeometry;
export function mergeGroups(geometry: BufferGeometry): BufferGeometry;
export function deinterleaveAttribute(geometry: BufferGeometry): void;
export function deinterleaveGeometry(geometry: BufferGeometry): void;
/**
 * Modifies the supplied geometry if it is non-indexed, otherwise creates a new, non-indexed geometry. Returns the
 * geometry with smooth normals everywhere except faces that meet at an angle greater than the crease angle.
 *
 * @param geometry The input geometry.
 * @param creaseAngle The crease angle in radians.
 */
export function toCreasedNormals(geometry: BufferGeometry, creaseAngle?: number): BufferGeometry;
}

declare module 'three/examples/jsm/utils/BufferGeometryUtils.js' {
export * from 'three/addons/utils/BufferGeometryUtils.js';
}

declare module 'three/addons/utils/SkeletonUtils.js' {
import { AnimationClip, Bone, Object3D, Skeleton, Vector3 } from "three";
export interface RetargetOptions {
    preserveBoneMatrix?: boolean | undefined;
    preserveHipPosition?: boolean | undefined;
    useTargetMatrix?: boolean | undefined;
    hip?: string | undefined;
    hipInfluence?: Vector3 | undefined;
    scale?: number | undefined;
    names?: {
        [boneName: string]: string;
    } | undefined;
    getBoneName?: ((bone: Bone) => string) | undefined;
    hipPosition?: Vector3 | undefined;
}
function retarget(target: Object3D | Skeleton, source: Object3D | Skeleton, options?: RetargetOptions): void;
export interface RetargetClipOptions extends RetargetOptions {
    useFirstFramePosition?: boolean | undefined;
    fps?: number | undefined;
    trim?: [
        number,
        number
    ] | undefined;
}
function retargetClip(target: Skeleton | Object3D, source: Skeleton | Object3D, clip: AnimationClip, options?: RetargetClipOptions): AnimationClip;
function clone(source: Object3D): Object3D;
export { clone, retarget, retargetClip };
}

declare module 'three/examples/jsm/utils/SkeletonUtils.js' {
export * from 'three/addons/utils/SkeletonUtils.js';
}

declare module 'three/addons/utils/WorkerPool.js' {
/**
 * @author Deepkolos / https://github.com/deepkolos
 */
export class WorkerPool {
    pool: number;
    quene: Array<{
        resolve: (e: any) => void;
        msg: any;
        transfer: Array<Transferable>;
    }>;
    workers: Array<Worker>;
    workersResolve: Array<(e: any) => void>;
    workerStatus: number;
    constructor(pool?: number);
    _initWorker(workerId: number): void;
    workerCreator(): Worker;
    _getIdleWorker(): void;
    _onMessage(workerId: number, msg: any): void;
    setWorkerCreator(workerCreator: () => Worker): void;
    setWorkerLimit(pool: number): void;
    postMessage(msg: any, transfer?: Array<Transferable>): Promise<MessageEvent>;
    dispose(): void;
}
}

declare module 'three/examples/jsm/utils/WorkerPool.js' {
export * from 'three/addons/utils/WorkerPool.js';
}

/** Any other addon: it builds and runs, and is typed as any until it is listed above. */
declare module 'three/addons/*';
declare module 'three/examples/jsm/*';
