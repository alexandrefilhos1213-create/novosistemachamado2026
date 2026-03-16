import { API } from './api.js';
import { showAlert } from './shared.js';

const chartRegistry = new Map();
const doughnutCenterLabelPlugin = {
  id: 'doughnutCenterLabel',
  afterDatasetsDraw(chart) {
    if (chart.config.type !== 'doughnut') return;

    const dataset = chart.data.datasets?.[0];
    const meta = chart.getDatasetMeta(0);
    if (!dataset || !meta?.data?.length) return;

    const total = dataset.data.reduce((sum, value) => sum + Number(value || 0), 0);
    if (!total) return;

    const maxValue = Math.max(...dataset.data.map(value => Number(value || 0)));
    const percentage = Math.round((maxValue / total) * 100);
    const { x, y } = meta.data[0];
    const ctx = chart.ctx;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#111827';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.fillText(`${percentage}%`, x, y - 4);
    ctx.fillStyle = '#6B7280';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText('Severidade media', x, y + 18);
    ctx.restore();
  }
};

function setMetricValue(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = String(value ?? 0);
  }
}

function buildChart(id, type, data, options = {}) {
  const canvas = document.getElementById(id);
  if (!canvas || !window.Chart) return;

  if (chartRegistry.has(id)) {
    chartRegistry.get(id).destroy();
  }

  const chart = new window.Chart(canvas, {
    type,
    data,
    plugins: [doughnutCenterLabelPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom'
        },
        tooltip: {
          backgroundColor: '#111827',
          titleColor: '#FFFFFF',
          bodyColor: '#FFFFFF'
        }
      },
      ...options
    }
  });

  chartRegistry.set(id, chart);
}

function renderCharts(metrics) {
  const usuarios = metrics.usuarios || [];
  const gravidades = metrics.gravidades || [];
  const abertos = Number(metrics.abertos || 0);
  const concluidos = Number(metrics.concluidos || 0);
  const total = Number(metrics.total || 0);
  const resolvidosPelaIA = Number(metrics.resolvidosPelaIA || 0);
  const humano = Math.max(total - resolvidosPelaIA, 0);

  buildChart('ticketsChart', 'bar', {
    labels: usuarios.map(item => item.nome_usuario || 'Sem nome'),
    datasets: [
      {
        label: 'Chamados',
        data: usuarios.map(item => Number(item.total || 0)),
        backgroundColor: '#2E6847',
        borderRadius: 12,
        maxBarThickness: 64,
        minBarLength: 6
      }
    ]
  }, {
    scales: {
      x: {
        grid: {
          display: false
        }
      },
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    },
    plugins: {
      tooltip: {
        callbacks: {
          label(context) {
            const value = Number(context.parsed.y || 0);
            return `${value} chamado${value === 1 ? '' : 's'}`;
          }
        }
      }
    }
  });

  buildChart('gravidadesChart', 'doughnut', {
    labels: gravidades.map(item => item.gravidade || 'Sem gravidade'),
    datasets: [
      {
        data: gravidades.map(item => Number(item.total || 0)),
        backgroundColor: ['#F59E0B', '#166534', '#C84E4E', '#1D4ED8']
      }
    ]
  }, {
    cutout: '62%'
  });

  buildChart('statusChart', 'pie', {
    labels: ['Abertos', 'Concluidos'],
    datasets: [
      {
        data: [abertos, concluidos],
        backgroundColor: ['#D6A64C', '#2E6847']
      }
    ]
  });

  buildChart('iaChart', 'bar', {
    labels: ['Resolvidos pela IA', 'Resolvidos por humano'],
    datasets: [
      {
        label: 'Quantidade',
        data: [resolvidosPelaIA, humano],
        backgroundColor: ['#22C55E', '#9CA3AF'],
        borderRadius: 12,
        maxBarThickness: 72
      }
    ]
  }, {
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    }
  });
}

export async function loadAdminMetrics() {
  const res = await API.get('/api/metrics');
  if (!res.ok) {
    showAlert(res.error || 'Erro ao carregar metricas', 'error');
    return;
  }

  const metrics = res.data || {};
  setMetricValue('totalTickets', metrics.total || 0);
  setMetricValue('openTickets', metrics.abertos || 0);
  setMetricValue('closedTickets', metrics.concluidos || 0);
  setMetricValue('totalImpressions', metrics.resolvidosPelaIA || 0);
  renderCharts(metrics);
}
