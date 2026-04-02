<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import type { Point } from '@/domain/types.ts';
import { useSimulationStore } from '@/store/useSimulationStore';

const store = useSimulationStore();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const hoverTelemetry = ref<string | null>(null);

// Handles mouse hover over the simulation canvas so the UI can show live telemetry
// for the path segment nearest to the cursor, including position, curvature, and speed.
const handleMouseMove = (event: MouseEvent) => {
  // Get the actual canvas element from the Vue ref.
  const canvas = canvasRef.value;

  // Stop immediately if the canvas is not ready, or if the simulation data/metrics are missing.
  if (!canvas || !store.simulationData || !store.metrics) return;

  // Get the canvas position and size in the browser so mouse coordinates can be converted correctly.
  const rect = canvas.getBoundingClientRect();

  // Convert the mouse X position from page coordinates into coordinates relative to the canvas.
  const x = event.clientX - rect.left;

  // Convert the mouse Y position from page coordinates into coordinates relative to the canvas.
  const y = event.clientY - rect.top;

  // Pull out the path and robot shape from the loaded simulation data.
  const { path, robot } = store.simulationData;

  // Combine path points and robot shape points so the full drawing bounds can be measured.
  const allPoints = [...path, ...robot.shape];

  // Find the minimum X value across all points to define the left edge of the content bounds.
  const minX = Math.min(...allPoints.map((p) => p.x));

  // Find the maximum X value across all points to define the right edge of the content bounds.
  const maxX = Math.max(...allPoints.map((p) => p.x));

  // Find the minimum Y value across all points to define the bottom edge of the content bounds.
  const minY = Math.min(...allPoints.map((p) => p.y));

  // Find the maximum Y value across all points to define the top edge of the content bounds.
  const maxY = Math.max(...allPoints.map((p) => p.y));

  // Leave some empty space around the rendered content so it does not touch the canvas edges.
  const padding = 50;

  // Compute the width of the content; use 1 as a fallback to avoid division by zero.
  const contentWidth = maxX - minX || 1;

  // Compute the height of the content; use 1 as a fallback to avoid division by zero.
  const contentHeight = maxY - minY || 1;

  // Calculate how much the content can be scaled horizontally to fit inside the canvas.
  const scaleX = (canvas.width - padding * 2) / contentWidth;

  // Calculate how much the content can be scaled vertically to fit inside the canvas.
  const scaleY = (canvas.height - padding * 2) / contentHeight;

  // Use the smaller scale so the whole simulation fits without being clipped.
  const scale = Math.min(scaleX, scaleY);

  // Center the content horizontally inside the canvas after scaling.
  const offsetX = (canvas.width - contentWidth * scale) / 2;

  // Center the content vertically inside the canvas after scaling.
  const offsetY = (canvas.height - contentHeight * scale) / 2;

  // Convert canvas X back into simulation-space X using the inverse of the draw transform.
  const px = (x - offsetX) / scale + minX;

  // Convert canvas Y back into simulation-space Y and flip it because canvas Y grows downward.
  const py = (canvas.height - y - offsetY) / scale + minY;

  // Start by assuming no point has been found yet and the closest distance is infinitely large.
  let minDist = Infinity;

  // Store the index of the closest path point once it is found.
  let closestIdx = -1;

  // Check every point on the path to find which one is nearest to the mouse position.
  path.forEach((pt, i) => {
    // Measure the straight-line distance between the mouse position and the current path point.
    const d = Math.sqrt((pt.x - px) ** 2 + (pt.y - py) ** 2);

    // If this point is closer than any previous point, remember it.
    if (d < minDist) {
      minDist = d;
      closestIdx = i;
    }
  });

  // If a nearby path point was found and the mouse is close enough to the path, show telemetry.
  if (closestIdx !== -1 && minDist < 1.0) {
    // Retrieve the metrics for the corresponding path segment.
    const segment = store.metrics.segments[closestIdx];

    // Build a readable telemetry string with position, curvature, and speed.
    hoverTelemetry.value = `[X: ${px.toFixed(2)}, Y: ${py.toFixed(2)}] | Curvature: ${segment.curvature.toFixed(2)} | Speed: ${segment.speed.toFixed(2)} m/s`;
  } else {
    // Clear the telemetry when the mouse is not close enough to the path.
    hoverTelemetry.value = null;
  }
};

/**
 * Draws the sweep area covered by the cleaning gadget while the robot travels
 * from one path point to the next, so the canvas can visually show what area
 * the robot is cleaning during a single movement segment.
 * @param {CanvasRenderingContext2D} ctx - The canvas rendering context.
 * @param {Point} pStart - The start point of the segment.
 * @param {Point} pEnd - The end point of the segment.
 * @param {Object} gadget - The cleaning gadget line.
 * @param {Function} transform - Coordinate transformation function.
 */
