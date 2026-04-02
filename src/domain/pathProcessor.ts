import type {SimulationInput, Point} from './types';
import { ROBOT_CONSTANTS } from '../shared/constants/robotConstants';

const { MIN_SEGMENT_DISTANCE } = ROBOT_CONSTANTS;

/**
 * Validates the raw input data against the expected schema.
 * Why: To ensure the application doesn't crash from malformed JSON. It converts
 * loose arrays from the JSON input into structured, typed objects that the
 * rest of the application can safely depend on.
 * @param {any} data - The raw JSON data.
 * @returns {SimulationInput} The validated and typed simulation input.
 * @throws {Error} If validation fails.
 */
export const validateInput = (data: any): SimulationInput => {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid input: expected a JSON object.');
  }

  const { path, robot, cleaning_gadget } = data;

  if (!Array.isArray(path) || path.length === 0) {
    throw new Error('Invalid input: "path" must be a non-empty array.');
  }

  if (!Array.isArray(robot)) {
    throw new Error('Invalid input: "robot" must be an array.');
  }

  if (!Array.isArray(cleaning_gadget) || cleaning_gadget.length !== 2) {
    throw new Error('Invalid input: "cleaning_gadget" must be an array of exactly 2 points.');
  }

  /**
   * Internal helper to parse a point from [number, number] array.
   * Why: Centralizes point validation and conversion to {x, y} objects.
   */
  const parsePoint = (p: any, name: string): Point => {
    if (!Array.isArray(p) || p.length !== 2 || typeof p[0] !== 'number' || typeof p[1] !== 'number') {
      throw new Error(`Invalid point in ${name}: expected [number, number].`);
    }
    return { x: p[0], y: p[1] };
  };

  return {
    path: path.map((p, i) => parsePoint(p, `path[${i}]`)),
    robot: {
      shape: robot.map((p, i) => parsePoint(p, `robot[${i}]`)),
    },
    cleaning_gadget: {
      p1: parsePoint(cleaning_gadget[0], 'cleaning_gadget[0]'),
      p2: parsePoint(cleaning_gadget[1], 'cleaning_gadget[1]'),
    },
  };
};

/**
 * Normalizes the path by removing redundant data.
 * Why: Real-world sensor data often contains duplicate points or zero-length
 * segments which can cause 'division by zero' or 'NaN' errors during curvature
 * and speed calculations. Normalization ensures numerical stability.
 * @param {Point[]} path - The raw path points.
 * @returns {Point[]} The cleaned and normalized path.
 */
export const normalizePath = (path: Point[]): Point[] => {
  if (path.length === 0) return [];

  const result: Point[] = [path[0]];

  for (let i = 1; i < path.length; i++) {
    const lastValidPoint = result[result.length - 1];
    const currentPoint = path[i];

    // Remove duplicates and zero-length segments
    // Why: Points that are extremely close to each other can cause massive
    // curvature spikes and numerical instability during processing.
    const distanceToLastPoint = Math.sqrt(
      (currentPoint.x - lastValidPoint.x) ** 2 + (currentPoint.y - lastValidPoint.y) ** 2
    );

    if (distanceToLastPoint >= MIN_SEGMENT_DISTANCE) {
      result.push(currentPoint);
    }
  }

  return result;
};
