import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { statuses } from "@/api/types";
import {
  LEAD_START,
  laneZ,
  MERGE_X,
  SIDING_END,
  slotX,
  TRACK_CAPACITY,
  trackAt,
  WAGON_LENGTH,
} from "./yardGeometry";

export type YardWagon = { id: string; track: number; color: string };

export type YardSceneOptions = {
  interactive: boolean;
  reducedMotion: boolean;
  onHover?: (id: string | null, x: number, y: number) => void;
  onSelect?: (id: string) => void;
};

type Wagon = {
  id: string;
  color: Color;
  /** Track and distance the wagon is at now. */
  track: number;
  x: number;
  /** Where it has to go. A null slot means: leave the yard. */
  targetTrack: number;
  slot: number | null;
  speed: number;
};

const MAX_WAGONS = 256;
const MAX_SPEED = 26;
const ACCELERATION = 34;
/** The part of the yard that is always in view. */
const WEST_EDGE = -14;
const EAST_EDGE = SIDING_END + 4;
const UP = new Vector3(0, 1, 0);

const cssColor = (value: string, scope: Element) => {
  // Lets the browser resolve var() and oklch(), which three.js cannot parse.
  const probe = document.createElement("span");
  probe.style.color = value;
  scope.append(probe);
  const context = document.createElement("canvas").getContext("2d");
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  if (!context) return new Color("#888888");
  context.fillStyle = resolved;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
};

/** Owns the canvas. Draws only while something moves. */
export class YardScene {
  private readonly container: HTMLElement;
  private readonly options: YardSceneOptions;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly controls: OrbitControls;
  private readonly sun = new DirectionalLight("#fffaf0", 2.6);
  private readonly sky = new HemisphereLight("#ffffff", "#8a9a8c", 1.7);

  private readonly ground = new MeshStandardMaterial({ roughness: 1 });
  private readonly ballast = new MeshStandardMaterial({ roughness: 1 });
  private readonly sleeper = new MeshStandardMaterial({ roughness: 1 });
  private readonly rail = new MeshStandardMaterial({
    roughness: 0.35,
    metalness: 0.6,
  });
  private readonly paint = new MeshStandardMaterial({ roughness: 0.55 });
  private readonly iron = new MeshStandardMaterial({
    color: "#1b2420",
    roughness: 0.7,
  });

  private readonly bodies: InstancedMesh;
  private readonly roofs: InstancedMesh;
  private readonly frames: InstancedMesh;
  private readonly wheels: InstancedMesh;

  private wagons: Wagon[] = [];
  private readonly paintColors = new Map<string, Color>();
  private hoveredId: string | null = null;
  private frameRequest = 0;
  private lastFrame = 0;
  private isVisible = true;
  private hasBeenTurned = false;
  private pointerDownAt: Vector2 | null = null;
  private readonly cleanups: (() => void)[] = [];

  constructor(container: HTMLElement, options: YardSceneOptions) {
    this.container = container;
    this.options = options;

    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.domElement.className = "block size-full";
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    container.append(this.renderer.domElement);

    this.bodies = this.instanced(
      new BoxGeometry(WAGON_LENGTH, 0.95, 1.5),
      this.paint,
    );
    this.roofs = this.instanced(
      new BoxGeometry(WAGON_LENGTH + 0.08, 0.12, 1.62),
      this.paint,
    );
    this.frames = this.instanced(
      new BoxGeometry(WAGON_LENGTH + 0.3, 0.16, 1.1),
      this.iron,
    );
    this.wheels = this.instanced(
      new CylinderGeometry(0.27, 0.27, 1.3, 14).rotateX(Math.PI / 2),
      this.iron,
      2,
    );

    this.buildYard();
    this.setUpLights();
    this.refreshColors();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set((WEST_EDGE + EAST_EDGE) / 2, 0, 0);
    this.setUpControls();
    this.listen();
    this.resize();
  }

  /** Wagons roll to their new places. Unknown ones arrive, missing ones leave. */
  setWagons(next: YardWagon[]) {
    const isFirstCall = this.wagons.length === 0;
    const known = new Map(this.wagons.map((wagon) => [wagon.id, wagon]));
    const used = statuses.map(() => 0);
    const staying: Wagon[] = [];
    let arrivals = 0;

    for (const { id, track, color } of next) {
      const slot = used[track] ?? 0;
      if (slot >= TRACK_CAPACITY || staying.length >= MAX_WAGONS) continue;
      used[track] = slot + 1;

      const wagon = known.get(id) ?? {
        id,
        color: new Color(),
        track,
        x: isFirstCall ? slotX(slot) : LEAD_START - arrivals++ * 3,
        targetTrack: track,
        slot,
        speed: 0,
      };
      wagon.color = this.paintColor(color);
      wagon.targetTrack = track;
      wagon.slot = slot;
      known.delete(id);
      staying.push(wagon);
    }

    const leaving = [...known.values()].slice(0, MAX_WAGONS - staying.length);
    for (const wagon of leaving) wagon.slot = null;
    this.wagons = [...staying, ...leaving];

    if (this.options.reducedMotion) this.placeAtTargets();
    this.requestFrame();
  }

