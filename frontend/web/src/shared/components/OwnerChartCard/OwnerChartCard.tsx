import { useEffect, useRef } from 'react'
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js'
import './OwnerChartCard.css'

ChartJS.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
)

function getChartPalette() {
  const styles = getComputedStyle(document.documentElement)
  const read = (name: string) => styles.getPropertyValue(name).trim()
  return {
    colors: [read('--brand-teal'), read('--brand-navy'), read('--brand-teal-active')],
    muted: read('--owner-muted'),
    border: read('--owner-border'),
    surface: read('--owner-surface'),
    text: read('--owner-text'),
  }
}

type BaseProps = {
  title: string
  icon: string
  labels: string[]
  values: number[]
}

type LineProps = BaseProps & {
  type: 'line'
  tooltipLabel: (value: number) => string
  yTickFormatter: (value: number) => string
}

type BarOrDonutProps = BaseProps & {
  type: 'bar' | 'doughnut'
  valueFormatter?: (label: string, value: number) => string
}

export type OwnerChartCardProps = LineProps | BarOrDonutProps

export function OwnerChartCard(props: OwnerChartCardProps) {
  const { title, icon, type, labels, values } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const formattersRef = useRef({
    tooltipLabel: (value: number) => String(value),
    yTickFormatter: (value: number) => String(value),
    valueFormatter: undefined as ((label: string, value: number) => string) | undefined,
  })

  if (props.type === 'line') {
    formattersRef.current.tooltipLabel = props.tooltipLabel
    formattersRef.current.yTickFormatter = props.yTickFormatter
    formattersRef.current.valueFormatter = undefined
  } else {
    formattersRef.current.valueFormatter = props.valueFormatter
  }

  const hasData = values.length > 0
  const dataKey = JSON.stringify({ type, title, labels, values })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !hasData) return

    const palette = getChartPalette()
    const commonTooltip =
      type === 'line'
        ? {
            callbacks: {
              label: (ctx: any) => formattersRef.current.tooltipLabel(Number(ctx.parsed.y ?? 0)),
            },
          }
        : {
            callbacks: {
              label: (ctx: any) => {
                const label = ctx.label ?? ''
                const value = Number(ctx.parsed.y ?? ctx.parsed ?? 0)
                const formatter = formattersRef.current.valueFormatter
                if (formatter) return formatter(label, value)
                return `${label}: ${value}`
              },
            },
          }

    const chart =
      type === 'line'
        ? new ChartJS(canvas, {
            type: 'line',
            data: {
              labels,
              datasets: [
                {
                  label: title,
                  data: values,
                  borderColor: palette.colors[0],
                  backgroundColor: 'transparent',
                  fill: false,
                  tension: 0.35,
                  pointRadius: 4,
                  pointHoverRadius: 5,
                  pointBackgroundColor: palette.colors[0],
                  pointBorderColor: palette.surface,
                  borderWidth: 2.5,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              interaction: { mode: 'index', intersect: false },
              plugins: { legend: { display: false }, tooltip: commonTooltip as any },
              scales: {
                x: {
                  grid: { color: palette.border },
                  ticks: { color: palette.muted, font: { size: 11 } },
                  border: { display: false },
                },
                y: {
                  beginAtZero: true,
                  grid: { color: palette.border },
                  ticks: {
                    color: palette.muted,
                    font: { size: 11 },
                    callback: (value) => formattersRef.current.yTickFormatter(Number(value)),
                  },
                  border: { display: false },
                },
              },
            },
          })
        : type === 'bar'
          ? new ChartJS(canvas, {
              type: 'bar',
              data: {
                labels,
                datasets: [
                  {
                    data: values,
                    backgroundColor: labels.map(
                      (_, index) => palette.colors[index % palette.colors.length],
                    ),
                    borderRadius: 8,
                    borderSkipped: false,
                    maxBarThickness: 48,
                  },
                ],
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: commonTooltip as any },
                scales: {
                  x: {
                    grid: { display: false },
                    ticks: { color: palette.muted, font: { size: 11 } },
                    border: { display: false },
                  },
                  y: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: palette.muted, font: { size: 11 } },
                    grid: { color: palette.border },
                    border: { display: false },
                  },
                },
              },
            })
          : new ChartJS(canvas, {
              type: 'doughnut',
              data: {
                labels,
                datasets: [
                  {
                    data: values,
                    backgroundColor: labels.map(
                      (_, index) => palette.colors[index % palette.colors.length],
                    ),
                    borderColor: palette.surface,
                    borderWidth: 3,
                    hoverOffset: 4,
                  },
                ],
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '62%',
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: {
                      usePointStyle: true,
                      pointStyle: 'circle',
                      boxWidth: 10,
                      boxHeight: 10,
                      padding: 16,
                      color: palette.text,
                      font: { size: 11, weight: 500 },
                    },
                  },
                  tooltip: commonTooltip as any,
                },
              },
            })

    return () => chart.destroy()
  }, [dataKey, hasData])

  return (
    <div className='owner-chart-card'>
      <h3 className='owner-chart-card__title'>
        <span className='material-icons-outlined owner-chart-card__icon' aria-hidden='true'>
          {icon}
        </span>
        {title}
      </h3>
      <div className='owner-chart-card__wrap'>
        {!hasData ? (
          <div className='owner-chart-card__empty'>Sin datos</div>
        ) : (
          <canvas ref={canvasRef} className='owner-chart-card__canvas' />
        )}
      </div>
    </div>
  )
}