const drawSegmentSweep = (
    ctx: CanvasRenderingContext2D,
    pStart: Point,
    pEnd: Point,
    gadget: { p1: Point; p2: Point },
    transform: (p: Point) => Point,
): void => {
  // Calculate the direction of travel for this path segment.
  const angle = Math.atan2(pEnd.y - pStart.y, pEnd.x - pStart.x);

  // Precompute cosine for the rotation so repeated point transforms are cheaper.
  const cos = Math.cos(angle);

  // Precompute sine for the rotation so repeated point transforms are cheaper.
  const sin = Math.sin(angle);

  // Convert a gadget point from robot-local coordinates into world coordinates
  // by rotating it with the segment heading and translating it to the origin point.
  const localTransform = (p: Point, origin: Point): Point => ({
    x: origin.x + p.x * cos - p.y * sin,
    y: origin.y + p.x * sin + p.y * cos,
  });

  // Compute the first gadget endpoint at the start of the segment in canvas space.
  const g1s = transform(localTransform(gadget.p1, pStart));

  // Compute the second gadget endpoint at the start of the segment in canvas space.
  const g2s = transform(localTransform(gadget.p2, pStart));

  // Compute the first gadget endpoint at the end of the segment in canvas space.
  const g1e = transform(localTransform(gadget.p1, pEnd));

  // Compute the second gadget endpoint at the end of the segment in canvas space.
  const g2e = transform(localTransform(gadget.p2, pEnd));

  // Start a new polygon path for the sweep area.
  ctx.beginPath();

  // Move to the first endpoint at the start of the segment.
  ctx.moveTo(g1s.x, g1s.y);

  // Draw the edge to the second endpoint at the start of the segment.
  ctx.lineTo(g2s.x, g2s.y);

  // Draw the edge to the second endpoint at the end of the segment.
  ctx.lineTo(g2e.x, g2e.y);

  // Draw the edge to the first endpoint at the end of the segment.
  ctx.lineTo(g1e.x, g1e.y);

  // Close the polygon so it becomes a complete quadrilateral.
  ctx.closePath();

  // Fill the quadrilateral to show the cleaned sweep area.
  ctx.fill();
};

/**
 * Renders the complete robot simulation view onto the canvas, including the
 * cleaned sweep area, path heatmap, robot body, and cleaning gadget overlay.
 */