  /** Call after the theme has changed. */
  refreshColors() {
    const read = (name: string) => cssColor(`var(${name})`, this.container);
    this.paintColors.clear();
    const ground = read("--yard-ground");
    this.ground.color = ground;
    this.ballast.color = read("--yard-ballast");
    this.sleeper.color = read("--yard-sleeper");
    this.rail.color = read("--yard-rail");
    this.scene.fog = new Fog(ground, 70, 118);
    const isDark = document.documentElement.classList.contains("dark");
    this.sun.intensity = isDark ? 1.5 : 2.6;
    this.sun.color.set(isDark ? "#e2f0e6" : "#fffaf0");
    this.sky.intensity = isDark ? 1.15 : 1.7;
    this.requestFrame();
  }

  private paintColor(value: string): Color {
    const cached = this.paintColors.get(value);
    if (cached) return cached;
    const color = cssColor(value, this.container);
    this.paintColors.set(value, color);
    return color;
  }

  /** Highlights a wagon, for example while its button has keyboard focus. */
  highlight(id: string | null) {
    if (this.hoveredId === id) return;
    this.hoveredId = id;
    this.requestFrame();
  }

  dispose() {
    cancelAnimationFrame(this.frameRequest);
    for (const cleanup of this.cleanups) cleanup();
    this.controls.dispose();
    this.scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      const materials = [object.material].flat();
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
      if (object instanceof InstancedMesh) object.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // --- Building -----------------------------------------------------------

  private instanced(
    geometry: BoxGeometry | CylinderGeometry,
    material: MeshStandardMaterial,
    perWagon = 1,
  ) {
    const mesh = new InstancedMesh(geometry, material, MAX_WAGONS * perWagon);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    return mesh;
  }

  private buildYard() {
    const ground = new Mesh(new PlaneGeometry(400, 400), this.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    statuses.forEach((_, track) => {
      this.buildTrack(track);
    });
  }

  private buildTrack(track: number) {
    // All tracks share the lead track, so only the first one draws it.
    const start = track === 0 ? LEAD_START - 60 : MERGE_X;
    const step = 0.6;
    const count = Math.ceil((SIDING_END - start) / step);
    const matrix = new Matrix4();

    const bed = new InstancedMesh(
      new BoxGeometry(step * 1.35, 0.08, 2.9),
      this.ballast,
      count,
    );
    const sleepers = new InstancedMesh(
      new BoxGeometry(0.26, 0.12, 2.1),
      this.sleeper,
      count,
    );
    const rails = new InstancedMesh(
      new BoxGeometry(step * 1.14, 0.14, 0.09),
      this.rail,
      count * 2,
    );

    for (let i = 0; i < count; i++) {
      const x = start + i * step;
      const { z, heading } = trackAt(track, x);
      const rotation = new Quaternion().setFromAxisAngle(UP, heading);
      // Pieces are laid at equal distances in x, so slanted ones must be longer.
      const stretch = 1 / Math.cos(heading);
      const place = (y: number, across: number, length = 1) =>
        matrix
          .compose(
            new Vector3(0, y, across).applyQuaternion(rotation),
            rotation,
            new Vector3(length, 1, 1),
          )
          .premultiply(new Matrix4().makeTranslation(x, 0, z));

      // A hair of height per track avoids flicker where the beds overlap.
      bed.setMatrixAt(i, place(0.04 + track * 0.004, 0, stretch));
      sleepers.setMatrixAt(i, place(0.1 + track * 0.003, 0));
      rails.setMatrixAt(i * 2, place(0.22, 0.6, stretch));
      rails.setMatrixAt(i * 2 + 1, place(0.22, -0.6, stretch));
    }
    for (const mesh of [bed, sleepers, rails]) {
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }

    this.scene.add(this.buildBufferStop(track), this.buildTrackNumber(track));
  }

  private buildBufferStop(track: number) {
    const stop = new Group();
    const beam = new Mesh(new BoxGeometry(0.3, 0.42, 2), this.paintedRed);
    beam.position.y = 0.95;
    stop.add(beam);
    for (const across of [0.6, -0.6]) {
      const post = new Mesh(new BoxGeometry(0.24, 1.2, 0.2), this.iron);
      post.position.set(0.2, 0.6, across);
      stop.add(post);
    }
    for (const mesh of stop.children) mesh.castShadow = true;
    stop.position.set(SIDING_END, 0, laneZ(track));
    return stop;
  }

  private readonly paintedRed = new MeshStandardMaterial({
    color: "#c8321f",
    roughness: 0.6,
  });

  /** The number is painted on the ground behind the buffer stop. */
  private buildTrackNumber(track: number) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = "#ffffff";
      context.font = '800 104px "Overpass Variable", sans-serif';
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(track + 1), 64, 74);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const label = new Mesh(
      new PlaneGeometry(3, 3),
      new MeshStandardMaterial({
        map: texture,
        transparent: true,
        opacity: 0.85,
        roughness: 1,
      }),
    );
    label.rotation.x = -Math.PI / 2;
    label.position.set(SIDING_END + 2.6, 0.03, laneZ(track));
    return label;
  }

