import { useEffect, useRef, useState } from "react";

import api from "../services/api";
import { getErrorMessage } from "../utils/format";

const POINTS = 50;
const HEIGHT = 270;
const PAD = { top: 16, right: 18, bottom: 30, left: 56 };

const niceMax = (max) => {
  const rough = Math.max(max, 50) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10]
    .map((m) => m * magnitude)
    .find((s) => s >= rough);

  return step * 4;
};

const clock = (value) =>
  new Date(value).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

function ResponseChart({ monitors }) {
  const [selectedId, setSelectedId] = useState("");
  const [result, setResult] = useState({ id: "", checks: [], error: "" });
  const [hover, setHover] = useState(null);
  const [width, setWidth] = useState(800);

  const containerRef = useRef(null);

  const activeId = monitors.some((m) => m._id === selectedId)
    ? selectedId
    : monitors[0]?._id || "";

  const activeMonitor = monitors.find((m) => m._id === activeId);
  const lastChecked = activeMonitor?.lastCheckedAt || null;

  useEffect(() => {
    if (!activeId) return undefined;

    let cancelled = false;

    api
      .get(`/monitors/${activeId}/checks`, { params: { limit: POINTS } })
      .then(({ data }) => {
        if (cancelled) return;
        setResult({
          id: activeId,
          checks: [...(data.checks || [])].reverse(),
          error: "",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setResult({
          id: activeId,
          checks: [],
          error: getErrorMessage(err, "Unable to load checks."),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeId, lastChecked]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return undefined;

    const update = () => setWidth(Math.max(element.clientWidth, 280));
    update();

    if (typeof ResizeObserver === "undefined") return undefined;

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const current = result.id === activeId ? result : { checks: [], error: "" };
  const loading = Boolean(activeId) && result.id !== activeId;
  const checks = current.checks.filter((c) => typeof c.responseMs === "number");

  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  // Scale to healthy checks so one timeout doesn't flatten the line.
  const scaleSource = checks.some((c) => c.up)
    ? checks.filter((c) => c.up)
    : checks;
  const yMax = niceMax(Math.max(0, ...scaleSource.map((c) => c.responseMs)));

  const x = (i) =>
    PAD.left +
    (checks.length <= 1 ? innerW / 2 : (i / (checks.length - 1)) * innerW);
  const y = (v) => PAD.top + innerH - (Math.min(v, yMax) / yMax) * innerH;

  const line = checks
    .map((c, i) => `${i ? "L" : "M"}${x(i)},${y(c.responseMs)}`)
    .join(" ");
  const area = checks.length
    ? `${line} L${x(checks.length - 1)},${PAD.top + innerH} L${x(0)},${PAD.top + innerH} Z`
    : "";

  const avg = checks.length
    ? Math.round(
        checks.reduce((sum, c) => sum + c.responseMs, 0) / checks.length,
      )
    : null;

  const handleMove = (event) => {
    if (!checks.length) return;

    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - PAD.left) / innerW;
    const index = Math.round(
      Math.min(1, Math.max(0, ratio)) * (checks.length - 1),
    );

    setHover(index);
  };

  const hovered = hover !== null ? checks[hover] : null;
  const labelIndexes =
    checks.length > 2
      ? [0, Math.floor((checks.length - 1) / 2), checks.length - 1]
      : checks.map((_, i) => i);

  let body;

  if (!monitors.length) {
    body = (
      <div className="chart-empty">
        Add a monitor to see its response times.
      </div>
    );
  } else if (current.error) {
    body = <div className="chart-empty">{current.error}</div>;
  } else if (loading) {
    body = <div className="chart-empty">Loading checks…</div>;
  } else if (!checks.length) {
    body = (
      <div className="chart-empty">
        Waiting for the first check — the scheduler runs every minute.
      </div>
    );
  } else {
    body = (
      <>
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Response time of ${activeMonitor?.name}`}
          onMouseMove={handleMove}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="rt-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#635bff" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#635bff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3, 4].map((tick) => {
            const value = (yMax / 4) * tick;

            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(value)}
                  y2={y(value)}
                  stroke="#eceef4"
                />
                <text
                  x={PAD.left - 10}
                  y={y(value) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#9ba2b1"
                >
                  {value >= 1000 ? `${value / 1000}s` : `${value}ms`}
                </text>
              </g>
            );
          })}

          <path d={area} fill="url(#rt-fill)" />
          <path
            d={line}
            fill="none"
            stroke="#635bff"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {checks.map((c, i) =>
            !c.up || i === hover ? (
              <circle
                key={c._id || i}
                cx={x(i)}
                cy={y(c.responseMs)}
                r={i === hover ? 5 : 4}
                fill={c.up ? "#635bff" : "#e34b4b"}
                stroke="white"
                strokeWidth="2"
              />
            ) : null,
          )}

          {labelIndexes.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              fontSize="11"
              fill="#9ba2b1"
              textAnchor={
                i === 0 ? "start" : i === checks.length - 1 ? "end" : "middle"
              }
            >
              {clock(checks[i].checkedAt)}
            </text>
          ))}

          {hovered && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="#c9ccdb"
              strokeDasharray="4 4"
            />
          )}
        </svg>

        {hovered && (
          <div
            className="chart-tooltip"
            style={{
              left: Math.min(Math.max(x(hover), 90), width - 90),
              top: 4,
            }}
          >
            <strong>{hovered.responseMs} ms</strong>
            <span>{clock(hovered.checkedAt)}</span>
            <span className={hovered.up ? "ok" : "bad"}>
              {hovered.up
                ? `Up${hovered.statusCode ? ` · ${hovered.statusCode}` : ""}`
                : hovered.error || "Down"}
            </span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h3>Response Time</h3>
          <p>
            {avg !== null
              ? `Last ${checks.length} checks · average ${avg} ms`
              : "Latest checks for the selected monitor"}
          </p>
        </div>

        {monitors.length > 0 && (
          <select
            value={activeId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setHover(null);
            }}
            aria-label="Monitor to chart"
          >
            {monitors.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="chart-container" ref={containerRef}>
        {body}
      </div>
    </div>
  );
}

export default ResponseChart;
