<script setup lang="ts">
import { computed } from 'vue';
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  CategoryScale,
} from 'chart.js';
import { useSimulationStore } from '@/store/useSimulationStore';

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  CategoryScale
);

const store = useSimulationStore();

/**
 * Chart Options
 * Why: Configured to show the relationship between distance and path curvature.
 */
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 0 },
  scales: {
    x: {
      title: { display: true, text: 'Distance (m)' },
    },
    y: {
      beginAtZero: true,
      max: 15.0, // Clamp visualization to slightly above K_MAX for clarity
      title: { display: true, text: 'Curvature (1/m)' },
    }
  },
  plugins: {
    legend: { display: true, position: 'top' as const },
    tooltip: { mode: 'index' as const, intersect: false }
  }
};

/**
 * Chart Data
 * Why: Maps cumulative distance to path curvature at each waypoint.
 */
const chartData = computed(() => {
  if (!store.metrics) return { labels: [], datasets: [] };
  
  const labels = store.metrics.segments.map(s => s.distance.toFixed(1));
  const data = store.metrics.segments.map(s => s.curvature);

  return {
    labels,
    datasets: [
      {
        label: 'Curvature (1/m)',
        data,
        borderColor: '#FF9800',
        backgroundColor: 'rgba(255, 152, 0, 0.2)',
        pointRadius: 0,
        fill: true,
        tension: 0.1
      }
    ]
  };
});
</script>

<template>
  <div class="chart-wrapper">
    <Line :data="chartData" :options="chartOptions" />
  </div>
</template>

<style scoped>
.chart-wrapper {
  height: 250px;
  width: 100%;
}
</style>