  private setUpLights() {
    this.sun.position.set(-26, 38, 14);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 3;
    this.sun.shadow.normalBias = 0.04;
    const shadowCamera = this.sun.shadow.camera;
    shadowCamera.left = -48;
    shadowCamera.right = 48;
    shadowCamera.top = 26;
    shadowCamera.bottom = -26;
    shadowCamera.far = 110;
    this.scene.add(this.sky, this.sun);
  }

  // --- Interaction --------------------------------------------------------

  private setUpControls() {
    const { controls } = this;
    controls.enabled = this.options.interactive;
    controls.enableDamping = !this.options.reducedMotion;
    controls.enablePan = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.2;
    controls.minAzimuthAngle = -1.15;
    controls.maxAzimuthAngle = 0.45;
    controls.minZoom = 0.8;
    controls.maxZoom = 3;
    controls.addEventListener("change", () => this.requestFrame());
    controls.addEventListener("start", () => {
      this.hasBeenTurned = true;
    });
  }

  private listen() {
    const { container } = this;
    const resizeObserver = new ResizeObserver(() => this.resize());
    resizeObserver.observe(container);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      this.isVisible = entry?.isIntersecting ?? true;
      if (this.isVisible) this.requestFrame();
    });
    visibilityObserver.observe(container);
    this.cleanups.push(
      () => resizeObserver.disconnect(),
      () => visibilityObserver.disconnect(),
    );
    if (!this.options.interactive) {
      // Lets touch users scroll the page across the canvas.
      this.renderer.domElement.style.touchAction = "auto";
      return;
    }

    const listener = new AbortController();
    const { signal } = listener;
    container.addEventListener("pointermove", this.handleMove, { signal });
    container.addEventListener("pointerleave", () => this.hover(null, 0, 0), {
      signal,
    });
    container.addEventListener(
      "pointerdown",
      (event) => {
        this.pointerDownAt = new Vector2(event.clientX, event.clientY);
      },
      { signal, capture: true },
    );
    container.addEventListener("click", this.handleClick, { signal });
    this.cleanups.push(() => listener.abort());
  }

  private readonly handleMove = (event: PointerEvent) => {
    if (event.buttons !== 0 || event.pointerType === "touch") return;
    const bounds = this.container.getBoundingClientRect();
    this.hover(
      this.wagonAt(event),
      event.clientX - bounds.left,
      event.clientY - bounds.top,
    );
  };

  private readonly handleClick = (event: MouseEvent) => {
    // The end of a drag that turned the camera is not a click on a wagon.
    const start = this.pointerDownAt;
    if (
      start &&
      start.distanceTo(new Vector2(event.clientX, event.clientY)) > 5
    )
      return;
    const id = this.wagonAt(event);
    if (id) this.options.onSelect?.(id);
  };

  private hover(id: string | null, x: number, y: number) {
    this.container.style.cursor = id ? "pointer" : "";
    this.highlight(id);
    this.options.onHover?.(id, x, y);
  }

  private wagonAt(event: MouseEvent): string | null {
    const bounds = this.container.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    const raycaster = new Raycaster();
    raycaster.setFromCamera(pointer, this.camera);
    this.bodies.computeBoundingSphere();
    const [hit] = raycaster.intersectObject(this.bodies);
    return hit?.instanceId === undefined
      ? null
      : (this.wagons[hit.instanceId]?.id ?? null);
  }

  // --- Animation ----------------------------------------------------------

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);

    const aspect = width / height;
    if (!this.hasBeenTurned) {
      // On a tall screen the tracks run upwards instead of across.
      const [x, z] = aspect < 0.9 ? [-38, 20] : [-13, 40];
      this.camera.position.set(x, 34, z).add(this.controls.target);
    }
    this.controls.update();

    const extent = this.projectedExtent();
    const halfHeight = Math.max(extent.y, extent.x / aspect) * 1.05;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.left = -halfHeight * aspect;
    this.camera.right = halfHeight * aspect;
    this.camera.near = -120;
    this.camera.far = 260;
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  /** Half the size of the sidings as the camera sees them. */
  private projectedExtent() {
    this.camera.updateMatrixWorld();
    const extent = new Vector2();
    const corner = new Vector3();
    for (const x of [WEST_EDGE, EAST_EDGE]) {
      for (const z of [laneZ(0) - 1.5, laneZ(statuses.length - 1) + 1.5]) {
        for (const y of [0, 2]) {
          corner.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
          extent.x = Math.max(extent.x, Math.abs(corner.x));
          extent.y = Math.max(extent.y, Math.abs(corner.y));
        }
      }
    }
    return extent;
  }

  private requestFrame() {
    if (this.frameRequest || !this.isVisible) return;
    this.lastFrame = performance.now();
    this.frameRequest = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const seconds = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.frameRequest = 0;

    let isMoving = this.controls.update();
    for (const wagon of this.wagons) {
      if (this.move(wagon, seconds)) isMoving = true;
    }
    this.wagons = this.wagons.filter(
      (wagon) => wagon.slot !== null || wagon.x > LEAD_START - 8,
    );
    this.draw();

    if (isMoving && this.isVisible) {
      this.frameRequest = requestAnimationFrame(this.tick);
    }
  };

  /** Moves a wagon for one frame. Returns false once it stands in its slot. */
  private move(wagon: Wagon, seconds: number): boolean {
    const mustLeaveTrack =
      wagon.slot === null || wagon.track !== wagon.targetTrack;
    // Changing tracks means backing out past the points first.
    const destination =
      wagon.slot === null
        ? LEAD_START - 10
        : mustLeaveTrack
          ? MERGE_X
          : slotX(wagon.slot);
    const distance = destination - wagon.x;

    if (Math.abs(distance) < 0.02) {
      wagon.x = destination;
      wagon.speed = 0;
      wagon.track = wagon.targetTrack;
      return mustLeaveTrack;
    }

    // The highest speed from which the wagon can still stop in time.
    const safeSpeed = Math.sqrt(2 * ACCELERATION * Math.abs(distance)) * 0.8;
    wagon.speed = Math.min(
      wagon.speed + ACCELERATION * seconds,
      safeSpeed,
      MAX_SPEED,
    );
    const travelled = Math.min(Math.abs(distance), wagon.speed * seconds);
    wagon.x += Math.sign(distance) * travelled;
    return true;
  }

  private placeAtTargets() {
    this.wagons = this.wagons.filter((wagon) => wagon.slot !== null);
    for (const wagon of this.wagons) {
      wagon.track = wagon.targetTrack;
      wagon.x = slotX(wagon.slot ?? 0);
    }
  }

  private draw() {
    const matrix = new Matrix4();
    const wheelOffset = new Vector3();
    const position = new Vector3();
    const scale = new Vector3(1, 1, 1);
    const rotation = new Quaternion();
    const roofColor = new Color();

    this.wagons.forEach((wagon, i) => {
      const { z, heading } = trackAt(wagon.track, wagon.x);
      const lift = wagon.id === this.hoveredId ? 0.45 : 0;
      rotation.setFromAxisAngle(UP, heading);

      const place = (mesh: InstancedMesh, index: number, y: number) => {
        position.set(wagon.x, y + lift, z);
        mesh.setMatrixAt(index, matrix.compose(position, rotation, scale));
      };
      place(this.frames, i, 0.66);
      place(this.bodies, i, 1.24);
      place(this.roofs, i, 1.76);
      for (const side of [0, 1]) {
        wheelOffset.set(side ? 0.68 : -0.68, 0, 0).applyQuaternion(rotation);
        position.set(wagon.x + wheelOffset.x, 0.52 + lift, z + wheelOffset.z);
        matrix.compose(position, rotation, scale);
        this.wheels.setMatrixAt(i * 2 + side, matrix);
      }
      this.bodies.setColorAt(i, wagon.color);
      this.roofs.setColorAt(
        i,
        roofColor.copy(wagon.color).multiplyScalar(0.72),
      );
    });

    const count = this.wagons.length;
    for (const mesh of [this.bodies, this.roofs, this.frames, this.wheels]) {
      mesh.count = mesh === this.wheels ? count * 2 : count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
