import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { SimulationInput, PathMetrics } from '@/domain/types';
import { processRobotData } from '@/application/services/simulationService';
import { validateInput, normalizePath } from '@/domain/pathProcessor';
import { computePathMetrics, computeCleaningArea } from '@/domain/robotMath';
import shortData from '@/assets/data/short.json';

/**
 * Pinia store for managing the Robot Simulation state.
 * Why: Acts as the single source of truth for the entire application, 
 * coordinating state between the Sidebar (controls), CanvasView (rendering), 
 * and SyncChart (telemetry) without excessive prop-drilling or emits.
 */
export const useSimulationStore = defineStore('simulation', () => {
  // --- State ---
  const loading = ref(false);
  const error = ref<string | null>(null);
  const simulationData = ref<SimulationInput | null>(null);
  const metrics = ref<PathMetrics | null>(null);
  
  // Toggles for visualization layers
  const showPath = ref(true);
  const showRobot = ref(true);
  const showCleaningArea = ref(true);
  
  // Data source toggle (true = dummy, false = upload)
  const useDummySource = ref(false);
  
  // Simulation progress (0 to 1)
  const robotProgress = ref(0);
  
  // Internal animation state
  let animationFrameId: number | null = null;

  // --- Getters ---
  const hasData = computed(() => !!simulationData.value);

  // --- Actions ---

  /**
   * Handles loading of dummy data.
   * Why: Provides a fallback dataset for demonstration purposes.
   */
  const loadDummyData = (): void => {
    loading.value = true;
    error.value = null;
    try {
      const validatedInput = validateInput(shortData);
      validatedInput.path = normalizePath(validatedInput.path);
      const pathMetrics = computePathMetrics(validatedInput.path);
      const cleanedArea = computeCleaningArea(validatedInput.path, validatedInput.cleaning_gadget);

      simulationData.value = validatedInput;
      metrics.value = {
        ...pathMetrics,
        cleanedArea,
      };
      robotProgress.value = 0;
      
      // Ensure state is updated before next tick
      setTimeout(() => {
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      }, 0);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  };

  /**
   * Handles file upload and processes robot data.
   * Why: Centralizes the ingestion logic and error handling for simulation data.
   */
  const handleFileUpload = async (file: File): Promise<void> => {
    loading.value = true;
    error.value = null;
    try {
      const result = await processRobotData(file);
      simulationData.value = result.input;
      metrics.value = result.metrics;
      robotProgress.value = 0;
      
      // Ensure state is updated before next tick
      setTimeout(() => {
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      }, 0);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  };

  /**
   * Starts or resumes the robot movement simulation.
   * Why: Manages the animation lifecycle within the store to ensure 
   * consistency across all components reflecting the progress.
   */
  const startSimulation = (): void => {
    if (!simulationData.value) return;
    if (animationFrameId) cancelAnimationFrame(animationFrameId);

    robotProgress.value = 0;
    const animate = () => {
      if (!simulationData.value) return;
      robotProgress.value += 0.005;
      if (robotProgress.value > 1) {
        robotProgress.value = 1;
        animationFrameId = null;
        return;
      }
      animationFrameId = requestAnimationFrame(animate);
    };
    animationFrameId = requestAnimationFrame(animate);
  };

  /**
   * Resets the simulation to the initial state.
   * Why: Restores the robot to the start of the path and stops any ongoing animation.
   */
  const resetSimulation = (): void => {
    robotProgress.value = 0;
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  };

  /**
   * Sets the robot progress manually (e.g., from a scrubber).
   * @param {number} val - Progress value between 0 and 1.
   */
  const setProgress = (val: number): void => {
    robotProgress.value = Math.max(0, Math.min(1, val));
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  };

  return {
    // State
    loading,
    error,
    simulationData,
    metrics,
    showPath,
    showRobot,
    showCleaningArea,
    useDummySource,
    robotProgress,
    
    // Getters
    hasData,
    
    // Actions
    loadDummyData,
    handleFileUpload,
    startSimulation,
    resetSimulation,
    setProgress,
  };
});
