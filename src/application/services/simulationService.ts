import { validateInput, normalizePath } from '@/domain/pathProcessor.ts';
import {
  computePathMetrics,
  computeCleaningArea,
} from '@/domain/robotMath.ts';
import type {SimulationInput, PathMetrics} from '@/domain/types.ts';

/**
 * Orchestrates the processing of robot data from a JSON file.
 * Why: This service acts as the bridge between the presentation layer (UI)
 * and the domain layer (logic). It handles file reading, parsing, and triggers
 * the calculation of all required metrics in a sequential, safe manner.
 * @param {File} jsonFile - The user-uploaded JSON file.
 * @returns {Promise<{ input: SimulationInput; metrics: PathMetrics }>} The processed results.
 * @throws {Error} If parsing or validation fails.
 */
export const processRobotData = async (
  jsonFile: File,
): Promise<{ input: SimulationInput; metrics: PathMetrics }> => {
  // Why: File.text() is an async operation that reads the content of the Blob.
  const text = await jsonFile.text();
  let rawData;
  try {
    rawData = JSON.parse(text);
  } catch (e) {
    // Why: Provide a clear error message back to the UI if the JSON is malformed.
    throw new Error('Failed to parse JSON: ' + (e as Error).message);
  }

  // Why: Pipeline: Validate structure -> Normalize geometry -> Compute metrics.
  // This ensures that all downstream computations receive clean, valid data.
  const validatedInput = validateInput(rawData);
  validatedInput.path = normalizePath(validatedInput.path);

  const { length, traversalTime, segments } = computePathMetrics(validatedInput.path);
  const cleanedArea = computeCleaningArea(validatedInput.path, validatedInput.cleaning_gadget);

  return {
    input: validatedInput,
    metrics: {
      length,
      traversalTime,
      cleanedArea,
      segments,
    },
  };
};
