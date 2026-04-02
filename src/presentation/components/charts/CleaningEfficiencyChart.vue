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
 * Why: Configured to show the cleaning efficiency over time.
 */
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 0 },
  scales: {
    x: {
      title: { display: true, text: 'Time (s)' },
    },
    y: {
      beginAtZero: true,
      title: { display: true, text: 'Cleaned Area (m²)' },
    }
  },
  plugins: {
    legend: { display: true, position: 'top' as const },
    tooltip: { mode: 'index' as const, intersect: false }
  }
};

/**
 * Chart Data
 * Why: Maps cumulative time to the proportion of total cleaned area.
 * Note: Since we compute total cleaned area once, we approximate the progress
 * by multiplying total area by path progress for visualization of efficiency.
 */
const chartData = computed(() => {
  if (!store.metrics) return { labels: [], datasets: [] };
  
  const labels = store.metrics.segments.map(s => s.time.toFixed(1));
  const totalArea = store.metrics.cleanedArea;
  
  // For a more accurate "Efficiency" chart, we could compute incremental area,
  // but for now we'll use a linear approximation relative to path progress
  // to demonstrate the concept in the UI.
  const data = store.metrics.segments.map((_, i) => {
      const progress = i / (store.metrics!.segments.length - 1);
      return progress * totalArea;
  });

  return {
    labels,
    datasets: [
      {
        label: 'Cleaned Area (m²)',
        data,
        borderColor: '#2196F3',
        backgroundColor: 'rgba(33, 150, 243, 0.2)',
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
    <Line :data="chartData" :options="chartOptions"  />
  </div>
</template>

<style scoped>
.chart-wrapper {
  height: 250px;
  width: 100%;
}
</style>
