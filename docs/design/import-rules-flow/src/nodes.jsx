import { Handle, Position } from '@xyflow/react';

const h = { opacity: 0 };

function hexPoints(w, hh, cut) {
  const mid = hh / 2;
  return [
    `${cut},0.8`,
    `${w - cut},0.8`,
    `${w - 0.8},${mid}`,
    `${w - cut},${hh - 0.8}`,
    `${cut},${hh - 0.8}`,
    `0.8,${mid}`,
  ].join(' ');
}

export function StepNode({ data }) {
  return (
    <div className="card step" style={{ width: data.w, height: data.h }}>
      <Handle type="target" position={Position.Top} style={h} isConnectable={false} />
      <span className="chip">{data.n}</span>
      <div className="tx">
        <div className="t">{data.title}</div>
        <div className="s">{data.sub}</div>
      </div>
      <Handle type="source" position={Position.Bottom} style={h} isConnectable={false} />
    </div>
  );
}

export function DecisionNode({ data }) {
  return (
    <div className="card decision" style={{ width: data.w, height: data.h }}>
      <svg
        className="shape"
        width={data.w}
        height={data.h}
        viewBox={`0 0 ${data.w} ${data.h}`}
        aria-hidden="true"
      >
        <polygon points={hexPoints(data.w, data.h, data.cut)} />
      </svg>
      <Handle type="target" position={Position.Top} style={h} isConnectable={false} />
      <div className="dec-body">
        <span className="chip">{data.n}</span>
        <div className="tx">
          <div className="t">{data.title}</div>
          <div className="s">{data.sub}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} style={h} isConnectable={false} />
    </div>
  );
}

export function AllowNode({ data }) {
  return (
    <div className="card allow" style={{ width: data.w, height: data.h }}>
      <Handle type="target" position={Position.Top} style={h} isConnectable={false} />
      <svg className="allow-ico" viewBox="0 0 18 18" aria-hidden="true">
        <circle cx="9" cy="9" r="9" fill="#DCF3E5" />
        <path
          d="M5.2 9.3l2.4 2.4 5-5.2"
          fill="none"
          stroke="#15803D"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="allow-t">{data.title}</div>
      <div className="allow-s">{data.sub}</div>
    </div>
  );
}

export function ResultNode({ data }) {
  const red = data.tone === 'red';
  return (
    <div className={`card result result--${data.tone}`} style={{ width: data.w, height: data.h }}>
      <Handle type="target" position={Position.Top} style={h} isConnectable={false} />
      <div className="res-head">
        <svg className="res-ico" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="8" fill={red ? '#FBE1E2' : '#DCF3E5'} />
          {red ? (
            <path
              d="M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6"
              fill="none"
              stroke="#C22F35"
              strokeWidth="1.55"
              strokeLinecap="round"
            />
          ) : (
            <g stroke="#15803D" strokeWidth="1.7" strokeLinecap="round">
              <path d="M8 4.5v4.3" />
              <circle cx="8" cy="11.4" r="0.95" fill="#15803D" stroke="none" />
            </g>
          )}
        </svg>
        <span className="res-k">{data.kicker}</span>
      </div>
      <div className="res-t">{data.title}</div>
      <div className="res-s">{data.sub}</div>
    </div>
  );
}
