export type Vec3 = [number, number, number];

export type SceneObject = {
  id: string;
  shape: "box" | "sphere" | "cylinder" | "torus" | "cone";
  color: string;
  position: Vec3;
  scale: Vec3;
  rotation?: Vec3;
  animation?: {
    type: "float-rotate" | "rotate" | "pulse";
    speed?: number;
    amount?: number;
    phase?: number;
  };
};

export type ProductionScene = {
  id: string;
  startFrame: number;
  durationFrames: number;
  background: string;
  camera?: { position?: Vec3; target?: Vec3; fov?: number };
  objects: SceneObject[];
  headline?: string;
  subline?: string;
  accentColor?: string;
};

export type ProductionPackage = {
  schemaVersion: 1;
  engineVersion: "1.0.0";
  id: string;
  title: string;
  description: string;
  createdAt: string;
  fps: number;
  width: number;
  height: number;
  scenes: ProductionScene[];
  /** Remote packshot used by the Ingredora gameplay promo overlay; loaded with CORS and never copied into answer data. */
  productImageUrl?: string;
  visualPreset?: "nutella-supermarket" | "coca-cola-poolside" | "oreo-family-table" | "operation-label-detective" | "ingredora-interface" | "ingredora-gameplay" | "guaymallen-product-promo";
  /** Public, pre-generated narration asset; never store provider credentials in the client. */
  voiceoverUrl?: string;
  /** Public JSON containing Edge TTS word-level boundaries for burned-in captions. */
  wordTimingsUrl?: string;
  voiceoverOffsetSeconds?: number;
};
