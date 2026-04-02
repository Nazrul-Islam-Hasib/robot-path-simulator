export interface Point {
  x: number;
  y: number;
}

export type Path = Point[];

export interface Robot {
  shape: Point[];
}

export interface CleaningGadget {
  p1: Point;
  p2: Point;
}

export interface SimulationInput {
  path: Path;
  robot: Robot;
  cleaning_gadget: CleaningGadget;
}

export interface PathMetrics {
  length: number;
  traversalTime: number;
  cleanedArea: number;
  segments: SegmentMetrics[];
}

export interface SegmentMetrics {
  distance: number; // Cumulative distance from start
  curvature: number;
  speed: number;
  time: number; // Cumulative time from start
}
