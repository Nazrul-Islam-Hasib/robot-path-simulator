/**
 * Robot Performance Constants
 * Why: Centralizing these constants allows for easy configuration and reuse
 * across the simulation logic, UI labels, and test suites.
 */
export const ROBOT_CONSTANTS = {
  V_MAX: 1.1,      // Maximum speed in m/s
  V_MIN: 0.15,     // Minimum speed in m/s
  K_CRIT: 0.5,     // Curvature threshold to start slowing down (1/m)
  K_MAX: 10.0,     // Curvature threshold for minimum speed (1/m)
  MIN_SEGMENT_DISTANCE: 0.01, // Minimum distance between points to be considered a new segment (m)
};
