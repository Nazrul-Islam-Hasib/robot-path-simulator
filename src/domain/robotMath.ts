import type { Point, Path, PathMetrics, SegmentMetrics } from './types';
import * as polygonClipping from 'polygon-clipping';
import { ROBOT_CONSTANTS } from '../shared/constants/robotConstants';

const { V_MAX, V_MIN, K_CRIT, K_MAX } = ROBOT_CONSTANTS;

/**
 * Calculates the Euclidean distance between two points.
 * Used as the base for path length, curvature, and speed calculations because it
 * represents the direct physical distance the robot travels between two coordinate points.
 * @param {Point} p1 - Start point.
 * @param {Point} p2 - End point.
 * @returns {number} The distance in meters.
 */
export const distance = (p1: Point, p2: Point): number => {
  return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
};

/**
 * Computes the total Euclidean length of a given path.
 * Necessary to provide the 'Path Length' metric. It iterates through all segments
 * to sum up the total distance the robot is expected to traverse.
 * @param {Path} path - The sequence of points.
 * @returns {number} The total length in meters.
 */
export const computePathLength = (path: Path): number => {
  let totalPathLength = 0;
  for (let pointIndex = 0; pointIndex < path.length - 1; pointIndex++) {
    totalPathLength += distance(path[pointIndex], path[pointIndex + 1]);
  }
  return totalPathLength;
};

/**
 * Computes the curvature (1/R) for a point based on its neighbors using the circumradius method.
 * Robot speed is physically limited by how sharp a turn is. This method (Menger curvature)
 * provides a robust discrete approximation of curvature for three points, which is more
 * stable for real-world robot data than simple angle-based methods.
 * @param {Point} previousPoint - Previous point.
 * @param {Point} currentPoint - Current point.
 * @param {Point} nextPoint - Next point.
 * @returns {number} The curvature κ in 1/m.
 */
export const computeCurvature = (previousPoint: Point, currentPoint: Point, nextPoint: Point): number => {
  const distanceBetweenCurrentAndNext = distance(currentPoint, nextPoint);
  const distanceBetweenPreviousAndNext = distance(previousPoint, nextPoint);
  const distanceBetweenPreviousAndCurrent = distance(previousPoint, currentPoint);

  // If points are identical, the triangle is degenerate (zero area, zero curvature)
  if (distanceBetweenCurrentAndNext === 0 || distanceBetweenPreviousAndCurrent === 0) return 0;

  // Area of triangle using Heron's formula
  // Heron's formula is efficient for calculating area directly from side lengths
  // without needing to compute angles first.
  const semiPerimeter =
      (distanceBetweenCurrentAndNext + distanceBetweenPreviousAndNext + distanceBetweenPreviousAndCurrent) / 2;
  const areaSquared =
      semiPerimeter *
      (semiPerimeter - distanceBetweenCurrentAndNext) *
      (semiPerimeter - distanceBetweenPreviousAndNext) *
      (semiPerimeter - distanceBetweenPreviousAndCurrent);

  if (areaSquared <= 0) return 0; // Collinear or invalid

  const triangleArea = Math.sqrt(areaSquared);

  // Circumradius R = (abc) / (4 * area)
  // Curvature κ = 1/R = (4 * area) / (abc)
  // This formula relates the geometry of the three points to a circle's radius.
  const curvature = (4 * triangleArea) / (distanceBetweenCurrentAndNext * distanceBetweenPreviousAndNext * distanceBetweenPreviousAndCurrent);

  // Clamp the calculated curvature to K_MAX * 2 for numerical stability in metrics.
  // Extremely high curvature values are usually artifacts of noise/jitter
  // and can dwarf meaningful data on telemetry charts.
  const stabilizedCurvature = Math.min(curvature, K_MAX * 2);

  return isNaN(stabilizedCurvature) ? 0 : stabilizedCurvature;
};

/**
 * Maps curvature to speed using a piecewise linear model.
 * Actual robots must slow down when turning to maintain stability and prevent
 * mechanical wear. This model provides a smooth transition from full speed (on straight paths)
 * to minimum speed (on tight turns) as specified in the robotics challenge.
 * @param {number} curvature - The curvature κ in 1/m.
 * @returns {number} The speed v in m/s.
 */
export const mapCurvatureToSpeed = (curvature: number): number => {
  if (curvature < K_CRIT) {
    // High speed for low curvature (straight-ish paths)
    return V_MAX;
  }
  if (curvature >= K_MAX) {
    // Safety minimum speed for very sharp turns
    return V_MIN;
  }
  // Linear reduction formula: v(κ) = v_max - ((v_max - v_min) / (κ_max - κ_crit)) * (κ - κ_crit)
  // Provides a predictable, linear deceleration between the two curvature thresholds.
  return V_MAX - ((V_MAX - V_MIN) / (K_MAX - K_CRIT)) * (curvature - K_CRIT);
};

/**
 * Computes all path metrics including length, time, and segment-specific data.
 * Centralizes path analysis to ensure all metrics are calculated using the same
 * logic and provided in a structured format for charting and simulation.
 * @param {Path} path - The sequence of points.
 * @returns {Omit<PathMetrics, 'cleanedArea'>} The computed path metrics.
 */
