import { describe, it, expect } from 'vitest';
import { distance, computePathLength, computeCurvature, mapCurvatureToSpeed } from '../../domain/robotMath';

/**
 * Unit tests for domain computation logic.
 * Why: These tests verify that the mathematical formulas (curvature, distance, speed)
 * are correctly implemented and yield expected values for known scenarios.
 */
describe('Computation Logic', () => {
  it('should calculate distance correctly', () => {
    // Why: Pythagorean theorem verify (3,4,5 triangle).
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('should calculate path length correctly', () => {
    // Why: Sum of individual segment distances.
    const path = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    expect(computePathLength(path)).toBe(2);
  });

  it('should calculate curvature correctly (circumradius method)', () => {
    /**
     * Known test case: Triangle (0,0), (1,1), (2,0)
     * Why: This triangle is part of a circle with radius R=1.
     * a = dist(p2,p3) = sqrt(2), b = dist(p1,p3) = 2, c = dist(p1,p2) = sqrt(2)
     * area = 1
     * R = (abc) / (4 * area) = (sqrt(2) * 2 * sqrt(2)) / (4 * 1) = 4 / 4 = 1
     * kappa = 1/R = 1
     */
    const p1 = { x: 0, y: 0 };
    const p2 = { x: 1, y: 1 };
    const p3 = { x: 2, y: 0 };
    expect(computeCurvature(p1, p2, p3)).toBeCloseTo(1);
  });

  it('should handle collinear points in curvature', () => {
    // Why: Straight lines have infinite radius, therefore zero curvature.
    const p1 = { x: 0, y: 0 };
    const p2 = { x: 1, y: 0 };
    const p3 = { x: 2, y: 0 };
    expect(computeCurvature(p1, p2, p3)).toBe(0);
  });

  it('should map curvature to speed using piecewise linear model', () => {
    /**
     * v_max = 1.1, v_min = 0.15, k_crit = 0.5, k_max = 10.0
     * Why: Test all three regions of the piecewise function.
     */
    expect(mapCurvatureToSpeed(0.1)).toBe(1.1); // < k_crit
    expect(mapCurvatureToSpeed(10.5)).toBe(0.15); // > k_max

    // At k = 5.25 (middle of [0.5, 10.0])
    // Why: Verify the linear interpolation logic.
    // v = 1.1 - ((1.1 - 0.15) / (10.0 - 0.5)) * (5.25 - 0.5) = 0.625
    expect(mapCurvatureToSpeed(5.25)).toBeCloseTo(0.625);
  });
});