const render = (): void => {
  // Get the canvas element from the Vue ref.
  const canvas = canvasRef.value;

  // Stop if the canvas is not mounted or there is no simulation data to draw.
  if (!canvas || !store.simulationData) return;

  // Request the 2D canvas drawing context.
  const ctx = canvas.getContext('2d');

  // Stop if the canvas context could not be created.
  if (!ctx) return;

  // Read the display width from the actual rendered element.
  const displayWidth = canvas.clientWidth || canvas.offsetWidth;

  // Read the display height from the actual rendered element.
  const displayHeight = canvas.clientHeight || canvas.offsetHeight;

  // If the canvas is not visible or has no layout size yet, skip rendering.
  if (displayWidth === 0 || displayHeight === 0) {
    return;
  }

  // Resize the internal canvas buffer so drawing matches the displayed size.
  canvas.width = displayWidth;

  // Resize the internal canvas buffer so drawing matches the displayed size.
  canvas.height = displayHeight;

  // Clear the whole canvas before redrawing the frame.
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Extract the simulation data needed for rendering.
  const { path, robot, cleaning_gadget } = store.simulationData;

  // Collect all points used for scaling so the drawing fits the canvas properly.
  const allPoints = [...path, ...robot.shape];

  // Find the leftmost x coordinate of all drawn geometry.
  const minX = Math.min(...allPoints.map((p) => p.x));

  // Find the rightmost x coordinate of all drawn geometry.
  const maxX = Math.max(...allPoints.map((p) => p.x));

  // Find the lowest y coordinate of all drawn geometry.
  const minY = Math.min(...allPoints.map((p) => p.y));

  // Find the highest y coordinate of all drawn geometry.
  const maxY = Math.max(...allPoints.map((p) => p.y));

  // Add padding so the content is not rendered flush against the canvas border.
  const padding = 50;

  // Compute content width, guarding against zero-width data.
  const contentWidth = maxX - minX || 1;

  // Compute content height, guarding against zero-height data.
  const contentHeight = maxY - minY || 1;

  // Calculate the horizontal scale needed to fit the content inside the padded canvas.
  const scaleX = (canvas.width - padding * 2) / contentWidth;

  // Calculate the vertical scale needed to fit the content inside the padded canvas.
  const scaleY = (canvas.height - padding * 2) / contentHeight;

  // Use the smaller scale to preserve aspect ratio and avoid clipping.
  const scale = Math.min(scaleX, scaleY);

  // Center the content horizontally after scaling.
  const offsetX = (canvas.width - contentWidth * scale) / 2;

  // Center the content vertically after scaling.
  const offsetY = (canvas.height - contentHeight * scale) / 2;

  // Convert simulation points into canvas coordinates, including Y-axis flip for canvas rendering.
  const transform = (p: Point): Point => ({
    x: offsetX + (p.x - minX) * scale,
    y: canvas.height - (offsetY + (p.y - minY) * scale),
  });

  // Draw the swept cleaning area first so it appears behind other elements.
  if (store.showCleaningArea) {
    // Use a semi-transparent blue fill for the sweep area.
    ctx.fillStyle = 'rgba(33, 150, 243, 0.3)';

    // Draw one sweep polygon for each completed path segment up to the current progress.
    for (let i = 0; i < Math.floor(store.robotProgress * (path.length - 1)); i++) {
      drawSegmentSweep(ctx, path[i], path[i + 1], cleaning_gadget, transform);
    }
  }

  // Draw the path on top of the sweep area as a colored trajectory.
  if (store.showPath && store.metrics) {
    // Make the path lines a little thicker for readability.
    ctx.lineWidth = 3;

    // Read the segment metrics so each path segment can be color-coded.
    const segments = store.metrics.segments;

    // Draw each path segment individually so speed can control the color.
    for (let i = 0; i < path.length - 1; i++) {
      // Transform the segment start point to canvas coordinates.
      const p1 = transform(path[i]);

      // Transform the segment end point to canvas coordinates.
      const p2 = transform(path[i + 1]);

      // Read the speed for the current segment.
      const speed = segments[i].speed;

      // Use green for fast movement, orange for moderate movement, and red for slow movement.
      if (speed >= 1.09) {
        ctx.strokeStyle = '#4CAF50';
      } else if (speed <= 0.16) {
        ctx.strokeStyle = '#F44336';
      } else {
        ctx.strokeStyle = '#FF9800';
      }

      // Start a new line segment.
      ctx.beginPath();

      // Move to the first endpoint.
      ctx.moveTo(p1.x, p1.y);

      // Draw to the second endpoint.
      ctx.lineTo(p2.x, p2.y);

      // Render the segment using the chosen color.
      ctx.stroke();
    }
  }

  // Draw the robot only when enabled and when there are enough path points to define motion.
  if (store.showRobot && path.length > 1) {
    // Clamp the current path index so it never exceeds the last valid segment.
    const idx = Math.min(
        path.length - 2,
        Math.floor(store.robotProgress * (path.length - 1)),
    );

    // Get the start point of the current robot segment.
    const pStart = path[idx];

    // Get the end point of the current robot segment.
    const pEnd = path[idx + 1];

    // Determine the fractional progress inside the current segment.
    const segmentProgress = (store.robotProgress * (path.length - 1)) % 1;

    // Interpolate the robot's current position between the segment endpoints.
    const currentPos = {
      x: pStart.x + (pEnd.x - pStart.x) * segmentProgress,
      y: pStart.y + (pEnd.y - pStart.y) * segmentProgress,
    };

    // Compute the robot heading from the current segment direction.
    const angle = Math.atan2(pEnd.y - pStart.y, pEnd.x - pStart.x);

    // Save the canvas state so translation and rotation do not affect later drawing.
    ctx.save();

    // Convert the robot position to canvas coordinates.
    const tPos = transform(currentPos);

    // Move the canvas origin to the robot's current position.
    ctx.translate(tPos.x, tPos.y);

    // Rotate the drawing so the robot matches the path direction.
    ctx.rotate(-angle);

    // Fill the robot body with a dark gray color.
    ctx.fillStyle = '#424242';

    // Start drawing the robot polygon.
    ctx.beginPath();

    // Draw the robot body polygon in local coordinates.
    robot.shape.forEach((p, i) => {
      // Scale the local x coordinate into canvas space.
      const rx = p.x * scale;

      // Scale and flip the local y coordinate into canvas space.
      const ry = -p.y * scale;

      // Move to the first vertex of the polygon.
      if (i === 0) ctx.moveTo(rx, ry);
      // Connect all remaining vertices.
      else ctx.lineTo(rx, ry);
    });

    // Close the robot polygon so it can be filled cleanly.
    ctx.closePath();

    // Render the robot body.
    ctx.fill();

    // Draw a white arrow marker to show the robot's front direction.
    const maxX = Math.max(...robot.shape.map((p) => p.x));

    // Use the farthest forward x-coordinate as the front of the robot.
    const frontX = maxX * scale;

    // Define the size of the heading arrow.
    const arrowSize = 5;

    // Draw the triangular arrow at the robot front.
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.moveTo(frontX, 0);
    ctx.lineTo(frontX - arrowSize * 2, -arrowSize);
    ctx.lineTo(frontX - arrowSize * 2, arrowSize);
    ctx.closePath();
    ctx.fill();

    // Draw the cleaning gadget as a yellow line attached to the robot.
    ctx.strokeStyle = '#FFC107';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cleaning_gadget.p1.x * scale, -cleaning_gadget.p1.y * scale);
    ctx.lineTo(cleaning_gadget.p2.x * scale, -cleaning_gadget.p2.y * scale);
    ctx.stroke();

    // Restore the canvas state so later drawings are not affected by robot transforms.
    ctx.restore();
  }
};