export const computePathMetrics = (path: Path): Omit<PathMetrics, 'cleanedArea'> => {
  if (path.length === 0) {
    return { length: 0, traversalTime: 0, segments: [] };
  }

  const segmentCurvatures: number[] = new Array(path.length).fill(0);
  // Loop starts from the second point (index 1) and ends at the second-to-last point.
  for (let pointIndex = 1; pointIndex < path.length - 1; pointIndex++) {
    // Extract 3 consecutive points
    const previousPoint = path[pointIndex - 1];
    const currentPoint = path[pointIndex];
    const nextPoint = path[pointIndex + 1];

    // Calculate curvature for the middle point (currentPoint)
    segmentCurvatures[pointIndex] = computeCurvature(previousPoint, currentPoint, nextPoint);
  }

  const segments: SegmentMetrics[] = [
    {
      distance: 0,
      curvature: segmentCurvatures[0],
      speed: mapCurvatureToSpeed(segmentCurvatures[0]),
      time: 0,
    },
  ];

  let totalPathLength = 0;
  let totalTraversalTime = 0;

  for (let pointIndex = 0; pointIndex < path.length - 1; pointIndex++) {
    const segmentLength = distance(path[pointIndex], path[pointIndex + 1]);
    totalPathLength += segmentLength;

    // Use average curvature for the segment speed
    const averageSegmentCurvature = (segmentCurvatures[pointIndex] + segmentCurvatures[pointIndex + 1]) / 2;
    const segmentSpeed = mapCurvatureToSpeed(averageSegmentCurvature);
    totalTraversalTime += segmentSpeed > 0 ? segmentLength / segmentSpeed : 0;

    segments.push({
      distance: totalPathLength,
      curvature: segmentCurvatures[pointIndex + 1],
      speed: mapCurvatureToSpeed(segmentCurvatures[pointIndex + 1]),
      time: totalTraversalTime,
    });
  }

  return {
    length: totalPathLength,
    traversalTime: totalTraversalTime,
    segments,
  };
};

/**
 * Calculates the total unique area cleaned by the robot's gadget.
 * This is the primary efficiency metric for a cleaning robot. It uses geometric
 * boolean union to ensure that overlapping segments (where the robot cleans the same
 * spot twice) are only counted once.
 * @param {Path} path - The sequence of movement points.
 * @param {Object} cleaningGadget - The relative positions of the cleaning tool.
 * @returns {number} The total area in square meters.
 */
export const computeCleaningArea = (
    path: Path,
    cleaningGadget: { p1: Point; p2: Point },
): number => {
  if (path.length < 2) return 0;

  const sweepPolygons: any[] = [];

  for (let pointIndex = 0; pointIndex < path.length - 1; pointIndex++) {
    const segmentStartPoint = path[pointIndex];
    const segmentEndPoint = path[pointIndex + 1];

    const deltaX = segmentEndPoint.x - segmentStartPoint.x;
    const deltaY = segmentEndPoint.y - segmentStartPoint.y;
    const segmentAngle = Math.atan2(deltaY, deltaX);

    /**
     * Internal helper to transform a local gadget point to global coordinates.
     * The cleaning gadget is defined relative to the robot's base. To find
     * where it actually is in the world, we must rotate and translate it based
     * on the robot's current position and heading.
     */
    const transformPoint = (localPoint: Point, originPoint: Point, rotationAngle: number): [number, number] => {
      const cosine = Math.cos(rotationAngle);
      const sine = Math.sin(rotationAngle);
      const transformedX = originPoint.x + localPoint.x * cosine - localPoint.y * sine;
      const transformedY = originPoint.y + localPoint.x * sine + localPoint.y * cosine;
      return [transformedX, transformedY];
    };

    const gadgetStartPoint1 = transformPoint(cleaningGadget.p1, segmentStartPoint, segmentAngle);
    const gadgetStartPoint2 = transformPoint(cleaningGadget.p2, segmentStartPoint, segmentAngle);
    const gadgetEndPoint1 = transformPoint(cleaningGadget.p1, segmentEndPoint, segmentAngle);
    const gadgetEndPoint2 = transformPoint(cleaningGadget.p2, segmentEndPoint, segmentAngle);

    // Quad formed by the cleaning gadget moving from pStart to pEnd
    // As the robot moves from pStart to pEnd, the gadget sweeps a quadrilateral
    // area. Collecting these quadrilaterals allows us to perform a union later.
    sweepPolygons.push([[gadgetStartPoint1, gadgetStartPoint2, gadgetEndPoint2, gadgetEndPoint1, gadgetStartPoint1]]);
  }

  try {
    // polygon-clipping is used because manual boolean union of many polygons
    // is computationally complex and error-prone (handling holes, non-convexity, etc.).
    const unitedPolygons = (polygonClipping.union as (...args: any[]) => any)(...sweepPolygons);
    let totalCleanedArea = 0;

    // United is an array of MultiPolygons
    // The union operation might result in separate 'islands' of cleaned areas.
    // We must iterate through all resulting polygons to sum their areas.
    for (const multiPolygon of unitedPolygons) {
      for (const polygon of multiPolygon) {
        let polygonArea = 0;
        // Shoelace formula for polygon area.
        for (let vertexIndex = 0; vertexIndex < polygon.length - 1; vertexIndex++) {
          const [x1, y1] = polygon[vertexIndex];
          const [x2, y2] = polygon[vertexIndex + 1];
          polygonArea += x1 * y2 - x2 * y1;
        }
        totalCleanedArea += Math.abs(polygonArea) / 2;
      }
    }

    return totalCleanedArea;
  } catch (error) {
    console.error('Error computing cleaning area:', error);
    return 0;
  }
};