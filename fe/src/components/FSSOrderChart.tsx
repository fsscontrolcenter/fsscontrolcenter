import { Fragment, useEffect, useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import ProcessingIndicator from './ProcessingIndicator'
import { getFSSBuildHistory } from '../services/api'
import {
  formatCompactOrderQuantity,
  formatOrderQuantity,
  getDemoOrderQuantityHistory,
  getWeeklyOrderQuantitySeries,
  type OrderQuantityBuildPoint,
} from '../utils/fssOrderChart'

const CHART_WEEKS = 8
const AXIS_RATIOS = [1, 0.75, 0.5, 0.25, 0]
const GRID_LINES = [0, 1, 2, 3]

export default function FSSOrderChart({ active }: { active: boolean }) {
  const [history, setHistory] = useState<OrderQuantityBuildPoint[]>([])
  const [usingDemoData, setUsingDemoData] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const scroller = scrollRef.current
    if (scroller) scroller.scrollLeft = scroller.scrollWidth
  }, [history])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()

    getFSSBuildHistory(12, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return
        const hasRealTrend = getWeeklyOrderQuantitySeries(items, CHART_WEEKS).length > 1
        setError('')
        setUsingDemoData(!hasRealTrend)
        setHistory(hasRealTrend ? items : getDemoOrderQuantityHistory())
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        setError(
          reason instanceof TypeError
            ? 'Backend belum terhubung. Menampilkan data contoh.'
            : reason instanceof Error
              ? reason.message
              : 'Gagal memuat riwayat Qty Order FSS.',
        )
        setUsingDemoData(true)
        setHistory((current) =>
          current.length > 0 ? current : getDemoOrderQuantityHistory(),
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [active, reloadKey])

  const series = getWeeklyOrderQuantitySeries(history, CHART_WEEKS)
  const latest = series.at(-1)
  const chartMax = Math.max(
    1,
    ...series.flatMap((item) => [item.firm, item.forecast]),
  )
  const axisX = (index: number) => series.length <= 1
    ? 50
    : (index / (series.length - 1)) * 100
  const axisY = (value: number) => 100 - (value / chartMax) * 100
  const axisLabelStyle = (index: number) => {
    if (series.length < 2) return { left: '50%' }
    if (index === 0) return { left: '0%', transform: 'translate(0, -50%)' }
    if (index === series.length - 1) {
      return { left: '100%', transform: 'translate(-100%, -50%)' }
    }
    return { left: `${axisX(index)}%` }
  }
  const pointClass = (kind: 'firm' | 'forecast', value: number, index: number) => {
    const classes = ['qty-chart-dot', kind]
    if (series.length > 1 && index === 0) classes.push('edge-start')
    if (series.length > 1 && index === series.length - 1) classes.push('edge-end')
    if (axisY(value) < 24) classes.push('tooltip-below')
    return classes.join(' ')
  }
  const toPath = (points: Array<{ x: number; y: number }>) => points
    .map((point, index) =>
      `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
    )
    .join(' ')
  const firmPoints = series.map((item, index) => ({
    x: axisX(index),
    y: axisY(item.firm),
  }))
  const forecastPoints = series.map((item, index) => ({
    x: axisX(index),
    y: axisY(item.forecast),
  }))
  const firmLinePath = toPath(firmPoints)
  const forecastLinePath = toPath(forecastPoints)
  const firmAreaPath = firmPoints.length > 0
    ? `${firmLinePath} L ${firmPoints[firmPoints.length - 1].x.toFixed(2)} 100 L ${firmPoints[0].x.toFixed(2)} 100 Z`
    : ''
  const chartLabel = series.length > 0
    ? `Grafik Qty Order FSS mingguan. ${series.map((item) =>
      `${item.label}: Firm ${formatOrderQuantity(item.firm)}, Forecast ${formatOrderQuantity(item.forecast)}`,
    ).join('; ')}.`
    : 'Grafik Qty Order FSS mingguan belum memiliki data.'

  return (
    <section
      className="qty-chart-panel card-effect-overlay"
      data-card-effect
      aria-labelledby="qty-chart-title"
    >
      <div className="qty-chart-heading">
        <div>
          <div className="qty-chart-kicker">
            <p className="eyebrow">RINGKASAN MINGGUAN</p>
            {usingDemoData && (
              <span className="qty-chart-demo-badge">Data contoh</span>
            )}
          </div>
          <h2 id="qty-chart-title">Qty Order FSS</h2>
          <p>
            Total Order Quantity Firm dan Forecast dari build terbaru setiap minggu.
          </p>
        </div>

        {latest && (
          <div
            className="qty-chart-legend"
            aria-label={`Minggu ${latest.label}: Firm ${formatOrderQuantity(latest.firm)}, Forecast ${formatOrderQuantity(latest.forecast)}`}
          >
            <span className="qty-chart-legend-item">
              <span className="qty-chart-swatch firm" aria-hidden="true" />
              Firm
              <strong>{formatOrderQuantity(latest.firm)}</strong>
            </span>
            <span className="qty-chart-legend-item">
              <span className="qty-chart-swatch forecast" aria-hidden="true" />
              Forecast
              <strong>{formatOrderQuantity(latest.forecast)}</strong>
            </span>
          </div>
        )}
      </div>

      {isLoading && series.length === 0 && (
        <div className="qty-chart-state" role="status">
          <ProcessingIndicator size={18} />
          <span>Memuat riwayat Qty Order FSS...</span>
        </div>
      )}

      {error && (
        <div className="qty-chart-state qty-chart-error" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{error}</span>
          <button
            type="button"
            className="qty-chart-retry"
            onClick={() => {
              setIsLoading(true)
              setError('')
              setReloadKey((value) => value + 1)
            }}
          >
            Coba lagi
          </button>
        </div>
      )}

      {series.length > 0 && (
        <>
          <div
            ref={scrollRef}
            className="qty-chart-scroll"
            role="region"
            aria-label="Grafik Qty Order FSS mingguan"
            tabIndex={0}
          >
            <div className="qty-chart" role="img" aria-label={chartLabel}>
              <div className="qty-chart-y-axis" aria-hidden="true">
                {AXIS_RATIOS.map((ratio) => (
                  <span key={ratio}>
                    {formatCompactOrderQuantity(chartMax * ratio)}
                  </span>
                ))}
              </div>

              <div className="qty-chart-body" aria-hidden="true">
                <div className="qty-chart-grid">
                  {GRID_LINES.map((line) => <span key={line} />)}
                </div>

                <svg
                  className="qty-chart-svg"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  focusable="false"
                >
                  <defs>
                    <linearGradient
                      id="qtyFirmAreaGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="100"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#f47721" stopOpacity="0.38" />
                      <stop offset="55%" stopColor="#f47721" stopOpacity="0.14" />
                      <stop offset="100%" stopColor="#f47721" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <path
                    className="qty-chart-area firm"
                    d={firmAreaPath}
                    fill="url(#qtyFirmAreaGradient)"
                  />
                  <path
                    className="qty-chart-line forecast"
                    d={forecastLinePath}
                    pathLength={1}
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    className="qty-chart-line firm"
                    d={firmLinePath}
                    pathLength={1}
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                <div className="qty-chart-points">
                  {series.map((item, index) => (
                    <Fragment key={item.weekStart}>
                      <span
                        className={pointClass('forecast', item.forecast, index)}
                        style={{ left: `${axisX(index)}%`, top: `${axisY(item.forecast)}%` }}
                      >
                        <span className="qty-chart-tooltip">
                          {item.label} · Forecast
                          <strong>{formatOrderQuantity(item.forecast)}</strong>
                        </span>
                      </span>
                      <span
                        className={pointClass('firm', item.firm, index)}
                        style={{ left: `${axisX(index)}%`, top: `${axisY(item.firm)}%` }}
                      >
                        <span className="qty-chart-tooltip">
                          {item.label} · Firm
                          <strong>{formatOrderQuantity(item.firm)}</strong>
                        </span>
                      </span>
                    </Fragment>
                  ))}
                </div>

                <div className="qty-chart-x-axis">
                  {series.map((item, index) => (
                    <span
                      key={item.weekStart}
                      style={axisLabelStyle(index)}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <p className="qty-chart-caption">
            {usingDemoData
              ? 'Grafik memakai data contoh karena riwayat mingguan Build FSS belum tersedia. Data asli otomatis tampil setelah ada minimal dua minggu build.'
              : 'Data diambil dari setiap Build FSS yang berhasil. Jika build diulang pada minggu yang sama, nilai build terbaru yang ditampilkan.'}
          </p>
        </>
      )}
    </section>
  )
}