watch(
    () => [store.simulationData, store.robotProgress, store.showPath, store.showRobot, store.showCleaningArea],
    async () => {
      // Why: Use nextTick to ensure v-show has made the canvas visible and it has its layout dimensions
      await nextTick();
      render();
    }
);

onMounted(async () => {
  window.addEventListener('resize', render);
  // Why: Data might already be present when component mounts (e.g. from previous sessions or fast loads)
  await nextTick();
  render();
});

defineExpose({
  render
});
</script>
<template>
  <v-card class="pa-2 position-relative" style="height: 100%">
    <v-empty-state
      v-if="!store.hasData"
      icon="mdi-robot-vacuum"
      title="No Simulation Data"
      text="Please use the control options from the sidebar to upload a JSON file or use dummy data."
      class="fill-height justify-center"
    >
    </v-empty-state>
    
    <canvas 
      v-show="store.hasData"
      ref="canvasRef" 
      style="width: 100%; height: 100%; display: block"
      @mousemove="handleMouseMove"
      @mouseleave="hoverTelemetry = null"
    ></canvas>
    <v-fade-transition>
      <div 
        v-if="hoverTelemetry"
        class="telemetry-bar pa-2 px-4 rounded-pill bg-black-opacity-50 text-white text-caption"
      >
        {{ hoverTelemetry }}
      </div>
    </v-fade-transition>

    <!-- Legend Overlay -->
    <!-- Why: Provides a clear reference for what colors and objects represent in the simulation. -->
    <v-fade-transition>
      <div v-if="store.hasData" class="legend-box pa-3 rounded bg-black-opacity-50 text-white text-caption">
        <div class="text-subtitle-2 mb-2">Legend</div>
        <div class="d-flex flex-column gap-2">
          <div class="d-flex align-center">
            <div class="color-swatch mr-2" style="background-color: #4CAF50"></div>
            <span>Max Speed (1.1 m/s)</span>
          </div>
          <div class="d-flex align-center">
            <div class="color-swatch mr-2" style="background-color: #FF9800"></div>
            <span>Decelerating</span>
          </div>
          <div class="d-flex align-center">
            <div class="color-swatch mr-2" style="background-color: #F44336"></div>
            <span>Min Speed (0.15 m/s)</span>
          </div>
          <div class="d-flex align-center mt-1">
            <div class="color-swatch mr-2" style="background-color: rgba(33, 150, 243, 0.5)"></div>
            <span>Cleaned Area</span>
          </div>
          <div class="d-flex align-center">
            <div class="color-swatch mr-2" style="background-color: #424242; border: 1px solid white; position: relative">
              <div style="position: absolute; right: 1px; top: 50%; transform: translateY(-50%); width: 0; height: 0; border-top: 3px solid transparent; border-bottom: 3px solid transparent; border-left: 5px solid white;"></div>
            </div>
            <span>Robot (Arrow = Front)</span>
          </div>
          <div class="d-flex align-center">
            <div class="color-swatch mr-2" style="background-color: #FFC107"></div>
            <span>Cleaning Gadget</span>
          </div>
        </div>
      </div>
    </v-fade-transition>
  </v-card>
</template>

<style scoped>
.telemetry-bar {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  background-color: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 10;
}

.legend-box {
  position: absolute;
  top: 10px;
  right: 10px;
  pointer-events: none;
  background-color: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 10;
  min-width: 150px;
}

.color-swatch {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.gap-2 {
  gap: 4px;
}
</style>
